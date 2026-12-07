# TurboCharts

منصة مستقلة للتحليل الفني، بكود مرخص تحت **MIT** وواجهة عربية/إنجليزية.
تعمل على Render من المتصفح؛ لا يحتاج المستخدم إلى تثبيت Docker أو Python.

Independent, MIT-licensed charting MVP with an Arabic/English interface, a Python/FastAPI
backend, a Canvas chart and PostgreSQL accounts. This application displays and annotates
market data; it does not place orders or hold funds.

## What this version includes

- Five spot cryptocurrency pairs: BTC/USDT, ETH/USDT, SOL/USDT, BNB/USDT and XRP/USDT.
- Candlestick, line, OHLC bar and Heikin Ashi charts; seven timeframes from 1m to 1w.
- Moving average (20), volume, zoom and basic trend/rectangle/Fibonacci/channel drawings.
- Historical candles from Binance's public market-data endpoint.
- A browser WebSocket connection relaying **REST polling every five seconds**. This is
  not an exchange-native streaming feed. Upstream failures are shown to the user.
- Account registration, expiring sessions, logout, per-account chart layouts and price alerts.
- PostgreSQL persistence for accounts, layouts and alerts. The browser watchlist is local to
  the browser and is not an account-synced feature.
- Arabic and English labels, RTL/LTR layout and responsive desktop/mobile controls.
- A Render Blueprint, optional local Docker Compose and automated backend checks.

## Important hosting limits

`render.yaml` explicitly selects the **free compute plans** for one Python web service and
one PostgreSQL database, in Frankfurt. The database only accepts Render private-network
connections; its credentials are injected through `DATABASE_URL` and never committed.

**Render's free PostgreSQL database expires after 30 days.** After expiration, the database is
inaccessible unless upgraded; Render documents a 14-day grace period before deletion. It is
not a permanent free database plan. Free web services sleep after 15 minutes without inbound
traffic, and server-side alerts do not run while the service sleeps. Alerts check the latest
observed price about every 20 seconds; crossings between checks or during downtime can be missed.
Notifications appear inside the application, with no email or push delivery.

Free compute also remains subject to Render's included usage, build minutes and bandwidth
limits. Overages can be charged if a payment method is configured. No paid compute, disk,
worker, Redis or custom domain is selected by this project. Review the current provider
limits before retaining important account data or sharing the installation widely.

Official references: [free service limits](https://render.com/docs/free),
[Blueprint specification](https://render.com/docs/blueprint-spec),
[private networking](https://render.com/docs/private-network).

## Deploy on Render without installing anything locally

The repository must contain `app.py`, `static/`, `requirements.txt`, `.python-version` and
`render.yaml` at its root.

1. Connect Render to the GitHub account and grant access to this repository.
2. Create a Blueprint from the repository and its `main` branch.
3. Review the proposed web service and PostgreSQL database; both must say **Free**.
4. Apply the plan. The Blueprint passes the database's internal URL to the application.
5. Wait for the web deployment to become live, then check `/health`, chart history,
   account login and layout persistence over HTTPS.

Render uses the native Python runtime selected by `.python-version`, not the optional
Dockerfile. No market API key is required for the current public data endpoints. Market
availability and redistribution remain subject to the provider's own terms and region rules.
The MIT license covers the application code, not third-party market data.

## Development without Docker

Python 3.12 is recommended. PostgreSQL is required for hosted use. Explicit SQLite mode is
available for local development only; it is rejected when running on Render.

### Windows PowerShell, local development only

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
$env:ALLOW_SQLITE = "1"
$env:DATABASE_URL = "sqlite:///turbocharts-dev.db"
.\.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

### Linux/macOS, local development only

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
ALLOW_SQLITE=1 DATABASE_URL=sqlite:///turbocharts-dev.db \
  .venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. For PostgreSQL, set `DATABASE_URL` to a PostgreSQL connection URL
and omit `ALLOW_SQLITE`. Never put a hosted database connection string into a commit.

### Optional Docker Compose

Docker is an optional developer convenience. Copy `.env.example` to `.env`, replace the
placeholder with a random URL-safe `POSTGRES_PASSWORD`, then run:

```bash
docker compose up --build
```

The app is bound to localhost port 8000. PostgreSQL uses a named volume and is not exposed
on a host port. Do not reuse the example configuration as a public production deployment.

## Verification

```bash
python -m pytest -q
node --check static/app.js
```

For PostgreSQL integration checks, set `TEST_DATABASE_URL` to a **disposable** database before
running the tests. Tests clear their test database. Never use a production connection URL.
The GitHub Actions workflow provisions PostgreSQL 17 for this purpose.

The test suite exercises account isolation, session revocation/expiry, failed-login limits,
layout validation, alert limits and market-provider behavior. It does not establish capacity
for thousands of simultaneous users or constitute an independent security audit.

## Security and operating scope

Passwords are hashed with Argon2id; stored session tokens are SHA-256 digests of random
bearer tokens. Sessions expire after 24 hours and logout revokes the token. The interface
keeps its token in tab memory. Database operations are parameterized; layout/alert inputs
and request size are bounded. The app applies basic request throttles and security headers.

The deployment runs **one worker**. Rate limits and market caches are local to that process;
use a shared limiter/cache and a dedicated alert worker before horizontal scaling. Configure
backups and a durable database plan before relying on stored analyses. Email verification,
password recovery, OAuth, audit tooling and administration are not implemented yet.

## Roadmap

- Exchange-native WebSocket ingestion, more assets and properly licensed stock/forex feeds.
- RSI, MACD, Bollinger Bands and fuller drawing/editing controls.
- Account-synced watchlists, multiple named layouts and reliable alert delivery.
- Dedicated workers, shared cache/rate limits, backups and load testing.
- Sandboxed custom indicators, strategy backtesting, community features and extensions.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution instructions and [LICENSE](LICENSE)
for the complete MIT license. Repository visibility is separate from the code license.
