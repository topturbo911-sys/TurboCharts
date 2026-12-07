"""Security and persistence tests. TEST_DATABASE_URL must name a disposable *_test DB."""
import asyncio
import hashlib
import importlib
import os
import time

import httpx
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.engine import make_url
from starlette.websockets import WebSocketDisconnect

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("ALLOW_SQLITE", "1")
module = importlib.import_module("app")


@pytest.fixture
def application(tmp_path):
    url = os.getenv("TEST_DATABASE_URL", "sqlite:///" + str(tmp_path / "test.db"))
    if make_url(url).get_backend_name() != "sqlite" and not make_url(url).database.endswith("_test"):
        pytest.fail("TEST_DATABASE_URL must point to a disposable database ending in _test.")
    application = module.create_app(url, allow_sqlite=True, monitor_enabled=False)
    module.metadata.drop_all(application.state.engine)
    with TestClient(application) as client:
        yield application, client, url
    module.metadata.drop_all(application.state.engine)


def credentials(email="one@example.com"):
    return {"email": email, "password": "Correct-horse-1234"}


def account(client, email="one@example.com"):
    values = credentials(email)
    assert client.post("/api/register", json=values).status_code == 201
    response = client.post("/api/login", json=values)
    assert response.status_code == 200, response.text
    return {"Authorization": "Bearer " + response.json()["token"]}


def layout():
    return {"symbol": "BTCUSDT", "interval": "1h", "kind": "Candlestick",
        "marks": [{"type": "Trend", "a": {"t": 1700000000, "p": 25000},
                   "b": {"t": 1700003600, "p": 26000}}], "count": 100, "ma": True}


def test_health_and_security_headers(application):
    _, client, _ = application
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["ok"] is True
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert "frame-ancestors 'none'" in response.headers["content-security-policy"]
    assert client.get("/").status_code == 200
    assert client.get("/api/layout").status_code == 401
    assert client.get("/api/alerts").status_code == 401


def test_credentials_sessions_and_logout(application):
    app, client, _ = application
    header = account(client)
    token = header["Authorization"][7:]
    with app.state.engine.connect() as conn:
        stored_user = conn.execute(select(module.users)).mappings().one()
        stored_session = conn.execute(select(module.sessions)).mappings().one()
    assert stored_user["password"].startswith("$argon2id$")
    assert stored_user["password"] != credentials()["password"]
    assert stored_session["token_hash"] == hashlib.sha256(token.encode()).hexdigest()
    assert stored_session["token_hash"] != token
    assert client.get("/api/me", headers=header).json()["email"] == "one@example.com"
    assert client.post("/api/logout", headers=header).status_code == 200
    assert client.get("/api/me", headers=header).status_code == 401


def test_duplicate_registration_rolls_back(application):
    _, client, _ = application
    values = credentials()
    assert client.post("/api/register", json=values).status_code == 201
    assert client.post("/api/register", json=values).status_code == 409
    assert client.post("/api/login", json=values).status_code == 200


def test_user_isolation_layout_and_alert_deletion(application):
    _, client, _ = application
    first = account(client, "first@example.com")
    second = account(client, "second@example.com")
    assert client.put("/api/layout", json=layout(), headers=first).status_code == 200
    assert client.get("/api/layout", headers=first).json()["marks"] == layout()["marks"]
    assert client.get("/api/layout", headers=second).json() == {}
    result = client.post("/api/alerts", json={"symbol": "BTCUSDT", "price": 25000,
        "direction": "above"}, headers=first)
    assert result.status_code == 201
    alert_id = result.json()["id"]
    assert client.get("/api/alerts", headers=second).json() == []
    assert client.delete(f"/api/alerts/{alert_id}", headers=second).status_code == 404
    assert len(client.get("/api/alerts", headers=first).json()) == 1
    assert client.delete(f"/api/alerts/{alert_id}", headers=first).status_code == 200
    assert client.get("/api/alerts", headers=first).json() == []


def test_persistence_across_app_restart(application):
    _, client, url = application
    header = account(client)
    assert client.put("/api/layout", json=layout(), headers=header).status_code == 200
    replacement = module.create_app(url, allow_sqlite=True, monitor_enabled=False)
    with TestClient(replacement) as restarted:
        assert restarted.get("/api/layout", headers=header).json()["ma"] is True
        assert restarted.post("/api/login", json=credentials()).status_code == 200


def test_failed_login_lockout_persists_and_expires(application):
    app, client, _ = application
    account(client)
    bad = dict(credentials(), password="Wrong-password-1234")
    for _ in range(5):
        assert client.post("/api/login", json=bad).status_code == 401
    assert client.post("/api/login", json=credentials()).status_code == 429
    with app.state.engine.begin() as conn:
        locked = conn.execute(select(module.attempts)).mappings().one()
        assert locked["failures"] == 5
        conn.execute(update(module.attempts).values(blocked_until=0, window_start=int(time.time())-901))
    assert client.post("/api/login", json=credentials()).status_code == 200


