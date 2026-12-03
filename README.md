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

## Course materials

In **Admin → Courses → Materials** (or **Course materials** in the sidebar), select a course and create subjects, then topics/classes. Each class supports multiple named YouTube/video links, PDF links or uploads, exam links, other links and attachments. Use **Earlier/Later** to set the order of subjects, classes and resources; use **Edit** to rename or move a class/resource to another parent in the same course. Deleting a subject or class also removes its resources and private uploaded files.

Classes start as drafts. Check **Published** in the class editor when ready. Enrolled students see **কোর্স ম্যাটেরিয়ালস** on My Courses and the course detail page, with searchable subjects/classes/resources. Access follows the enrollment record; removing enrollment revokes access. Uploaded files are private and checked on every request. External links are visible only within authorized material listings, but the external provider controls access after a link is shared.

Admins always have management access. In **Admin → Staff → Create/Edit**, enable **Manage course materials** to grant a staff member management access across all courses. It is off by default and does not grant course pricing/settings or other admin permissions.

Uploads allow PDF, MP4/WebM video, or supported document/archive/image attachments up to **50 MB per file**. Larger videos can use external links. PHP and Caddy upload limits have been raised accordingly; rebuild those containers when deploying. Apply the new database migration with the normal deployment flow (`make deploy`); deploying only the frontend will not enable this feature.

Security checks cover unauthenticated/shared-file requests, cross-course IDs, revoked enrollments, blocked accounts, hidden classes, forged role fields, revoked staff permissions and public-catalog leakage. Private storage's generic signed-file routes are disabled; material downloads always use the authenticated controller and `private, no-store` cache headers. External links and files already downloaded by an enrolled student cannot be made unshareable by frontend controls.

## Student course transfers

Admins can use **Students → Details → Transfer course** on an enrolled course. Select a published destination, enter any **additional money already received** (zero is allowed), and optionally add a payment reference/note. Access moves from the old course to the new course immediately, the Facebook join checklist resets, and the original paid amount plus the additional amount becomes the enrollment's total. Duplicate destinations and repeated submissions are guarded on the server. Transfer history records the source, destination, amount, administrator and date. Original payment submissions stay unchanged; unapproval of a payment linked to a transferred enrollment is blocked to avoid silently deleting migrated access.

Enrollment reports continue to show current enrollment totals, allocated to the current course under the original enrollment date; these are not a transaction-date cash ledger. The dated additional receipts are recorded in each student's transfer history. Deploy the new `course_transfers` migration before using this feature.

## SEO metadata

Public routes have page titles/descriptions, canonical links, Open Graph and Twitter tags. Course metadata uses public titles, descriptions and banners. Account/admin/checkout/material pages are marked `noindex`, with a matching production `X-Robots-Tag` header. Set `VITE_SITE_URL` before building when a fixed production canonical origin is needed; otherwise metadata uses the current origin. The initial HTML has generic GovJob metadata. This is a client-rendered React app: crawlers that do not execute JavaScript receive the generic tags; per-course social previews would require server rendering or prerendering.

All embedded YouTube players (free classes and enrolled course materials) use YouTube native controls inside the video and a separate Plyr toolbar below it. Students choose resolution from YouTube Settings → Quality; available resolutions depend on the video and YouTube. The `/player-demo` page previews the same shared player.

### Admin activity logs

Admin → Activity logs shows authenticated admin/staff management requests, account requests, successful sign-in/sign-out and protected file access, including denied/invalid actions that reach the audit middleware. Records contain a snapshot of actor ID/name/role, client IP, HTTP method, controller action, resource path, result status and UTC timestamp (displayed/filtered in Bangladesh time). Passwords, request bodies, query strings and file contents are not stored. Guest/failed sign-ins and requests rejected before authentication/audit middleware are not included. Logging starts after deployment; historical actions cannot be reconstructed.

Only admins can read/search the paginated log API. No update/delete API or retention purge exists. MariaDB triggers reject UPDATE and DELETE, and actor snapshots survive account deletion. A database/server owner can still drop triggers/tables, truncate or restore older data; this is not external immutable storage. Recording runs at request termination; process/database failure can prevent an entry, so this is an operational activity history, not a transactional compliance ledger. Backups include the table. Production client IP relies on the existing Caddy proxy boundary: keep PHP-FPM private and configure trusted upstream proxies explicitly if adding a CDN.
