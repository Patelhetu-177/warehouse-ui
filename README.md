# GridFlow WMS — Warehouse Management System (Frontend UI)

React + TypeScript frontend for the 5×5 Warehouse Management System, paired with the Django REST Framework API.

## Links

- **UI Repository**: https://github.com/Patelhetu-177/warehouse-ui
- **API Repository**: https://github.com/Patelhetu-177/warehouse-api (see [backend setup README](https://github.com/Patelhetu-177/warehouse-api/blob/main/README.md))
- **Hosted UI (Vercel)**: https://warehouse-ui-green.vercel.app
- **Browser Login URL**: https://warehouse-ui-green.vercel.app/login
- **Hosted API (Vercel)**: https://warehouse-api-beige.vercel.app
- **Design & Architecture**: [DESIGN.md](./DESIGN.md)
- **AI Usage & Verification**: [AI_USAGE.md](./AI_USAGE.md)

## Supported Runtimes

- **Node.js 18.18+** (verified on Node.js v24.8.0)
- **Python 3.10+** for the backend API

## Local Setup & Start

### 1. Start the Backend API

```bash
cd warehouse-api
python -m venv .venv
# Activate .venv, then:
pip install -r requirements.txt
python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

*(Set `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD`, `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD`, `EVAL_TECHNICIAN_USERNAME`, and `EVAL_TECHNICIAN_PASSWORD` before running `seed_demo`.)*

### 2. Start the Frontend UI

```bash
cd warehouse-ui
npm install
npm start
```

`npm start` honours `HOST` (default `127.0.0.1`) and `PORT` (default `5173`).

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL` / `API_BASE_URL` | Base URL of the Django REST API |
| `HOST` / `PORT` | Dev server bind host and port for `npm start` |
| `UI_BASE_URL` / `BASE_URL` | Target UI URL for Playwright tests |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Output path for Playwright JSON reporter |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | Demo Admin credentials for `seed_demo` & Playwright |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | Demo Auditor credentials for `seed_demo` & Playwright |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | Demo Technician credentials for `seed_demo` & Playwright |

## Demo Usernames

- **Admin**: `demo_admin`
- **Auditor**: `demo_auditor`
- **Technician**: `demo_technician`

*(Hosted passwords are submitted separately and never stored in this repository.)*

## Playwright End-to-End Tests

With both the API and UI servers running locally and `EVAL_*` credentials exported:

```bash
npx playwright install chromium
npm test
```

### Recorded Results

- **Playwright (`npm test`, Chromium)**: `3 passed` (`22.2s`), `0 failed`, `0 skipped` — covering Auditor read-only inspection + Shuttle Status + 7-day Dashboard, Technician Load/Unload + ≤5s cross-session polling sync, and Admin user CRUD.
- **Backend Django tests (`python manage.py test`)**: `9 passed`, `0 failed`.

## Known Limitations

- Vercel Python serverless functions may experience brief cold starts on the first request after idle periods.
- Cross-session map updates use 3-second active-tab polling rather than WebSockets.
