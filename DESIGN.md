# Architecture & Design Decisions (`DESIGN.md`)

## 1. Interpretation of the Brief

The application models a compact automated pallet warehouse on a **5×5 floor grid (`A1`–`E5`)**:

- **`A1` (Transfer Point)**: Transient entry/exit cell where pallets are palletized on load and removed from stock on unload. It never holds long-term inventory and requires no separate tray-clear step.
- **24 Storage Locations (`A2`–`A5`, `B1`–`E5`)**: Each location holds at most one pallet.
- **Shuttle**: One shuttle (`SH-01`) persisted in the database with its identifier, operational status, and battery percentage. Transfers complete immediately in software.

## 2. Architecture & Data Relationships

- **Frontend (`warehouse-ui`)**: React 19 + TypeScript + Vite + Tailwind CSS + Recharts. Communicates over HTTPS/JSON with JWT Bearer authentication and automatic token refresh.
- **Backend (`warehouse-api`)**: Django 5.2 + Django REST Framework + SimpleJWT.
- **Database**:
  - Local / evaluation: SQLite (`SQLITE_PATH`).
  - Hosted: Neon PostgreSQL (`DATABASE_URL`).

### Core Data Models

- `User`: Extends `AbstractUser` with `role` (`admin`, `auditor`, `technician`).
- `Location`: 25 rows (`code`, `column`, `row`, `is_transfer_point`).
- `Pallet`: `pallet_number` (unique), `barcode` (unique), `item_name`, `quantity` (`>= 1`), `location` (`OneToOneField` to `Location` enforcing max 1 pallet per bay), `loaded_at`, `loaded_by`.
- `Shuttle`: `identifier`, `status`, `battery_percentage`, `updated_at`.
- `DailyOccupancyHistory`: `date` (unique), `occupied_count`, `free_count`, `note`.

## 3. Roles & Access Control

Enforced on **both** the Django REST API (`warehouse/permissions.py`) and React UI (`Layout.tsx` + `App.tsx`):

| Capability | Admin | Auditor | Technician |
| --- | --- | --- | --- |
| View 5×5 Map, Pallet Details & Shuttle Status | Yes | Yes | Yes |
| Load & Unload Pallets | Yes | No (`403`) | Yes |
| Auditor Dashboard (Counts & 7-Day Chart) | Yes | Yes | No (`403`) |
| User Administration (Create, Role, Reset Password, Delete) | Yes | No (`403`) | No (`403`) |

## 4. Key Workflows, Validation & Failure Handling

- **5×5 Map & 3-Second Sync**: `WarehouseMapPage` polls `GET /api/warehouse/map/` every `3000ms` when the browser tab is visible, ensuring changes from another session appear within the 5-second requirement. Cells use **green + `FREE` badge** and **red + `OCCUPIED` badge** so state never relies on colour alone. `A1` uses a dashed indigo `TRANSFER` style.
- **Load (`POST /api/warehouse/load/`)**: Wrapped in `transaction.atomic()` with `select_for_update()` on the target `Location` to prevent race conditions. Rejects `A1` (`400`), occupied locations (`409`), duplicate `pallet_number`/`barcode` (`400`), and non-positive quantities (`400`).
- **Unload (`POST /api/warehouse/unload/`)**: Wrapped in `transaction.atomic()` with `select_for_update()`. Rejects `A1` and already-free locations (`400`), and deletes the `Pallet` record to reflect immediate removal from stock via `A1`.
- **Admin Self-Protection**: Admins cannot delete or deactivate their own account or strip their own `admin` role.

## 5. 7-Day Historical Chart Definition

Each bar in the Auditor Dashboard's 7-day chart represents the **end-of-day occupied vs. free storage count out of 24 storage locations** (`A1` excluded). `seed_demo` populates 6 prior days of reproducible sample snapshots plus today's baseline snapshot (`DailyOccupancyHistory`), while the top KPI cards and pallet table always reflect **live** current database state.

## 6. Trade-offs & Deferred Work

- **Polling vs. WebSockets**: Chose 3-second polling over Django Channels/WebSockets to keep serverless deployment (Vercel) simple and stateless while meeting the ≤5s sync requirement.
- **No Movement Audit Log Table**: Unload removes the pallet record immediately per the brief; adding an immutable `MovementEvent` ledger is a straightforward future extension.
