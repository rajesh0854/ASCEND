"""Fire-and-forget background tasks that keep strong references and log failures."""
from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable, Callable

log = logging.getLogger(__name__)
_tasks: set[asyncio.Task] = set()


def spawn(fn: Callable[[], Awaitable[object]], name: str = "task") -> asyncio.Task:
    async def runner():
        try:
            await fn()
        except Exception:  # noqa: BLE001
            log.exception("background task %s failed", name)

    t = asyncio.create_task(runner(), name=name)
    _tasks.add(t)
    t.add_done_callback(_tasks.discard)
    return t


async def drain(timeout: float = 30) -> None:
    """Wait for outstanding tasks (used by tests)."""
    deadline = asyncio.get_event_loop().time() + timeout
    while _tasks and asyncio.get_event_loop().time() < deadline:
        await asyncio.sleep(0.02)
