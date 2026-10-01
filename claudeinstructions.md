# GovJob — Instructions for Claude (and any developer)

GovJob is a Bangla-language, dark-themed LMS for Bangladeshi government-job candidates. Students buy courses via manual bKash/Nagad/Rocket payments. Admin/staff approve them, and enrolled students get the course's private Facebook-group link.

**Read before working:**
1. `implementation.md`: current phase, decision log, open questions. **Work on the earliest unchecked core-release phase** unless told otherwise. Deferred enhancements are not launch prerequisites.
2. `architecture.md`: data model, business rules, API, roles. Authoritative.
3. `theme.md`: colors, fonts, components, Bangla copy glossary. Authoritative for UI.

---

## 1. Golden rules

1. **Docker only.** PHP, Composer and Node are *not* installed on the host. Run everything through `make` (or `docker compose exec`). Never tell the user to `npm install` or `php artisan` on the host.
2. **The FB group link is the product.** `facebook_group_url` must only reach enrolled students of that course or admin/staff. Never add it to list endpoints, public payloads, logs or error messages. Keep the guarding Pest test green.
3. **Authorization is server-side.** Hiding UI is cosmetic. Every admin route has `role:` middleware and/or a Policy matching the matrix in `architecture.md` §7.5.
4. **Payment screenshots are private** (local disk). Only stream them through the admin endpoint.
5. **No hardcoded colors, fonts or user-facing UI copy.** Colors come from tokens (`bg-surface`, `text-primary-400`, …). User-facing text comes from `src/lang/bn.js`. Backend messages come from `lang/bn/*.php`.
6. **Business rules live in one place each:** pricing/window in `CoursePricing`, course + payment-form writes (incl. form header description) in `CourseService`, enrollment changes in `EnrollmentService`, CTA logic in `frontend/src/lib/courseState.js`. Don't re-implement them inline.
7. **Docs stay true.** When behavior changes, update `architecture.md` / `theme.md` in the same change. Tick `implementation.md` checkboxes and add a progress-log row when a task lands.
8. **Ask before** deleting user files (logo, favicon, course banners in root), changing decisions in the decision log, adding paid services, or anything touching production. Commit only when the user asks.

---

## 2. Commands (Makefile)

| Command | Does |
|---|---|
| `make setup` | first run: `.env` files, images, Composer/npm dependencies, app key, migrations |
| `make up` / `make down` | start / stop dev stack (`compose.yaml` + `compose.dev.yaml`) |
| `make build` | rebuild images |
| `make logs s=app` | follow logs (optionally one service) |
| `make sh` | shell in the `app` container |
| `make artisan c="migrate"` | any artisan command |
| `make composer c="require x/y"` | composer in the container |
| `make npm c="install x"` | npm in the `vite` container |
| `make fresh` | `migrate:fresh --seed` (incl. DemoSeeder in local); also clears uploaded media |
| `make test` | Pest (on the `govjob_test` database) + Vitest |
| `make test-db` | create the `govjob_test` database if missing (run automatically by `make test`) |
| `make pint` / `make lint` | PHP format (Pint) / frontend lint (oxlint) |
| `make prod-build` / `make prod-up` / `make prod-down` | build / start / stop the production stack |
| `make deploy` / `make backup` | deploy on the server / DB dump + storage tarball (added in Phase 4) |

Dev URLs: app **http://localhost:5173** (Vite, proxies API) · API direct **http://localhost:8080** · Adminer **http://localhost:8081**.
Dev logins come from `backend/.env` (`ADMIN_MOBILE` / `ADMIN_PASSWORD`). DemoSeeder students use password `password`. OTP: **any 6 digits** while `SMS_DRIVER=bypass`.

Generated files must not be root-owned: containers run with the host `UID`/`GID`. If you scaffold with `docker run`, pass `--user "$(id -u):$(id -g)"`.

---

## 3. Backend conventions (Laravel, `backend/`)

- API under `/api/v1`, controllers grouped `Auth/ Public/ Student/ Admin/`. Keep them thin: validation in **FormRequests**, logic in **Services**, output via **API Resources**.
- JSON keys are `snake_case`. Money is **integer taka**. Datetimes are ISO-8601 with `+06:00` (app TZ `Asia/Dhaka`).
- Enums in `app/Enums` (backed string enums), cast on models. No magic strings for roles or statuses.
- Use DB uniqueness constraints for active transaction IDs and pending submissions (architecture §5.1); query locks alone are insufficient as a specified invariant. Every state change that touches more than one row (approve, unapprove, enroll, register) runs in `DB::transaction` and uses `lockForUpdate` where races matter (trx-ID uniqueness, one pending per user+course).
- Mobile numbers: always normalize with the helper to `01XXXXXXXXX` before validating, storing or querying.
- Slugs: use `App\Support\Slug`. `Str::slug()` only roughly transliterates Bangla (বিসিএস প্রস্তুতি → `bisies-prstuti`) and can return empty, so it falls back to `course-{id}` / `teacher-{id}`. Admins may set a slug explicitly.
- Files: through `MediaService` only. UUID names, delete old files on replace/delete.
- HTML input (description, bio, policies): purify on save, never on read.
- Validation/HTTP error messages are in Bangla. Add new attribute names to `lang/bn/validation.php`.
- Tests: cover business invariants and endpoint permission boundaries; add happy-path tests for implemented endpoints. Use factories, not seeders, in tests. Run `make test` before saying something works.
- Format with Pint (`make pint`).

