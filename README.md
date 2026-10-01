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

## Project files

| Path | Contents |
|---|---|
| [DEPLOYMENT.md](DEPLOYMENT.md) | DigitalOcean production deployment, backups and operations |
| `assets/` | Original brand files: logo, favicon and reference course banners. The website serves its own copies from `frontend/public/brand/` |

## Production (DigitalOcean)

Step-by-step guide: **[DEPLOYMENT.md](DEPLOYMENT.md)** (Droplet, DNS, server setup, first deploy, go-live checklist, backups, updates).

In short, on the server:

```bash
make prod-env domain=your-domain.com   # .env files: domain, random DB passwords, APP_KEY
make deploy                            # build, migrate, start, health check (also used for updates)
make prod-seed                         # first deploy only: admin, categories, default settings
```

Production runs `compose.yaml` + `compose.prod.yaml`: code and the built frontend are baked into images, Caddy gets HTTPS certificates automatically, and the database and uploads live in Docker volumes. `scripts/backup.sh` (nightly cron) saves the database and all uploads; `scripts/restore.sh` puts them back.

The database seeders create only what every installation needs (first admin from `backend/.env`, core exam categories, default settings and policies, switched-off payment methods). There is no demo content: courses, teachers and videos are added in the admin panel.

---

## Security Invariants

- **Facebook Secret Group URLs**: Never exposed to guests, non-enrolled students, or public catalog listings. Only visible to students with an active, approved enrollment record.
- **Private Screenshots**: Stored on the private local disk (`storage/app/private/payments`), never placed under the public web root. Only accessible to staff and admin via the authenticated streaming endpoint (`/api/v1/admin/form-responses/{id}/screenshot`).
- **Payment Uniqueness**: Enforced at the database engine level via MariaDB stored generated columns with unique indexes to prevent duplicate pending submissions per student per course and duplicate transaction IDs on active submissions.
- **Admin-Only Restrictions**: Unapproving a payment, blocking a student, resetting passwords, managing staff accounts, and viewing aggregate revenue reports are strictly locked to `admin` roles (`403 Forbidden` for staff).
