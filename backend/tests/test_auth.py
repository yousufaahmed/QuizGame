"""
Tests for the authentication endpoints.

Covers: register, login, guest, /me, and error cases.
"""

import pytest
from httpx import AsyncClient


# ── Fixtures ──────────────────────────────────────────────────────────────────

REGISTER_PAYLOAD = {
    "email": "player@example.com",
    "username": "TestPlayer",
    "password": "securepassword123",
    "avatar": "🦁",
}

GUEST_PAYLOAD = {"username": "GuestPlayer", "avatar": "🎮"}


# ── Register ──────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_register_success(client: AsyncClient) -> None:
    res = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    assert res.status_code == 201
    data = res.json()
    assert "accessToken" in data
    assert data["user"]["email"] == REGISTER_PAYLOAD["email"]
    assert data["user"]["isGuest"] is False


@pytest.mark.asyncio
async def test_register_duplicate_email(client: AsyncClient) -> None:
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    res = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    assert res.status_code == 409


@pytest.mark.asyncio
async def test_register_short_password(client: AsyncClient) -> None:
    payload = {**REGISTER_PAYLOAD, "password": "short", "email": "other@example.com"}
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_register_invalid_avatar(client: AsyncClient) -> None:
    payload = {**REGISTER_PAYLOAD, "avatar": "X", "email": "other2@example.com"}
    res = await client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == 422


# ── Login ─────────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_login_success(client: AsyncClient) -> None:
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": REGISTER_PAYLOAD["email"], "password": REGISTER_PAYLOAD["password"]},
    )
    assert res.status_code == 200
    assert "accessToken" in res.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client: AsyncClient) -> None:
    await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": REGISTER_PAYLOAD["email"], "password": "wrongpassword"},
    )
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_login_unknown_email(client: AsyncClient) -> None:
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@example.com", "password": "password123"},
    )
    assert res.status_code == 401


# ── Guest ─────────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_guest_session(client: AsyncClient) -> None:
    res = await client.post("/api/v1/auth/guest", json=GUEST_PAYLOAD)
    assert res.status_code == 201
    data = res.json()
    assert "accessToken" in data
    assert data["user"]["isGuest"] is True
    assert data["user"]["email"] is None


# ── /me ───────────────────────────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_get_me(client: AsyncClient) -> None:
    reg = await client.post("/api/v1/auth/register", json=REGISTER_PAYLOAD)
    token = reg.json()["accessToken"]

    res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    assert res.json()["email"] == REGISTER_PAYLOAD["email"]


@pytest.mark.asyncio
async def test_get_me_no_token(client: AsyncClient) -> None:
    res = await client.get("/api/v1/auth/me")
    assert res.status_code == 403  # HTTPBearer returns 403 when header is missing


@pytest.mark.asyncio
async def test_get_me_invalid_token(client: AsyncClient) -> None:
    res = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer this.is.not.valid"},
    )
    assert res.status_code == 401
