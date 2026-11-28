# AI Usage & Verification (`AI_USAGE.md`)

## Tools Used

I used an AI coding assistant during development for project scaffolding, drafting Django/React boilerplate, and troubleshooting test setup.

## Tasks Supported

- **Backend (`warehouse-api`)**: Structuring Django settings for dual SQLite (`SQLITE_PATH`) / Neon PostgreSQL (`DATABASE_URL`) support, writing DRF serializers/views, and drafting the idempotent `seed_demo` management command.
- **Frontend (`warehouse-ui`)**: Generating the Tailwind CSS 5×5 grid layout, Recharts 7-day bar chart, role-guarded routes, and Playwright test structure.
- **Documentation**: Organizing `README.md` and `DESIGN.md` to align with the submission checklist.

## Verification & Corrections Applied

All generated code was reviewed, executed, and debugged directly:

1. **Evaluator Environment Variables in Vite**: Vite only exposes `VITE_*` variables by default. I updated `vite.config.ts` with `envPrefix: ["VITE_", "REACT_APP_", "API_"]` and `server.host`/`server.port` bindings so `npm start` honours `HOST`, `PORT`, `API_BASE_URL`, `VITE_API_BASE_URL`, and `REACT_APP_API_BASE_URL`.
2. **Playwright Strict-Mode Locators**: Initial E2E runs caught two ambiguous locators (`getByText("PLT-1001")` matching both the map cell and inspector panel, and `getByLabel("Role")` matching both table rows and the modal). I scoped those locators to `getByRole("complementary")` and `getByRole("dialog")` and re-ran the suite until all 3 Chromium tests passed.
3. **Concurrency & Seeding Checks**: Verified `select_for_update()` locking on load/unload and confirmed `seed_demo` does not duplicate records or overwrite non-demo users via `python manage.py test` (`9/9` passing).

## Remaining Uncertainty

- Hosted behaviour on Vercel (serverless cold starts and Neon PostgreSQL connection latency) should be smoke-tested after final environment variable configuration.
