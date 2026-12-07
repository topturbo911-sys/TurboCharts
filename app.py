"""TurboCharts API: PostgreSQL accounts and a cached, explicit polling data feed."""

import asyncio
import hashlib
import logging
import math
import os
import secrets
import threading
import time
from collections import OrderedDict
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

import httpx
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError
from fastapi import FastAPI, HTTPException, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import (
    JSON, BigInteger, Boolean, Column, Float, ForeignKey, Integer, MetaData,
    String, Table, create_engine, delete, func, insert, select, update,
)
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.pool import StaticPool

log = logging.getLogger("turbocharts")
SYMBOLS = ("BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT")
FRAMES = ("1m", "5m", "15m", "1h", "4h", "1d", "1w")
SESSION_SECONDS = 86400
MAX_BODY = 100_000
Symbol = Literal["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT"]
Frame = Literal["1m", "5m", "15m", "1h", "4h", "1d", "1w"]

metadata = MetaData()
users = Table("users", metadata,
    Column("id", Integer, primary_key=True),
    Column("email", String(254), nullable=False, unique=True),
    Column("password", String(255), nullable=False))
sessions = Table("sessions", metadata,
    Column("token_hash", String(64), primary_key=True),
    Column("uid", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("expires", BigInteger, nullable=False, index=True))
layouts = Table("layouts", metadata,
    Column("uid", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("data", JSON, nullable=False))
alerts = Table("alerts", metadata,
    Column("id", Integer, primary_key=True),
    Column("uid", ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("symbol", String(20), nullable=False),
    Column("price", Float, nullable=False),
    Column("direction", String(5), nullable=False),
    Column("hit", Boolean, nullable=False, default=False, index=True))
attempts = Table("login_attempts", metadata,
    Column("identity", String(64), primary_key=True),
    Column("failures", Integer, nullable=False),
    Column("window_start", BigInteger, nullable=False),
    Column("blocked_until", BigInteger, nullable=False))


class Credentials(BaseModel):
    email: EmailStr = Field(max_length=254)
    password: str = Field(min_length=10, max_length=128)


class Point(BaseModel):
    model_config = ConfigDict(extra="forbid")
    t: int = Field(gt=0, lt=20_000_000_000)
    p: float = Field(gt=0, lt=1e15, allow_inf_nan=False)


class Drawing(BaseModel):
    model_config = ConfigDict(extra="forbid")
    a: Point
    b: Point
    type: Literal["Trend", "Rectangle", "Fibonacci", "Channel"]


class Layout(BaseModel):
    model_config = ConfigDict(extra="forbid")
    symbol: Symbol
    interval: Frame
    kind: Literal["Candlestick", "Line", "Bar", "Heikin Ashi"]
    marks: list[Drawing] = Field(default_factory=list, max_length=100)
    count: int = Field(default=100, ge=20, le=500)
    ma: bool = False
    watchlist: list[Symbol] = Field(default_factory=list, max_length=50)


class Alert(BaseModel):
    symbol: Symbol
    price: float = Field(gt=0, lt=1e15, allow_inf_nan=False)
    direction: Literal["above", "below"]


class RateLimiter:
    """Bounded per-process limits. Deployment intentionally uses one worker."""

    def __init__(self):
        self.entries = OrderedDict()
        self.lock = threading.Lock()

    def allow(self, key, limit, seconds):
        now = time.monotonic()
        with self.lock:
            count, expires = self.entries.pop(key, (0, now + seconds))
            if expires <= now:
                count, expires = 0, now + seconds
            self.entries[key] = (count + 1, expires)
            while len(self.entries) > 10_000:
                self.entries.popitem(last=False)
            return count < limit


class RequestGuard:
    """Bound body size before parsing; add headers without reading credentials."""

    def __init__(self, app, limiter):
        self.app = app
        self.limiter = limiter

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        path = scope.get("path", "")
        headers = dict(scope["headers"])
        peer = scope.get("client")
        ip = peer[0] if peer else "unknown"
        if path.startswith("/api/"):
            if not self.limiter.allow(("api", ip), 180, 60):
                return await JSONResponse({"detail": "Too many requests. Try again later."}, 429,
                    headers={"Retry-After": "60"})(scope, receive, send)
            if path in ("/api/login", "/api/register"):
                if not self.limiter.allow(("auth", ip), 20, 900):
                    return await JSONResponse({"detail": "Too many attempts. Try again later."}, 429,
                        headers={"Retry-After": "900"})(scope, receive, send)
        if scope["method"] in ("POST", "PUT", "PATCH"):
            try:
                length = int(headers.get(b"content-length", b"0"))
            except ValueError:
                length = MAX_BODY + 1
            if length < 0 or length > MAX_BODY:
                return await JSONResponse({"detail": "Request is too large."}, 413)(scope, receive, send)
            messages, size = [], 0
            while True:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return
                size += len(message.get("body", b""))
                if size > MAX_BODY:
                    return await JSONResponse({"detail": "Request is too large."}, 413)(scope, receive, send)
                messages.append(message)
                if not message.get("more_body", False):
                    break
            source_receive = receive

            async def replay():
                if messages:
                    return messages.pop(0)
                return await source_receive()
            receive = replay

        async def secure_send(message):
            if message["type"] == "http.response.start":
                extra = [
                    (b"x-content-type-options", b"nosniff"),
                    (b"x-frame-options", b"DENY"),
                    (b"referrer-policy", b"strict-origin-when-cross-origin"),
                    (b"permissions-policy", b"camera=(), microphone=(), geolocation=()"),
                    (b"content-security-policy", b"default-src 'self'; connect-src 'self'; "
                     b"img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; "
                     b"object-src 'none'; base-uri 'self'; frame-ancestors 'none'"),
                ]
                if path.startswith("/api/") or path == "/health":
                    extra.append((b"cache-control", b"no-store"))
                if scope.get("scheme") == "https":
                    extra.append((b"strict-transport-security", b"max-age=31536000"))
                message["headers"] = list(message.get("headers", [])) + extra
            await send(message)
        await self.app(scope, receive, secure_send)


class MarketFeed:
    def __init__(self, host, client):
        self.host = host
        self.client = client
        self.cache = {}
        self.locks = {}

    async def candles(self, symbol, interval="1m", limit=500):
        if symbol not in SYMBOLS or interval not in FRAMES or limit not in (1, 500):
            raise HTTPException(400, "Invalid market.")
        key = (symbol, interval, limit)
        async with self.locks.setdefault(key, asyncio.Lock()):
            cached = self.cache.get(key)
            if cached and cached[0] > time.monotonic():
                if cached[1] is None:
                    raise HTTPException(503, "Market provider unavailable.")
                return cached[1]
            try:
                response = await self.client.get(self.host + "/api/v3/klines",
                    params={"symbol": symbol, "interval": interval, "limit": limit})
                response.raise_for_status()
                payload = response.json()
                if not isinstance(payload, list) or not payload:
                    raise ValueError("Invalid candles")
                data = [{"time": int(row[0] / 1000), "open": float(row[1]),
                    "high": float(row[2]), "low": float(row[3]), "close": float(row[4]),
                    "volume": float(row[5])} for row in payload]
                for candle in data:
                    if not all(math.isfinite(value) for value in candle.values()):
                        raise ValueError("Nonfinite candle")
                    if candle["low"] <= 0 or candle["high"] < candle["low"]:
                        raise ValueError("Invalid prices")
            except (httpx.HTTPError, ValueError, TypeError, KeyError, IndexError):
                self.cache[key] = (time.monotonic() + 5, None)
                raise HTTPException(503, "Market provider unavailable.") from None
            self.cache[key] = (time.monotonic() + (15 if limit == 500 else 5), data)
            return data


def create_app(database_url=None, *, allow_sqlite=False, monitor_enabled=True):
    database_url = database_url or os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is required. Use PostgreSQL for cloud deployment.")
    if database_url.startswith("postgres://"):
        database_url = "postgresql+psycopg://" + database_url[len("postgres://"):]
    elif database_url.startswith("postgresql://"):
        database_url = "postgresql+psycopg://" + database_url[len("postgresql://"):]
    url = make_url(database_url)
    sqlite = url.get_backend_name() == "sqlite"
    if sqlite and (os.getenv("RENDER") or not (allow_sqlite or os.getenv("ALLOW_SQLITE") == "1")):
        raise RuntimeError("SQLite is allowed only for explicit local development and tests.")
    if not sqlite and url.get_backend_name() != "postgresql":
        raise RuntimeError("PostgreSQL is required for cloud deployment.")
    if sqlite:
        engine = create_engine(url, connect_args={"check_same_thread": False}, poolclass=StaticPool)
    else:
        connect_args = {"connect_timeout": 10}
        if url.host not in ("localhost", "127.0.0.1", "::1") and "sslmode" not in url.query:
            connect_args["sslmode"] = "require"
        engine = create_engine(url, pool_pre_ping=True, pool_size=4, max_overflow=1,
            pool_timeout=10, connect_args=connect_args)
    upsert = sqlite_insert if sqlite else pg_insert
    hasher = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=1)
    dummy_hash = hasher.hash(secrets.token_urlsafe(32))
    hashing_slots = threading.BoundedSemaphore(2)
    limiter = RateLimiter()
    market_host = os.getenv("MARKET_URL", "https://data-api.binance.vision").rstrip("/")
    parsed_host = urlparse(market_host)
    if parsed_host.scheme != "https" or not parsed_host.hostname or parsed_host.username:
        raise RuntimeError("MARKET_URL must be an HTTPS base URL.")

    def token_hash(token):
        return hashlib.sha256(token.encode()).hexdigest()

    def current_user(request):
        auth = request.headers.get("authorization", "")
        if not auth.startswith("Bearer ") or not 32 <= len(auth[7:]) <= 128:
            raise HTTPException(401, "Login required.")
        digest = token_hash(auth[7:])
        with engine.connect() as conn:
            row = conn.execute(select(users.c.id, users.c.email).join(sessions,
                users.c.id == sessions.c.uid).where(sessions.c.token_hash == digest,
                sessions.c.expires > int(time.time()))).mappings().first()
        if not row:
            raise HTTPException(401, "Login required.")
        return dict(row)

    def pending_alerts():
        with engine.connect() as conn:
            return list(conn.execute(select(alerts).where(alerts.c.hit.is_(False))).mappings())

    def trigger_alerts(symbol, price):
        with engine.begin() as conn:
            conn.execute(update(alerts).where(alerts.c.symbol == symbol, alerts.c.hit.is_(False),
                ((alerts.c.direction == "above") & (alerts.c.price <= price)) |
                ((alerts.c.direction == "below") & (alerts.c.price >= price))).values(hit=True))

    async def monitor(app):
        while True:
            await asyncio.sleep(20)
            try:
                rows = await asyncio.to_thread(pending_alerts)
                for symbol in {row["symbol"] for row in rows}:
                    try:
                        candles = await app.state.market.candles(symbol, "1m", 1)
                        await asyncio.to_thread(trigger_alerts, symbol, candles[-1]["close"])
                    except HTTPException:
                        log.warning("Market provider unavailable for alert monitoring")
            except SQLAlchemyError:
                log.warning("Database unavailable for alert monitoring")

    @asynccontextmanager
    async def lifespan(app):
        await asyncio.to_thread(metadata.create_all, engine)
        async with httpx.AsyncClient(timeout=12, limits=httpx.Limits(max_connections=10)) as client:
            app.state.market = MarketFeed(market_host, client)
            task = asyncio.create_task(monitor(app)) if monitor_enabled else None
            try:
                yield
            finally:
                if task:
                    task.cancel()
                    try:
                        await task
                    except asyncio.CancelledError:
                        pass
                engine.dispose()

    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    app.state.engine = engine
    app.state.limiter = limiter
    app.state.trigger_alerts = trigger_alerts
    app.add_middleware(RequestGuard, limiter=limiter)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request, exc):
        return JSONResponse({"detail": "Invalid request. Check the supplied values."}, status_code=422)

    @app.exception_handler(SQLAlchemyError)
    async def database_error(request, exc):
        log.error("Database request failed (%s)", type(exc).__name__)
        return JSONResponse({"detail": "Database temporarily unavailable."}, status_code=503)

    @app.post("/api/register", status_code=201)
    def register(credentials: Credentials):
        if not hashing_slots.acquire(blocking=False):
            raise HTTPException(429, "Authentication is busy. Try again shortly.")
        try:
            password = hasher.hash(credentials.password)
        finally:
            hashing_slots.release()
        try:
            with engine.begin() as conn:
                conn.execute(insert(users).values(email=str(credentials.email).lower(), password=password))
        except IntegrityError:
            raise HTTPException(409, "Account already exists.") from None
        return {"ok": True}

    @app.post("/api/login")
    def login(credentials: Credentials):
        email = str(credentials.email).lower()
        identity = token_hash(email)
        now = int(time.time())
        if not hashing_slots.acquire(blocking=False):
            raise HTTPException(429, "Authentication is busy. Try again shortly.")
        try:
            with engine.begin() as conn:
                conn.execute(upsert(attempts).values(identity=identity, failures=0,
                    window_start=now, blocked_until=0).on_conflict_do_nothing(index_elements=["identity"]))
                attempt = conn.execute(select(attempts).where(attempts.c.identity == identity)
                    .with_for_update()).mappings().one()
                if attempt["blocked_until"] > now:
                    raise HTTPException(429, "Too many attempts. Try again in 15 minutes.")
                failures = attempt["failures"] if now - attempt["window_start"] < 900 else 0
                window_start = attempt["window_start"] if failures else now
                user = conn.execute(select(users).where(users.c.email == email)).mappings().first()
                try:
                    verified = hasher.verify(user["password"] if user else dummy_hash, credentials.password)
                except VerificationError:
                    verified = False
                verified = verified and user is not None
                if not verified:
                    failures += 1
                    conn.execute(update(attempts).where(attempts.c.identity == identity).values(
                        failures=failures, window_start=window_start,
                        blocked_until=now + 900 if failures >= 5 else 0))
                else:
                    conn.execute(delete(attempts).where(attempts.c.identity == identity))
                    conn.execute(delete(sessions).where(sessions.c.expires <= now))
                    conn.execute(delete(attempts).where(attempts.c.window_start < now - 86400))
                    token = secrets.token_urlsafe(32)
                    conn.execute(insert(sessions).values(token_hash=token_hash(token), uid=user["id"],
                        expires=now + SESSION_SECONDS))
        finally:
            hashing_slots.release()
        if not verified:
            raise HTTPException(401, "Invalid credentials.")
        return {"token": token, "expires_at": now + SESSION_SECONDS, "email": email}

    @app.get("/api/me")
    def me(request: Request):
        return current_user(request)

    @app.post("/api/logout")
    def logout(request: Request):
        current_user(request)
        with engine.begin() as conn:
            conn.execute(delete(sessions).where(sessions.c.token_hash ==
                token_hash(request.headers["authorization"][7:])))
        return {"ok": True}

    @app.get("/api/layout")
    def read_layout(request: Request):
        user = current_user(request)
        with engine.connect() as conn:
            value = conn.execute(select(layouts.c.data).where(layouts.c.uid == user["id"])).scalar_one_or_none()
        return value or {}

    @app.put("/api/layout")
    def save_layout(layout: Layout, request: Request):
        user = current_user(request)
        data = layout.model_dump(mode="json")
        with engine.begin() as conn:
            conn.execute(upsert(layouts).values(uid=user["id"], data=data).on_conflict_do_update(
                index_elements=["uid"], set_={"data": data}))
        return {"ok": True}

    @app.post("/api/alerts", status_code=201)
    def create_alert(alert: Alert, request: Request):
        user = current_user(request)
        with engine.begin() as conn:
            conn.execute(select(users.c.id).where(users.c.id == user["id"]).with_for_update()).one()
            count = conn.execute(select(func.count()).select_from(alerts).where(alerts.c.uid == user["id"],
                alerts.c.hit.is_(False))).scalar_one()
            if count >= 30:
                raise HTTPException(429, "Maximum 30 pending alerts per account.")
            result = conn.execute(insert(alerts).values(uid=user["id"], **alert.model_dump(), hit=False))
            alert_id = result.inserted_primary_key[0]
        return {"ok": True, "id": alert_id}

    @app.get("/api/alerts")
    def list_alerts(request: Request):
        user = current_user(request)
        with engine.connect() as conn:
            rows = conn.execute(select(alerts.c.id, alerts.c.symbol, alerts.c.price,
                alerts.c.direction, alerts.c.hit).where(alerts.c.uid == user["id"])
                .order_by(alerts.c.id.desc()).limit(100)).mappings()
            return [dict(row) for row in rows]

    @app.delete("/api/alerts/{alert_id}")
    def delete_alert(alert_id: int, request: Request):
        user = current_user(request)
        with engine.begin() as conn:
            result = conn.execute(delete(alerts).where(alerts.c.id == alert_id, alerts.c.uid == user["id"]))
        if not result.rowcount:
            raise HTTPException(404, "Alert not found.")
        return {"ok": True}

    @app.get("/api/candles")
    async def candles(symbol: Symbol = "BTCUSDT", interval: Frame = "1h"):
        return await app.state.market.candles(symbol, interval, 500)

    websocket_counts = {}

    @app.websocket("/ws/{symbol}/{interval}")
    async def stream(websocket: WebSocket, symbol: str, interval: str):
        peer = websocket.client.host if websocket.client else "unknown"
        origin = websocket.headers.get("origin")
        host = websocket.headers.get("host")
        invalid_origin = origin and urlparse(origin).netloc != host
        if symbol not in SYMBOLS or interval not in FRAMES or invalid_origin:
            await websocket.close(code=1008)
            return
        if websocket_counts.get(peer, 0) >= 5 or sum(websocket_counts.values()) >= 100:
            await websocket.close(code=1013)
            return
        websocket_counts[peer] = websocket_counts.get(peer, 0) + 1
        try:
            await websocket.accept()
            while True:
                data = await app.state.market.candles(symbol, interval, 1)
                await websocket.send_json(data[-1])
                await asyncio.sleep(5)
        except WebSocketDisconnect:
            pass
        except (HTTPException, RuntimeError):
            try:
                await websocket.close(code=1013)
            except RuntimeError:
                pass
        finally:
            websocket_counts[peer] -= 1
            if not websocket_counts[peer]:
                del websocket_counts[peer]

    @app.get("/health")
    def health():
        with engine.connect() as conn:
            conn.execute(select(1))
        return {"ok": True, "database": "postgresql" if not sqlite else "sqlite-development",
            "feed": "rest-polling-5s"}

    app.mount("/", StaticFiles(directory=str(Path(__file__).parent / "static"), html=True), name="static")
    return app


# Fail closed if cloud storage was not configured.
app = create_app()
