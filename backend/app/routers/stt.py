from __future__ import annotations

import json
import logging

import numpy as np
from fastapi import APIRouter, File, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse

from ..db import SessionLocal
from ..deps import CurrentUser, ws_user
from ..services.stt.audio import audio_path, decode_to_16k_mono, pcm16_to_float, save_flac
from ..services.stt.manager import stt_manager

router = APIRouter(prefix="/api", tags=["stt"])
log = logging.getLogger(__name__)
MAX_UPLOAD = 60 * 1024 * 1024
MAX_STREAM_S = 20 * 60


@router.get("/stt/status")
async def status(user: CurrentUser):
    return stt_manager.status()


@router.post("/stt/transcribe")
async def transcribe(user: CurrentUser, file: UploadFile = File(...), save: bool = True):
    data = await file.read()
    if len(data) > MAX_UPLOAD:
        raise HTTPException(413, "Recording too large")
    try:
        audio = decode_to_16k_mono(data)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Could not decode audio: {e}")
    try:
        res = await stt_manager.transcribe(audio)
    except RuntimeError as e:
        raise HTTPException(503, str(e))
    audio_id = save_flac(user.id, audio) if save and len(audio) else None
    return {"text": res.text, "words": res.words, "duration": res.duration, "audio_id": audio_id}


@router.get("/audio/{audio_id}")
async def get_audio(audio_id: str, user: CurrentUser):
    if not audio_id.startswith(f"{user.id}_"):
        raise HTTPException(404, "Not found")
    try:
        p = audio_path(audio_id)
    except ValueError:
        raise HTTPException(404, "Not found")
    if not p.exists():
        raise HTTPException(404, "Not found")
    return FileResponse(p, media_type="audio/flac")


@router.websocket("/stt/stream")
async def stream(ws: WebSocket):
    """Protocol: client sends {"type":"start"}; then binary frames, each a complete speech segment of
    16-bit little-endian PCM, mono, 16 kHz; then {"type":"stop"}. Server replies with
    {"type":"partial", seq, text} per segment and finally {"type":"final", text, words, duration, audio_id}."""
    async with SessionLocal() as db:
        user = await ws_user(ws, db)
    if not user:
        await ws.close(code=4401)
        return
    await ws.accept()
    segments: list[np.ndarray] = []
    texts: list[str] = []
    words: list[dict] = []
    offset = 0.0
    save = True
    try:
        while True:
            msg = await ws.receive()
            if msg.get("type") == "websocket.disconnect":
                return
            if msg.get("bytes") is not None:
                seg = pcm16_to_float(msg["bytes"])
                if offset + len(seg) / 16000 > MAX_STREAM_S:
                    await ws.send_json({"type": "error", "message": "Recording too long"})
                    continue
                segments.append(seg)
                try:
                    res = await stt_manager.transcribe(seg)
                except RuntimeError as e:
                    await ws.send_json({"type": "error", "message": str(e)})
                    texts.append("")
                    offset += len(seg) / 16000
                    continue
                texts.append(res.text)
                words.extend({**w, "start": round(w["start"] + offset, 2), "end": round(w["end"] + offset, 2)}
                             for w in res.words)
                offset += len(seg) / 16000
                await ws.send_json({"type": "partial", "seq": len(texts) - 1, "text": res.text})
            elif msg.get("text"):
                data = json.loads(msg["text"])
                if data.get("type") == "start":
                    save = bool(data.get("save", True))
                    await ws.send_json({"type": "ready", "stt": stt_manager.status()["state"]})
                elif data.get("type") == "stop":
                    full = np.concatenate(segments) if segments else np.zeros(0, dtype=np.float32)
                    audio_id = save_flac(user.id, full) if save and len(full) > 1600 else None
                    await ws.send_json({"type": "final", "text": " ".join(t for t in texts if t).strip(),
                                        "words": words, "duration": round(len(full) / 16000, 2),
                                        "audio_id": audio_id})
                    segments, texts, words, offset = [], [], [], 0.0
    except WebSocketDisconnect:
        return
    except Exception:  # noqa: BLE001
        log.exception("stt stream failed")
        try:
            await ws.close(code=1011)
        except Exception:  # noqa: BLE001
            pass
