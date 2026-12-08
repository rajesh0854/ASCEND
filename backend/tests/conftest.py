import os
import tempfile

_tmp = tempfile.mkdtemp(prefix="ascend-test-")
os.environ.update({"DATA_DIR": _tmp, "LLM_MOCK": "true", "STT_PRELOAD": "false", "GEMINI_API_KEY": ""})

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def app_client():
    with TestClient(app) as c:
        yield c


_n = [0]


@pytest.fixture
def client(app_client):
    """A fresh signed-in user per test."""
    _n[0] += 1
    app_client.cookies.clear()
    r = app_client.post("/api/auth/signup", json={"email": f"u{_n[0]}@test.dev", "password": "password123",
                                                  "name": f"User {_n[0]}"})
    assert r.status_code == 200, r.text
    return app_client


def wait_for(fn, timeout=10.0):
    import time
    end = time.time() + timeout
    while time.time() < end:
        v = fn()
        if v:
            return v
        time.sleep(0.05)
    raise AssertionError("timed out")
