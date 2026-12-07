# TurboCharts

منصة مستقلة للتحليل الفني، بكود مرخص تحت **MIT** وواجهة عربية/إنجليزية.
**يمكن نشر نسخة المتصفح على GitHub Pages فقط، بدون Render وبدون تثبيت Docker أو Python.**

Independent, MIT-licensed charting MVP with an Arabic/English interface and a Canvas chart.
The standalone website in `pages/` runs entirely in the browser on GitHub Pages. An optional
Python/FastAPI + PostgreSQL edition remains available for account-based storage. This app
displays and annotates public market data; it does not place orders or hold funds.

## النشر على GitHub فقط — أسهل بداية

1. تأكد أن ملفات المشروع موجودة في المستودع، ومنها `pages/index.html` وملف
   `.github/workflows/pages.yml`.
2. لو حسابك **GitHub Free**، يجب أن يكون المستودع **Public** لاستخدام Pages مجانًا.
   النشر من مستودع خاص يحتاج GitHub Pro أو Team أو Enterprise، والموقع الناتج يكون عامًا
   عادةً. تغيير المستودع إلى Public يجعل كوده وتاريخ تعديلاته ظاهرين للجميع؛ راجع الملفات قبل ذلك.
3. افتح **Settings → Pages** داخل المستودع.
4. تحت **Build and deployment → Source** اختر **GitHub Actions**.
5. افتح **Actions → Publish TurboCharts website → Run workflow**، واختر `main` ثم
   **Run workflow**. لو ظهر تشغيل سابق فاشل قبل التفعيل، أعد تشغيله بعد تفعيل Pages.
6. بعد نجاح خطوة **Deploy website**، افتح رابط الموقع الظاهر في **Settings → Pages**.

رابط المشروع الافتراضي **بعد نجاح النشر** هو
`https://topturbo911-sys.github.io/TurboCharts/`. رفع الكود وحده لا يعني أن الموقع أصبح منشورًا.
أي تعديل لاحق في `pages/` على فرع `main` سيعيد نشر الموقع تلقائيًا.

**طريقة الحفظ:** التخطيطات وقائمة المتابعة والتنبيهات محفوظة في المتصفح الذي تستخدمه،
بدون تسجيل دخول أو مزامنة بين الأجهزة. يمكنك تنزيل التحليل كملف JSON واستيراده لاحقًا.
مسح بيانات الموقع أو استخدام نافذة خاصة قد يفقد البيانات المحلية.
التنبيهات تظهر داخل التطبيق فقط أثناء فتح الصفحة واتصالها بالمصدر؛ لا تعمل بعد إغلاقها،
وقد تتأخر في الخلفية. لا يوجد بريد إلكتروني أو إشعارات هاتف.

