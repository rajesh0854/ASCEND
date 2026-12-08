from __future__ import annotations

import re
from datetime import date

from fastapi import APIRouter, HTTPException, Response
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field
from sqlalchemy import func, select

from ..config import get_settings
from ..deps import COOKIE, DB, MAX_AGE, CurrentUser, hash_password, make_token, verify_password
from ..models import User
from ..roles import ROLES
from ..serializers import user_out

router = APIRouter(prefix="/api", tags=["auth"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _email(v: str) -> str:
    v = v.strip().lower()
    if len(v) > 254 or not _EMAIL_RE.match(v):
        raise ValueError("Enter a valid email address")
    return v


# Local app: accept any well-formed address (including .local / .test domains).
Email = Annotated[str, AfterValidator(_email)]


class SignupIn(BaseModel):
    email: Email
    password: str = Field(min_length=4, max_length=200)  # no complexity rules, by design
    name: str = Field(default="", max_length=120)  # the username shown in the app
    code: str = Field(default="", max_length=200)


class LoginIn(BaseModel):
    login: str = Field(default="", max_length=254)  # email or username
    email: str = Field(default="", max_length=254)  # older clients send the identifier here
    password: str


def _clean_username(v: str) -> str:
    v = " ".join(v.split())
    if "@" in v:
        raise HTTPException(422, "Usernames can't contain @")
    return v


async def _username_taken(db, name: str, except_id: int | None = None) -> bool:
    q = select(User.id).where(func.lower(User.name) == name.lower())
    if except_id is not None:
        q = q.where(User.id != except_id)
    return (await db.scalar(q)) is not None


def _set_cookie(resp: Response, user_id: int) -> None:
    resp.set_cookie(COOKIE, make_token(user_id), max_age=MAX_AGE, httponly=True, samesite="lax",
                    secure=get_settings().cookie_secure, path="/")


@router.post("/auth/signup")
async def signup(body: SignupIn, resp: Response, db: DB):
    need = get_settings().signup_code
    if need and body.code.strip() != need:
        raise HTTPException(403, "A valid invite code is required to sign up")
    email = body.email.lower()
    if await db.scalar(select(User).where(func.lower(User.email) == email)):
        raise HTTPException(409, "An account with this email already exists")
    name = _clean_username(body.name)
    if name and await _username_taken(db, name):
        raise HTTPException(409, "That username is taken")
    if not name:  # derive one from the email, numbered if needed
        base = name = email.split("@")[0][:100]
        n = 1
        while await _username_taken(db, name):
            n += 1
            name = f"{base}{n}"
    u = User(email=email, name=name, password_hash=hash_password(body.password),
             prefs={}, onboarded=True)  # sign-up asks only for email, username and password; no onboarding step
    db.add(u)
    await db.commit()
    _set_cookie(resp, u.id)
    return user_out(u)


@router.post("/auth/login")
async def login(body: LoginIn, resp: Response, db: DB):
    ident = (body.login or body.email).strip().lower()
    col = User.email if "@" in ident else User.name
    users = (await db.scalars(select(User).where(func.lower(col) == ident))).all() if ident else []
    u = next((x for x in users if verify_password(x.password_hash, body.password)), None)
    if not u:
        raise HTTPException(401, "Incorrect email/username or password")
    _set_cookie(resp, u.id)
    return user_out(u)


@router.post("/auth/logout")
async def logout(resp: Response):
    resp.delete_cookie(COOKIE, path="/")
    return {"ok": True}


@router.get("/auth/me")
async def me(user: CurrentUser):
    return user_out(user)


class ProfileIn(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    target_role: str | None = None
    experience_years: float | None = Field(default=None, ge=0, le=50)
    interview_date: date | None = None
    clear_interview_date: bool = False
    resume_text: str | None = Field(default=None, max_length=20000)
    daily_goal_minutes: int | None = Field(default=None, ge=5, le=600)
    onboarded: bool | None = None
    prefs: dict | None = None


@router.patch("/me")
async def update_me(body: ProfileIn, user: CurrentUser, db: DB):
    data = body.model_dump(exclude_unset=True)
    if "target_role" in data and data["target_role"] not in ROLES:
        raise HTTPException(400, "Unknown role")
    if "name" in data:
        data["name"] = _clean_username(data["name"] or "")
        if not data["name"]:
            raise HTTPException(422, "Username can't be empty")
        if await _username_taken(db, data["name"], except_id=user.id):
            raise HTTPException(409, "That username is taken")
    if data.pop("clear_interview_date", False):
        user.interview_date = None
    if "prefs" in data:
        user.prefs = {**(user.prefs or {}), **(data.pop("prefs") or {})}
    for k, v in data.items():
        setattr(user, k, v)
    await db.commit()
    return user_out(user)


class PasswordIn(BaseModel):
    current: str
    new: str = Field(min_length=4, max_length=200)


@router.post("/me/password")
async def change_password(body: PasswordIn, user: CurrentUser, db: DB):
    if not verify_password(user.password_hash, body.current):
        raise HTTPException(400, "Current password is incorrect")
    user.password_hash = hash_password(body.new)
    await db.commit()
    return {"ok": True}
