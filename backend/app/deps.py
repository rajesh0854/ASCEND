from __future__ import annotations

from typing import Annotated

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, HTTPException, Request, WebSocket
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from sqlalchemy.ext.asyncio import AsyncSession

from .config import get_settings
from .db import get_db
from .models import User

COOKIE = "ascend_session"
MAX_AGE = 60 * 60 * 24 * 30
_ph = PasswordHasher()
_serializer: URLSafeTimedSerializer | None = None


def serializer() -> URLSafeTimedSerializer:
    global _serializer
    if _serializer is None:
        _serializer = URLSafeTimedSerializer(get_settings().resolved_secret(), salt="session")
    return _serializer


def hash_password(pw: str) -> str:
    return _ph.hash(pw)


def verify_password(hash_: str, pw: str) -> bool:
    try:
        return _ph.verify(hash_, pw)
    except VerifyMismatchError:
        return False
    except Exception:  # noqa: BLE001
        return False


def make_token(user_id: int) -> str:
    return serializer().dumps({"uid": user_id})


def read_token(token: str | None) -> int | None:
    if not token:
        return None
    try:
        return int(serializer().loads(token, max_age=MAX_AGE)["uid"])
    except (BadSignature, SignatureExpired, KeyError, ValueError, TypeError):
        return None


DB = Annotated[AsyncSession, Depends(get_db)]


async def current_user(request: Request, db: DB) -> User:
    uid = read_token(request.cookies.get(COOKIE))
    user = await db.get(User, uid) if uid else None
    if not user:
        raise HTTPException(401, "Not signed in")
    return user


async def ws_user(ws: WebSocket, db: AsyncSession) -> User | None:
    uid = read_token(ws.cookies.get(COOKIE))
    return await db.get(User, uid) if uid else None


CurrentUser = Annotated[User, Depends(current_user)]