## 4. Frontend conventions (React JS, `frontend/`)

- **JavaScript (JSX), not TypeScript.** Function components + hooks. Files: components `PascalCase.jsx`, utilities `camelCase.js`.
- Server data **only** via TanStack Query (`useQuery`/`useMutation`) with keys from `lib/queryKeys.js`. After mutations, invalidate the affected keys (e.g. approving a payment invalidates form-responses, dashboard and enrollments).
- API calls live in `src/api/*.js`. Components never call axios directly.
- Forms: react-hook-form + zod. Mirror the backend rules, then map 422 `errors` onto fields.
- Styling: Tailwind utilities with **theme tokens only**. Reuse `components/ui/*`. Don't create one-off buttons or inputs. If a new pattern is needed, add it to the UI kit **and** to `theme.md`.
- Strings: `t('key')` from `lang/bn.js`. Keep keys grouped by page/feature.
- Numbers/dates: `lib/format.js`. Public = Bangla digits, admin/identifiers = Latin (see `theme.md` §3.2).
- Every page has loading (skeleton), empty and error states, and works at **360px** width.
- Accessibility: labels on every input, visible focus, `alt` text, status shown as text and not only color.
- Never store passwords or tokens in `localStorage`/`sessionStorage`. The signup wizard may store `{step, mobile, verification_token}` in `sessionStorage` only.

## 5. UI quick reference (details in `theme.md`)

- Dark only. Background `bg` `#070D12`, cards `surface`. Primary **green** `primary-500`, secondary **blue** `secondary-600`, **gold** `accent-500` only for "Job", discounts and highlights.
- Fonts: Hind Siliguri (body), Anek Bangla (headings). Line-height ≥ 1.6.
- Navbar: logo left, then সকল কোর্স · ফ্রি ক্লাস · আমার কোর্স, then the auth slot (লগইন / সাইন আপ → avatar menu for students → **ড্যাশবোর্ড** for admin/staff).
- Course images are 16:9 (1600×900), like `course1.jpeg` / `course2.jpeg`.

## 6. Definition of done (per task)

- [ ] UI changes work in the browser at 360px and 1280px (when browser tools are available)
- [ ] Relevant tests added/updated and pass for code changes; documentation-only edits need consistency checks, not application tests
- [ ] Permission boundary verified (guest / student / staff / admin as relevant)
- [ ] Strings in `lang/bn.js`, colors from tokens, no console errors
- [ ] `implementation.md` checkbox ticked and docs updated if behavior changed

## 7. Known gotchas

- Sanctum SPA auth needs `GET /sanctum/csrf-cookie` before login/register, and the SPA and API must share an origin (Vite proxy in dev, Caddy in prod). If you get a 419, that's CSRF; a 401 right after login usually means a `SANCTUM_STATEFUL_DOMAINS` / `SESSION_DOMAIN` mismatch.
- Multipart updates: browsers can't send files with `PUT`, so use `POST` + `_method=PUT`.
- MariaDB has no partial unique indexes. Trx-ID uniqueness (pending/approved only) and one-pending-per-course use nullable generated columns with unique indexes (architecture §5.1). Convert duplicate-key errors into 422 validation errors.
- The CSV export needs a UTF-8 BOM so Excel shows Bangla correctly.
- Tests must only touch `govjob_test`. The container sets `DB_*` in the environment and Laravel reads `$_SERVER` before `getenv()`, so `phpunit.xml` forces the test database via `<server>` (PHPUnit's `force` on `<env>` alone is not enough). `Tests\TestCase::setUpTraits()` refuses any database whose name doesn't end in `_test`; never weaken that guard. (A trait hook like `beforeRefreshingDatabase()` would be shadowed by the RefreshDatabase trait itself.)
- `SMS_DRIVER=bypass` accepts any OTP. That is intended for now (decision D5). Don't "fix" it. Production shows a warning banner until a real driver is configured. Bypass is authorized for a temporary live demo only; paid public launch requires real SMS.
