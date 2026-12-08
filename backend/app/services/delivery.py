"""Speaking-delivery metrics, computed deterministically from the transcript and word timings."""
from __future__ import annotations

import re
from collections import Counter
from typing import Any

FILLERS = ["um", "uh", "erm", "er", "hmm", "ah", "you know", "i mean", "basically", "sort of", "kind of", "like i said"]
_FILLER_RES = [(f, re.compile(r"(?<![a-z'])" + re.escape(f) + r"(?![a-z'])")) for f in FILLERS]
_WORD = re.compile(r"[A-Za-z0-9']+")
HEDGES = ["i think", "i guess", "maybe", "probably", "perhaps", "i feel like", "i believe", "might", "somewhat",
          "hopefully", "i'm not sure", "or something"]
_HEDGE_RES = [(h, re.compile(r"(?<![a-z'])" + re.escape(h) + r"(?![a-z'])")) for h in HEDGES]
_SENT = re.compile(r"[^.!?]+[.!?]?")
STOP = set("""a an the and or but so to of in on at for with is are was were be been it its this that these those i me my
we our you your he she they them their as by from not no yes do did does have has had can could would should will
just very really also then than there here what which who when where how why if into about over all any some more
most one two get got make made going go""".split())


def compute_delivery(text: str, duration_s: float | None, words: list[dict[str, Any]] | None = None) -> dict:
    low = (text or "").lower()
    word_count = len(_WORD.findall(low))
    fillers: Counter[str] = Counter()
    for name, pat in _FILLER_RES:
        n = len(pat.findall(low))
        if n:
            fillers[name] = n
    filler_total = sum(fillers.values())
    hedges: Counter[str] = Counter()
    for name, pat in _HEDGE_RES:
        n = len(pat.findall(low))
        if n:
            hedges[name] = n
    sentences = [x for x in (m.group(0).strip() for m in _SENT.finditer(text or "")) if len(_WORD.findall(x)) >= 2]
    content = [w for w in _WORD.findall(low) if w not in STOP and len(w) > 3]
    repeated = [{"word": w, "count": c} for w, c in Counter(content).most_common(5)
                if c >= max(4, len(content) // 25)]
    out: dict[str, Any] = {
        "word_count": word_count,
        "filler_count": filler_total,
        "fillers_per_100": round(100 * filler_total / word_count, 1) if word_count else 0.0,
        "top_fillers": [{"word": w, "count": c} for w, c in fillers.most_common(4)],
        "spoken": duration_s is not None and duration_s > 0,
        "hedge_count": sum(hedges.values()),
        "top_hedges": [{"word": w, "count": c} for w, c in hedges.most_common(4)],
        "sentence_count": len(sentences),
        "avg_sentence_words": round(word_count / len(sentences), 1) if sentences else float(word_count),
        "repeated_words": repeated[:3],
    }
    if duration_s and duration_s > 0:
        speaking = duration_s
        longest_pause = 0.0
        pause_total = 0.0
        long_pauses = 0
        if words and len(words) > 1:
            first, last = words[0]["start"], words[-1]["end"]
            speaking = max(last - first, 1e-6)
            for a, b in zip(words, words[1:]):
                gap = b["start"] - a["end"]
                if gap > 0.7:
                    pause_total += gap
                    longest_pause = max(longest_pause, gap)
                if gap > 2.0:
                    long_pauses += 1
        wpm = word_count / (speaking / 60) if speaking > 0 else 0
        out.update({
            "duration_s": round(duration_s, 1),
            "wpm": round(wpm),
            "pace": "slow" if wpm < 105 else "fast" if wpm > 175 else "good",
            "longest_pause_s": round(longest_pause, 1),
            "pause_ratio": round(pause_total / speaking, 2) if speaking > 0 else 0,
            "long_pauses": long_pauses,
            "fillers_per_min": round(filler_total / (duration_s / 60), 1),
        })
    return out
