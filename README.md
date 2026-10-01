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

## Production Deployment & Operations

GovJob is designed to run in production using `compose.yaml` combined with `compose.prod.yaml`. In this setup, code and optimized frontend assets are baked directly into immutable Docker images, and Caddy automatically manages TLS certificates via Let's Encrypt / ZeroSSL.

### 1. VPS Provisioning & DNS

- **Server Specs**: Ubuntu 22.04 / 24.04 LTS VPS with at least 2 GB RAM and 20 GB SSD.
- **Firewall (UFW)**:
  ```bash
  sudo ufw allow 22/tcp
  sudo ufw allow 80/tcp
  sudo ufw allow 443/tcp
  sudo ufw allow 443/udp
  sudo ufw enable
  ```
- **DNS**: Create an `A` record (and optionally `AAAA` record) pointing your domain (e.g., `learn.example.com`) to your VPS public IP.

### 2. Environment Configuration

1. Clone the repository onto the server:
   ```bash
   git clone <repo-url> /opt/govjob
   cd /opt/govjob
   ```
2. Create production `.env` files:
   ```bash
   make env
   ```
3. Edit `.env` in the project root:
   - Set `DOMAIN=learn.example.com` (your live domain name).
   - Set strong random passwords for `DB_PASSWORD` and `DB_ROOT_PASSWORD`.
4. Edit `backend/.env`:
   - Set `APP_ENV=production`
   - Set `APP_DEBUG=false`
   - Set `APP_URL=https://learn.example.com`
   - Set `SESSION_SECURE_COOKIE=true`
   - Set initial admin credentials: `ADMIN_MOBILE=017XXXXXXXX`, `ADMIN_PASSWORD=StrongPassword123!`

### 3. Deploying the Stack

Build production images and start services:
```bash
make prod-build
make prod-up
```

Run database migrations:
```bash
docker compose -f compose.yaml -f compose.prod.yaml exec -T app php artisan migrate --force
```

Run initial seeders (creates categories, site settings, baseline policies, and initial admin account):
```bash
docker compose -f compose.yaml -f compose.prod.yaml exec -T app php artisan db:seed --force
```

Check health status:
```bash
curl -I https://learn.example.com/up
# Should return HTTP/2 200 OK
```

---

## Operating Modes: Temporary Live Demo vs. Paid Public Launch

| Aspect | Temporary Live Demo | Paid Public Launch |
|---|---|---|
| **Purpose** | Stakeholder demonstrations, user-testing flows | Real student enrollments and commercial operation |
| **`SMS_DRIVER`** | `bypass` | `provider` (real BD gateway) |
| **OTP Code** | Any 6 digits accepted | Real 6-digit code delivered to handset |
| **Admin Banner** | Visible warning alert banner on dashboard | No warning banner |
| **Server Log** | Critical log alert on boot | Normal operational logging |
| **Handset Ownership** | **NOT verified** — anyone entering a mobile can sign up | **Fully verified** via SMS PIN |
| **Payment Accounts** | Demo placeholder numbers | Real verified personal bKash/Nagad/Rocket accounts |
| **Policies** | Default baseline drafts | Reviewed legal terms, privacy, and refund policies |
| **Backups** | Optional | Automated nightly cron with off-server copy |

> [!WARNING]
> Running in **Temporary Live Demo** mode (`SMS_DRIVER=bypass`) in production poses account takeover risks because ownership of the mobile number is not verified. Never accept real money or promise student data confidentiality while running with the bypass driver.

---

## Backups & Disaster Recovery

Backups are automated using `scripts/backup.sh`, which dumps the MariaDB database with `mariadb-dump` and archives all public uploads and private payment screenshots.

### Automated Nightly Cron

Install a host cron job to run nightly at 3:00 AM:
```bash
sudo crontab -e
```
Add the following line:
```cron
0 3 * * * cd /opt/govjob && ./scripts/backup.sh >> /var/log/govjob_backup.log 2>&1
```

- Backups are stored in `backups/govjob_backup_YYYYMMDD_HHMMSS.tar.gz`.
- Backups older than **14 days** are automatically pruned.

### Off-Server Backup Copy

Configure `rclone` or `rsync` to mirror `backups/` to an external S3 bucket, Cloudflare R2, or remote storage server:
```bash
# Example using rclone after backup runs:
rclone sync /opt/govjob/backups/ remote:govjob-backups-bucket/
```

### Disaster Recovery / Restore Drill

To restore from a backup archive:
```bash
./scripts/restore.sh backups/govjob_backup_YYYYMMDD_HHMMSS.tar.gz
```
The script will:
1. Extract the database SQL dump and storage contents.
2. Import `database.sql` into MariaDB.
3. Restore storage assets (`public` banners/photos and `private` screenshots).
4. Clear all application caches (`php artisan optimize:clear`).

---

## Security Invariants

- **Facebook Secret Group URLs**: Never exposed to guests, non-enrolled students, or public catalog listings. Only visible to students with an active, approved enrollment record.
- **Private Screenshots**: Stored on the private local disk (`storage/app/private/screenshots`), never placed under the public web root. Only accessible to staff and admin via the authenticated streaming endpoint (`/api/v1/admin/form-responses/{id}/screenshot`).
- **Payment Uniqueness**: Enforced at the database engine level via MariaDB virtual generated columns to prevent duplicate pending submissions per student per course and duplicate transaction IDs on active submissions.
- **Admin-Only Restrictions**: Unapproving a payment, blocking a student, resetting passwords, managing staff accounts, and viewing aggregate revenue reports are strictly locked to `admin` roles (`403 Forbidden` for staff).
