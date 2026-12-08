"""Ascend API: FastAPI app factory."""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import get_settings
from .db import SessionLocal, init_db
from .routers import analytics, auth, comm, interview, notes, resume, questions, stt, system, tutor
from .seed.loader import seed_all
from .services.comm import resume_pending_comm
from .services.evaluation import resume_pending
from .services.llm.registry import registry
from .services.stt.manager import stt_manager

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("ascend")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    await init_db()
    async with SessionLocal() as db:
        await seed_all(db)
        await registry.configure(db)
    log.info("LLM provider: %s", registry.status())
    await resume_pending()
    await resume_pending_comm()
    if settings.stt_preload:
        stt_manager.start_loading()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="Ascend API", version="1.0.0", lifespan=lifespan)
    for r in (auth, system, tutor, comm, resume, questions, interview, stt, analytics, notes):
        app.include_router(r.router)

    @app.get("/api/health")
    async def health():
        return {"ok": True}

    @app.exception_handler(HTTPException)
    async def http_error(_: Request, exc: HTTPException):
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code, headers=exc.headers)

    dist = get_settings().frontend_dist
    if (dist / "index.html").exists():
        app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

        @app.get("/{path:path}", include_in_schema=False)
        async def spa(path: str):
            if path.startswith("api/"):
                raise HTTPException(404, "Not found")
            f = dist / path
            if path and f.is_file() and dist in f.resolve().parents:
                return FileResponse(f)
            # index.html must never be cached, or browsers keep loading old asset names after an update
            return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})

    return app


app = create_app()
