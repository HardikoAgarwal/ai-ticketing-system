"""A browser can hold tokens for an account that no longer exists (an expired demo user). That must never be a 500 or block a public call."""

from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from .conftest import make_user


def _stale_tokens(db):
    user = make_user("gone@acme.test", "Gone Demo")
    refresh = RefreshToken.for_user(user)
    access = str(refresh.access_token)
    user.delete()
    return str(refresh), access


def test_refresh_for_a_deleted_user_is_401_not_500(db):
    refresh, _ = _stale_tokens(db)
    resp = APIClient().post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
    assert resp.status_code == 401


def test_refresh_still_works_for_a_live_user(db):
    user = make_user("live@acme.test", "Live User")
    resp = APIClient().post("/api/v1/auth/refresh/", {"refresh": str(RefreshToken.for_user(user))}, format="json")
    assert resp.status_code == 200 and resp.data["access"]


def test_starting_a_demo_ignores_a_stale_token(db):
    _, access = _stale_tokens(db)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    assert client.get("/api/v1/demo/templates/").status_code == 200
    assert client.post("/api/v1/demo/start/", {"template": "saas"}, format="json").status_code == 201


def test_a_garbage_token_does_not_block_public_endpoints(db):
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION="Bearer not-a-real-token")
    assert client.get("/api/v1/demo/templates/").status_code == 200
