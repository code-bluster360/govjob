# GovJob

Course-selling LMS for Bangladeshi government-job candidates (BCS, Bangladesh Bank, BPSC, Government Banks, NTRCA, Primary Teachers, Primary Head Teachers). Bangla UI, dark green and blue theme.

- **Frontend:** React 19 + Vite + Tailwind CSS 4 (`frontend/`)
- **Backend:** Laravel 13 API on PHP 8.4 (`backend/`)
- **Database:** MariaDB 11.4
- **Web server:** Caddy (automatic HTTPS in production)

Everything runs in Docker. PHP, Composer and Node are **not** needed on your machine.

## Requirements

- Docker Engine with the Compose v2 plugin
- GNU make
- On Linux, your user must be in the `docker` group, then log out and back in:

  ```bash
  sudo usermod -aG docker $USER
  ```

## First run

```bash
make setup
```

This creates `.env`, `backend/.env` and `frontend/.env` from the examples (existing files are never overwritten), builds the images, installs Composer and npm dependencies, generates the Laravel app key and runs the migrations.

| URL | What |
|---|---|
| http://localhost:5173 | React app (Vite, hot reload). It proxies `/api`, `/sanctum`, `/storage` and `/up` to Laravel |
| http://localhost:8080 | Laravel directly (Caddy). `/up` is the health check |
| http://localhost:8081 | Adminer (server `db`, credentials from `.env`) |

## Everyday commands

Run `make` to list everything. The common ones:

| Command | Does |
|---|---|
| `make up` / `make down` | Start / stop the dev stack |
| `make logs s=app` | Follow logs (all services, or one) |
| `make artisan c="migrate:status"` | Any artisan command |
| `make composer c="require vendor/pkg"` | Composer inside the app container |
| `make npm c="install pkg"` | npm inside the frontend container |
| `make fresh` | Rebuild the database and seed it |
| `make test` | Backend (Pest) and frontend tests |
| `make pint` / `make lint` | Format PHP / lint the frontend |

Optional background workers (not needed yet) run as Compose profiles: `queue` and `scheduler`.

## Project documents

| File | Contents |
|---|---|
| [implementation.md](implementation.md) | Phased plan, decision log, progress |
| [architecture.md](architecture.md) | Stack, data model, business rules, API |
| [theme.md](theme.md) | Design system and Bangla copy glossary |
| [claudeinstructions.md](claudeinstructions.md) | Working rules for contributors and AI assistants |

## Production

Production deployment (VPS, DNS, backups, SMS gateway) is planned for Phase 4 and will be documented here. The building blocks already exist: `compose.prod.yaml` builds self-contained images, and Caddy serves the app over HTTPS for `DOMAIN` from `.env`. Laravel settings come from `backend/.env`, which is never copied into an image.
