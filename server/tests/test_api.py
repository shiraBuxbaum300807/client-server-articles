"""בדיקות אינטגרציה ל-API. הרצה: pytest"""

import os
import tempfile

# לפני ייבוא האפליקציה — DB נפרד וזמני לבדיקות
_tmp_db = os.path.join(tempfile.gettempdir(), "client_project_test.db")
if os.path.exists(_tmp_db):
    os.remove(_tmp_db)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db}"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _login(client: TestClient, username: str, password: str) -> dict:
    res = client.post("/api/auth/login", json={"username": username, "password": password})
    assert res.status_code == 200, res.text
    return res.json()


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_login_wrong_password(client):
    res = client.post("/api/auth/login", json={"username": "admin", "password": "wrong-pass"})
    assert res.status_code == 401


def test_login_returns_permissions(client):
    data = _login(client, "viewer", "Viewer123!")
    assert "article:read" in data["user"]["permissions"]
    assert "article:update" not in data["user"]["permissions"]
    assert data["expires_in"] > 0


def test_protected_without_token_is_401(client):
    assert client.get("/api/articles").status_code == 401


def test_viewer_cannot_create_article(client):
    tokens = _login(client, "viewer", "Viewer123!")
    res = client.post(
        "/api/articles",
        json={"title": "ניסיון", "content": ""},
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
    )
    assert res.status_code == 403


def test_editor_can_create_and_update_article(client):
    tokens = _login(client, "editor", "Editor123!")
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    created = client.post("/api/articles", json={"title": "מאמר חדש", "content": "תוכן"}, headers=headers)
    assert created.status_code == 201
    article_id = created.json()["id"]

    updated = client.put(f"/api/articles/{article_id}", json={"title": "כותרת מעודכנת"}, headers=headers)
    assert updated.status_code == 200
    assert updated.json()["title"] == "כותרת מעודכנת"


def test_editor_cannot_delete_article(client):
    tokens = _login(client, "editor", "Editor123!")
    res = client.delete("/api/articles/1", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert res.status_code == 403


def test_refresh_rotates_and_revokes_old_token(client):
    tokens = _login(client, "admin", "Admin123!")
    first_refresh = tokens["refresh_token"]

    refreshed = client.post("/api/auth/refresh", json={"refresh_token": first_refresh})
    assert refreshed.status_code == 200
    new_refresh = refreshed.json()["refresh_token"]
    assert new_refresh != first_refresh

    # שימוש חוזר ב-refresh ישן — נדחה
    replay = client.post("/api/auth/refresh", json={"refresh_token": first_refresh})
    assert replay.status_code == 401


def test_refresh_token_not_usable_as_access(client):
    tokens = _login(client, "viewer", "Viewer123!")
    res = client.get("/api/articles", headers={"Authorization": f"Bearer {tokens['refresh_token']}"})
    assert res.status_code == 401


def test_logout_revokes_refresh(client):
    tokens = _login(client, "viewer", "Viewer123!")
    assert client.post("/api/auth/logout", json={"refresh_token": tokens["refresh_token"]}).status_code == 204
    assert client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]}).status_code == 401


def test_admin_can_manage_users(client):
    tokens = _login(client, "admin", "Admin123!")
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    created = client.post(
        "/api/users",
        json={
            "username": "new_editor",
            "full_name": "דוד עורך חדש",
            "email": "new_editor@example.org",
            "password": "Secret123!",
            "roles": ["editor"],
        },
        headers=headers,
    )
    assert created.status_code == 201
    assert created.json()["permissions"] == ["article:create", "article:read", "article:update"]
