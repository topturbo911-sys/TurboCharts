# Contributing

Use an isolated Python 3.12 environment and install `requirements-dev.txt`.
Run `python -m pytest -q` and `node --check static/app.js` before opening a pull request.
For PostgreSQL integration, point `TEST_DATABASE_URL` to a **disposable test database**.
Tests reset their database; never point them at production.

Keep API keys, database credentials and customer data out of commits, screenshots and logs.
Describe the user-visible issue, the fix and the verification in your pull request.
Use parameterized database queries, validate untrusted input and preserve Arabic/English labels.
Changes to Render configuration must keep plans explicit and describe any storage or cost impact.

Contributions are provided under the project's MIT license. Market data remains subject to
the data provider's terms; the MIT license covers the application's source code.
