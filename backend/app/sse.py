import json


def sse(obj: dict) -> str:
    return f"data: {json.dumps(obj)}\n\n"


SSE_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
