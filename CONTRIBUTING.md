# Contributing

The standalone GitHub Pages website lives in `pages/`. It has no build dependencies and
does not call the Python API. Run `node --test tests/pages.test.cjs`,
`node --check pages/model.js` and `node --check pages/app.js` for browser-app changes.
Serve this folder with any static HTTP server to check both Arabic and English, small
screens, data-provider errors and export/import. Keep asset URLs relative so project
sites such as `/TurboCharts/` work. Only `pages/` is included in the public Pages artifact.

The optional server edition lives in `app.py` and `static/`.
Use an isolated Python 3.12 environment and install `requirements-dev.txt`.
Run `python -m pytest -q` and `node --check static/app.js` before opening a pull request.
For PostgreSQL integration, point `TEST_DATABASE_URL` to a **disposable test database**.
Tests reset their database; never point them at production.

Keep API keys, database credentials and customer data out of commits, screenshots and logs.
Describe the user-visible issue, the fix and the verification in your pull request.
Use parameterized database queries, validate untrusted input and preserve Arabic/English labels.
Changes to Render configuration must keep plans explicit and describe any storage or cost impact.
Do not add credentials or login/password forms to the Pages edition. Its saved data is
browser-local and its alerts require an open, connected page. Keep those limits visible.

Contributions are provided under the project's MIT license. Market data remains subject to
the data provider's terms; the MIT license covers the application's source code.