def test_expired_session_is_rejected(application):
    app, client, _ = application
    header = account(client)
    with app.state.engine.begin() as conn:
        conn.execute(update(module.sessions).values(expires=0))
    assert client.get("/api/layout", headers=header).status_code == 401


def test_layout_validation_and_size_limit(application):
    _, client, _ = application
    header = account(client)
    assert client.put("/api/layout", json=dict(layout(), symbol="MISSING"), headers=header).status_code == 422
    assert client.put("/api/layout", json=dict(layout(), count=100000), headers=header).status_code == 422
    invalid = dict(layout(), marks=[{"type": "Trend", "a": {"t": 1, "p": -1}, "b": {"t": 2, "p": 1}}])
    assert client.put("/api/layout", json=invalid, headers=header).status_code == 422
    assert client.put("/api/layout", content=b"x" * 100001, headers=header).status_code == 413
    assert client.put("/api/layout", content=b"not-json", headers=header).status_code == 422
    response = client.post("/api/login", json={"email": "invalid", "password": "SECRET"})
    assert response.status_code == 422
    assert "SECRET" not in response.text


def test_alert_cap_and_validation(application):
    _, client, _ = application
    header = account(client)
    alert = {"symbol": "BTCUSDT", "price": 25000, "direction": "above"}
    for _ in range(30):
        assert client.post("/api/alerts", json=alert, headers=header).status_code == 201
    assert client.post("/api/alerts", json=alert, headers=header).status_code == 429
    assert client.post("/api/alerts", json=dict(alert, price=-2), headers=header).status_code == 422


def test_alert_thresholds_trigger_only_matching_market(application):
    app, client, _ = application
    header = account(client)
    for symbol, target, direction in (("BTCUSDT", 25000, "above"), ("BTCUSDT", 24000, "below"),
            ("BTCUSDT", 30000, "above"), ("ETHUSDT", 1000, "above")):
        assert client.post("/api/alerts", json={"symbol": symbol, "price": target,
            "direction": direction}, headers=header).status_code == 201
    app.state.trigger_alerts("BTCUSDT", 25000)
    values = client.get("/api/alerts", headers=header).json()
    assert sum(item["hit"] for item in values) == 1
    assert next(item for item in values if item["price"] == 25000)["hit"] is True
    app.state.trigger_alerts("BTCUSDT", 23000)
    values = client.get("/api/alerts", headers=header).json()
    assert sum(item["hit"] for item in values) == 2
    assert next(item for item in values if item["symbol"] == "ETHUSDT")["hit"] is False


def test_auth_ip_rate_limit(application):
    _, client, _ = application
    for _ in range(20):
        response = client.post("/api/login", json={"email": "invalid", "password": "short"})
        assert response.status_code == 422
    response = client.post("/api/login", json=credentials())
    assert response.status_code == 429
    assert response.headers["retry-after"] == "900"


def test_market_requests_share_cache_and_never_fake_data():
    async def run():
        calls = []
        def respond(request):
            calls.append(request)
            return httpx.Response(200, json=[[1700000000000, "25000", "26000", "24000", "25500", "100"]])
        async with httpx.AsyncClient(transport=httpx.MockTransport(respond)) as client:
            feed = module.MarketFeed("https://example.com", client)
            answers = await asyncio.gather(*(feed.candles("BTCUSDT", "1h", 1) for _ in range(10)))
            assert len(calls) == 1
            assert all(answer[0]["close"] == 25500 for answer in answers)
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda request: httpx.Response(451))) as client:
            feed = module.MarketFeed("https://example.com", client)
            with pytest.raises(HTTPException) as error:
                await feed.candles("BTCUSDT", "1h", 500)
            assert error.value.status_code == 503
    asyncio.run(run())


def test_websocket_market_validation_and_origin(application):
    app, client, _ = application
    async def candles(*args):
        return [{"time": 1700000000, "open": 25000, "high": 26000, "low": 24000, "close": 25500, "volume": 100}]
    app.state.market.candles = candles
    with client.websocket_connect("/ws/BTCUSDT/1h", headers={"origin": "http://testserver"}) as ws:
        assert ws.receive_json()["close"] == 25500
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/ws/BTCUSDT/1h", headers={"origin": "https://other.example"}):
            pass
    with pytest.raises(WebSocketDisconnect):
        with client.websocket_connect("/ws/INVALID/1h"):
            pass


def test_sqlite_refused_in_render(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    with pytest.raises(RuntimeError, match="SQLite"):
        module.create_app("sqlite:///:memory:", allow_sqlite=True)