روابط مباشرة:
[المستودع](https://github.com/topturbo911-sys/TurboCharts) ·
[إعدادات Pages](https://github.com/topturbo911-sys/TurboCharts/settings/pages) ·
[تشغيل النشر](https://github.com/topturbo911-sys/TurboCharts/actions/workflows/pages.yml)

Official setup references: [GitHub Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages),
[publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site),
[custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Standalone website features

- Five spot cryptocurrency pairs: BTC/USDT, ETH/USDT, SOL/USDT, BNB/USDT and XRP/USDT.
- Candlestick, line, OHLC bar and Heikin Ashi charts; seven timeframes from 1m to 1w.
- Moving average (20), volume, zoom, basic trend/rectangle/Fibonacci drawings and approximate
  parallel channels. Loads up to 500 recent candles; this is not unlimited history.
- Public historical candles via Binance REST and exchange-native kline WebSocket updates.
- A separate combined mini-ticker stream monitors all five supported pairs for local alerts,
  independently of the pair currently selected in the chart.
- Browser-local named layouts, JSON layout export/import, watchlist and price alerts.
- Arabic and English labels, RTL/LTR layout and responsive desktop/mobile controls.
- Explicit loading, reconnecting and data-provider error states; no simulated market prices.
- No frontend dependencies, API key, database or server installation for this edition.

The browser connects directly to `https://data-api.binance.vision` and
`wss://data-stream.binance.vision:443`. The provider sees the browser's connection and may
restrict access by region. Availability, rate limits and market-data redistribution are
subject to the provider's terms. The MIT license covers this code, not third-party data.
See [official public-data endpoints](https://developers.binance.com/en/docs/products/spot/faqs/market_data_only)
and [WebSocket stream documentation](https://developers.binance.com/en/docs/products/spot/web-socket-streams).

Alerts are one-shot comparisons against received prices, not guaranteed detection of every
crossing. Browser suspension, closing the page, missed feed events or provider downtime can
delay or miss a threshold. A saved alert resumes monitoring when the page is opened again;
prices while it was closed are not replayed. Export currently covers one chart layout,
not the full watchlist or alert collection.

## Which edition does what?

| Feature | GitHub Pages: `pages/` | Optional server: `app.py` + `static/` |
| --- | --- | --- |
| Hosting | Static files on GitHub Pages | Python runtime and PostgreSQL |
| Accounts | No account required | Registration, login and expiring sessions |
| Layout storage | This browser; named layouts and JSON export/import | One saved layout per account |
| Watchlist | This browser | This browser |
| Price feed | Direct exchange-native WebSocket | Server WebSocket relaying REST polling every five seconds |
| Price alerts | While the page is open and connected | While the server is awake; checked about every 20 seconds |
| Alert delivery | In-app messages | In-app messages when connected |
| Docker on your computer | Not needed | Optional |

GitHub Pages serves static files; it cannot run the Python API or PostgreSQL. Publishing
`static/` from the server edition alone would therefore leave login and API calls broken.
The Pages workflow intentionally packages **only `pages/`**. It never publishes backend
files, test files or environment configuration as website assets. It does not change
repository visibility or enable Pages administration settings automatically.

## Optional server edition

The original server edition remains available for account registration, expiring sessions,
logout and per-account chart layouts and price alerts. Accounts, layouts and alerts persist
in PostgreSQL. It is not needed to use or publish the standalone website above.

### Render hosting limits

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

### Deploy the optional server on Render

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

## Development

### Standalone website

No package install or build step is required. Serve `pages/` with any static HTTP server.
For example, if Python is already installed:

```bash
python -m http.server 8080 --directory pages
```

Then open `http://localhost:8080`. Hosting on GitHub Pages does not require running this
command or installing Python on your computer. Keep asset URLs relative to preserve the
repository subpath used by GitHub Pages.

### Server edition without Docker

Python 3.12 is recommended. PostgreSQL is required for hosted use. Explicit SQLite mode is
available for local development only; it is rejected when running on Render.

#### Windows PowerShell, local development only

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements-dev.txt
$env:ALLOW_SQLITE = "1"
$env:DATABASE_URL = "sqlite:///turbocharts-dev.db"
.\.venv\Scripts\python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

#### Linux/macOS, local development only

```bash
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
ALLOW_SQLITE=1 DATABASE_URL=sqlite:///turbocharts-dev.db \
  .venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. For PostgreSQL, set `DATABASE_URL` to a PostgreSQL connection URL
and omit `ALLOW_SQLITE`. Never put a hosted database connection string into a commit.

### Optional server Docker Compose

Docker is an optional developer convenience. Copy `.env.example` to `.env`, replace the
placeholder with a random URL-safe `POSTGRES_PASSWORD`, then run:

```bash
docker compose up --build
```

The app is bound to localhost port 8000. PostgreSQL uses a named volume and is not exposed
on a host port. Do not reuse the example configuration as a public production deployment.

## Verification

Browser edition, using Node.js's built-in test runner:

```bash
node --check pages/model.js
node --check pages/app.js
node --test tests/pages.test.cjs
```

Server edition:

```bash
python -m pytest -q
node --check static/app.js
```

For PostgreSQL integration checks, set `TEST_DATABASE_URL` to a **disposable** database before
running the tests. Tests clear their test database. Never use a production connection URL.
The GitHub Actions workflow provisions PostgreSQL 17 for this purpose.

The backend test suite exercises account isolation, session revocation/expiry, failed-login limits,
layout validation, alert limits and market-provider behavior. It does not establish capacity
for thousands of simultaneous users or constitute an independent security audit.
Browser tests validate market-data parsing, allowed layout fields, rejected malformed imports,
alert isolation and one-shot triggering. Automated model/DOM checks do not replace visual
review in real browsers.

## Server security and operating scope

Passwords are hashed with Argon2id; stored session tokens are SHA-256 digests of random
bearer tokens. Sessions expire after 24 hours and logout revokes the token. The interface
keeps its token in tab memory. Database operations are parameterized; layout/alert inputs
and request size are bounded. The app applies basic request throttles and security headers.

The deployment runs **one worker**. Rate limits and market caches are local to that process;
use a shared limiter/cache and a dedicated alert worker before horizontal scaling. Configure
backups and a durable database plan before relying on stored analyses. Email verification,
password recovery, OAuth, audit tooling and administration are not implemented yet.

## Roadmap

- More assets and properly licensed stock/forex feeds; exchange-native ingestion for the server edition.
- RSI, MACD, Bollinger Bands and fuller drawing/editing controls.
- Account-synced watchlists, multiple named layouts and reliable alert delivery.
- Dedicated workers, shared cache/rate limits, backups and load testing.
- Sandboxed custom indicators, strategy backtesting, community features and extensions.

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution instructions and [LICENSE](LICENSE)
for the complete MIT license. Repository visibility is separate from the code license.
