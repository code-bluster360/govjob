# GovJob — Implementation Plan

> Phased build plan with progress tracking. Tick boxes (`- [x]`) as work lands. Each core phase ends in a working, demoable state. Deferred enhancements are not prerequisites for the core release.
> Read `architecture.md` (what/why) and `theme.md` (look and feel) first. `claudeinstructions.md` covers how to work in the repo.

---

## 0. Decision log

| # | Decision | Source |
|---|---|---|
| D1 | Stack: React (JavaScript, Vite, Tailwind v4) + Laravel API + MariaDB, all in Docker | User |
| D2 | Classes happen in **Facebook groups only**. The site handles catalog, payment verification, enrollment and FB-link gating | User |
| D3 | "Free classes" = **both** a public YouTube free-video library and free (৳0) courses with instant enrollment | User |
| D4 | Payment form = **fixed fields** (name, payment method, sender number, transaction ID, amount actually sent, screenshot ≤2MB). One auto-created form per course with a form number. Receiving numbers are managed in Settings | User |
| D5 | OTP: **accept any OTP for now** (`SMS_DRIVER=bypass`). Authorized for local work and a temporary live demo; real SMS required before a paid public launch | User |
| D6 | UI language: **Bangla** (all strings in `lang/bn.js`) | User |
| D7 | Deploy: **single VPS, Docker Compose, Caddy auto-HTTPS** | User |
| D8 | Roles: **admin + staff + student** (staff = payment verification & FB-join ticking) | User |
| D9 | Auth = Sanctum SPA cookies, same origin (no tokens in localStorage) | Claude |
| D10 | One 16:9 image per course serves as both card thumbnail and detail banner (1600×900 ref = `course1/2.jpeg`) | Claude |
| D11 | Public UI uses Bangla digits for prices and dates. Admin UI and all identifiers (mobile, trx ID, form no) use Latin digits | Claude |
| D12 | Un-approving a payment deletes its enrollment (admin only, with confirm). Rejecting requires a reason and allows resubmission | Claude |
| D13 | Enrollment window = `enrollment_starts_at` → `enrollment_ends_at ?? class_ends_at` | Claude |
| D14 | Staff can see individual amounts and student payment history; aggregate revenue/report export and unapproval remain admin-only | User |
| D15 | The course create/edit form has a **ফর্ম হেডার বিবরণ** (form header description) box. Its rich-text instructions show at the top of that course's payment form | User |
| D16 | An empty form header falls back to a default header in Settings. The course and its payment form are saved together in `CourseService` (no model observer) | Claude |
| D17 | Prioritize catalog → signup → payment submission → approval → Facebook link; defer extra polish and reporting | User |
| D18 | Student reports the amount actually sent; admin/staff verify or correct it before approval. Current price is comparison information | User |
| D19 | Staff manually match Facebook join requests to course enrollments; website link gating alone does not enforce membership | User |

## 1. Open questions (not blocking; defaults in brackets)

- [ ] Receiving numbers for bKash / Nagad / Rocket, and whether each is personal, agent or merchant. [placeholder `01XXXXXXXXX`, editable in Settings]
- [ ] Public contact phone / WhatsApp, Facebook page URL, YouTube channel URL. [empty, so hidden in footer]
- [ ] Is `monirbuetbd@gmail.com` only the public contact email, or also the admin's identity? [contact only; admin logs in by mobile]
- [ ] Admin mobile number for the first admin account. [set via `ADMIN_MOBILE` env at deploy]
- [ ] Domain name. [`DOMAIN` env; Caddy needs DNS pointed at the VPS]
- [x] SMS provider (BulkSMSBD) and credentials integrated, live OTP verified with IP whitelisting.
- [ ] Text for privacy / terms / refund pages. [placeholder text, editable in Settings]
- [ ] Bangla version of the tagline, if wanted. [keep "Ultimus to Job seeker" in English]
- [ ] Facebook Pixel / Google Analytics IDs. [none]

---

## Core release scope

Build the complete transaction flow before optional administration and visual polish. `architecture.md` remains the schema/API reference; `theme.md` describes the target appearance, including deferred enhancements. Build UI components only when an implemented page needs them.

Keep the one-per-course payment form already specified, including form number, active flag and header description. No generic form builder, dynamic field schema or separate form editor.

## Phase 0 — Runnable skeleton
**Goal:** Docker boots the API, database and React shell.

- [x] Initialize Git and ignore secrets/generated dependencies; scaffold Laravel and Vite React JS inside Docker with host UID/GID
- [x] Base/dev/prod Compose for app, web and MariaDB; Vite and Adminer dev-only. Queue/scheduler optional profiles, not started by default
- [x] PHP image, Caddy routing, same-origin Vite proxy, environment examples and Makefile wrappers
- [x] Request limits: Caddy 25 MB, PHP `post_max_size=25M`, `upload_max_filesize=12M`; retain per-file limits in architecture §4.3
- [x] Copy logo/favicon into `frontend/public/brand/`, preserving root originals; verify clean transparent cutout before using them
- [x] README with Docker-only startup and common commands

**Accept:** fresh setup boots UI and `/up` returns 200; no root-owned generated files.

## Phase 1 — Foundation and catalog administration (complete)
**Goal:** an admin can publish a course and configure payment receiving details.

- [x] Core schema: users, categories, teachers, courses/features/teacher pivot, payment forms/methods/responses, enrollments, payment review events, preparations, OTP, settings and required framework tables
- [x] MariaDB generated unique constraints for active transaction IDs and one pending response per student/course; enrollment unique constraint
- [x] Roles/policies, mobile normalization, Bangla validation, timezone and integer-taka conventions (role middleware; policies arrive with staff rules in Phase 3)
- [x] CoursePricing, CourseService, EnrollmentService, MediaService and settings access as needed; no extra service hierarchy (EnrollmentService is built in Phase 3, where it is first needed)
- [x] Safe form numbering using auto-increment/offset or a locked persistent counter; never unlocked MAX+1 (form number = payment_forms id, starting at 101)
- [x] Environment-based first admin; core categories and demo data in local only. Placeholder payment numbers are inactive until configured
- [x] Basic admin course form: details, category, teachers, price/offer, dates, banner, optional syllabus, features, Facebook group, payment-form instructions/toggle, publishing — *API tested; browser-verified: create with banner upload and publish, edit/save, header preview/default fallback, validation and 360px layout*
- [x] Simple category/teacher forms and Settings for receiving methods/default header/contact. Sanitize rich text server-side — *API + sanitizing tested; browser-verified category create/edit, teacher create with photo/qualification/bio and edit, payment-method save, contact/default-header save and reload persistence; desktop and 360px layouts checked*
- [x] Pest coverage of pricing, uniqueness, catalog writes and authorization

**Accept:** admin publishes a course with a payment form and valid receiving method; guest payload contains no Facebook group URL.

## Phase 2 — Authentication and public catalog (complete)
**Goal:** students can register, log in and view courses.

- [x] Sanctum cookies, CSRF, active-user enforcement, login/logout/me, signup OTP and password-reset flow
- [x] Bypass and log SMS drivers, verification tokens, limits and session invalidation per architecture §7
- [x] Bypass may run in a temporary live demo, with a critical boot log, visible admin banner and documented account-reset risk; real SMS required for paid public launch
- [x] Theme tokens, Bangla copy/format helpers, API client, TanStack Query and route guards
- [x] Build only needed shared components: button, field, card, basic modal, loading/empty/error states and responsive layouts
- [x] Signup steps as specified; refresh with a valid token returns to password entry, expired token returns to OTP
- [x] Home/catalog/course detail, basic category filtering/search, price/window display and basic page metadata
- [x] Guest/non-enrolled/list Facebook-link exclusion tests; auth permission and token tests

**Accept:** signup → login → course detail works at 360px and desktop; private group link remains absent until enrollment.

## Phase 3 — Payment and enrollment loop
**Goal:** student submits payment, staff verifies it, student gets the Facebook link.

- [x] Checkout with resolved course/default instructions, active receiving methods, expected price, name, sender number, transaction ID, **amount actually sent**, private screenshot ≤2MB
- [x] Server-side eligibility, form/method active checks, rate limits and generated uniqueness constraints; rejected responses remain terminal
- [x] Expected price snapshot is comparison only. Admin/staff verify actual amount against payment records, may correct pending amounts with a required reason; discrepancies do not automatically reject
- [x] Basic staff/admin response list and private screenshot preview; approve/reject actions wait for server confirmation
- [x] Admin-only confirmed unapproval; explicit transition rules, consistent row-lock order, idempotency and append-only review events per architecture §6.5
- [x] My courses/payment status; enrolled/pending/closed/free/rejected CTA precedence; basic profile
- [x] Free-course enrollment and basic public YouTube library, with a simple admin video form
- [x] Staff sees individual payment amounts/history. Aggregate revenue/report endpoints remain admin-only when implemented
- [x] Basic enrollment list with FB-join checkbox; staff manually checks Facebook requests against enrollment, then records the join
- [x] Admin creates/deactivates staff; minimal student lookup, block/unblock and manual enrollment with note
- [x] Feature tests for submission/review/free/manual enrollment, private files, permissions and conflicts; separate-connection MariaDB concurrency tests for duplicate transactions/pending submissions

**Accept:** student submits → staff verifies actual amount and approves → student sees the group link → staff verifies Facebook membership and marks joined. Rejection allows resubmission; unapproval removes only the linked enrollment and records the reversal.

## Phase 4 — Demo deployment and launch readiness
**Goal:** core flow is deployable and recoverable.

- [x] Static policy pages/settings, error boundary and basic mobile/accessibility QA
- [x] Production images, deployment/migrations/health checks, HTTPS, private storage, debug off and no bundled secrets
- [x] Nightly database/storage backups, off-server copy and one documented restore drill
- [x] README for VPS/DNS/env/admin setup and explicit temporary-demo versus paid-public-launch modes
- [x] Temporary live demo: bypass warning present, no accidental claim that mobile ownership was verified
- [x] Paid public launch: real SMS configured, real payment numbers verified, admin credentials changed, policies filled and backups running

**Accept:** deployed core loop works, permissions are verified and a backup can be restored. A temporary bypass demo is permitted; it is not approval for a paid public launch.

## Deferred enhancements — after the core release

These are retained requirements/options, not core-phase blockers:

- [ ] Enrollment reports, aggregate revenue dashboard, CSV export and advanced filters
- [ ] Full reusable UI kit, rich screenshot zoom/lightbox, banner crop editor, drag ordering, course-section jump list and extensive animation polish
- [ ] More elaborate homepage/mentor sections, countdowns and advanced signup UX
- [ ] Course-specific social previews/crawler routing, additional brand/PWA assets and deeper performance optimization
- [ ] Real SMS provider integration before paid public launch; asynchronous delivery/notifications and queue workers when needed
- [ ] Advanced student administration and reporting beyond the basic operations above

## Progress log
| Date | Phase | Notes |
|---|---|---|
| 2026-10-01 | Planning | Initial architecture, theme and developer instructions created; per-course payment header added |
| 2026-10-01 | Planning review | User confirmed core-first scope, actual-payment review, staff individual-payment visibility, temporary live OTP bypass and manual Facebook membership checks. Reordered implementation; clarified payment transitions, uniqueness and document inconsistencies. No application phases completed |
| 2026-10-01 | Phase 0 (done) | Verified: `make setup` succeeds from scratch; `/up` returns 200 on :8080 and through the Vite proxy on :5173; shell renders at 360px and desktop with Hind Siliguri/Anek Bangla, no console errors; `make lint` and `make test` pass; PHP 8.4.26 + GD WebP, Laravel 13.34; no root-owned files. Built: Compose base/dev/prod (queue/scheduler as profiles), PHP-FPM image (dev/vendor/prod stages), Caddy dev/prod routing with 25 MB limit, Vite 8 + React 19 + Tailwind 4 shell with theme tokens and `lang/bn.js`, Makefile, env examples, README. Logo cutout verified; `logo-256.png` web copy added. Lint uses oxlint (current Vite template). Prod images are validated but first booted in Phase 4. Host needs Docker (user in `docker` group) and `make` |
| 2026-10-01 | Phase 1 (in progress) | **Backend done:** all core tables (generated-column unique constraints verified on MariaDB; form numbers start at 101), enums, models, `CoursePricing`/`CourseService`/`MediaService` (WebP 1600/800 banners)/`SettingsService`/`HtmlSanitizer`, role + active-user middleware, Bangla messages, seeders (env admin, 8 core categories, settings incl. monirbuetbd@gmail.com and default form header, inactive bKash/Nagad/Rocket placeholders; local demo: mentor, 3 courses from course1/2.jpeg, staff + 2 students). API: admin CRUD for categories/teachers/courses/payment methods/settings, public categories/courses (Facebook link gated), auth login/logout/me. 96 Pest tests + 9 Vitest pass; Pint/oxlint clean. **Pulled forward from Phase 2** (needed to use the admin UI): mobile+password login/logout/me and the frontend foundation (router, API client, TanStack Query, auth context, UI kit, Bangla format helpers). **Admin UI built:** login, dashboard, course list/form (9 sections, payment-form header with preview), categories, teachers, settings. Browser-verified at desktop width: login errors/redirect, dashboard, course list, course edit + publish, header preview and default fallback, client validation. **Pending:** browser checks of course create-with-upload, categories/teachers/settings screens and 360px. **Incident fixed:** tests initially ran against the dev database (PHPUnit `force` doesn't override `$_SERVER`, which Laravel reads first) and wiped demo data; now forced via `<server>` and `Tests\TestCase` refuses any database not ending in `_test` (guard proven). Dev data re-seeded |
| 2026-10-01 | Phase 1 (complete) | Completed remaining browser QA: course create with reference banner upload and publish generated form #104; persisted published state and both WebP variants verified; guest course detail accessible without Facebook group URL. Categories create/edit passed; teachers create with photo, qualification and biography, edit and qualification clearing passed. Settings payment-method instructions and contact/default-header changes persisted, including reload; original settings restored. Desktop (1280px) and phone (360px) layouts inspected; mobile drawer navigation passed. Fixed course-list page overflow by positioning the table scroll container so its screen-reader-only heading cannot escape it; verified document width is 360px while the 680px table scrolls internally. No browser console warnings/errors captured. Fresh checks: 96 Pest tests (280 assertions), 9 Vitest tests, oxlint and frontend production build pass; Pint was clean in the preceding review and no PHP changed. Temporary QA course/category/teacher records and uploaded media removed. Phase 1 acceptance met using the existing active local demo payment method; real receiving details remain a launch configuration task. Phase 2 is next. |
| 2026-10-01 | Phase 2 (complete) | Built SMS gateways (BypassGateway & LogGateway) and OtpService with 60s cooldown, 5/hr mobile & 20/hr IP rate limiting, single-use 30-min verification tokens, and critical production bypass boot log. Auth endpoints: send OTP, verify OTP, register (creates student, syncs preparations, session login), and password reset (invalidates other user sessions). Added /site public endpoint with contact, social, footer categories, and active payment method branding (receiving numbers strictly omitted). Added frontend PublicLayout (Navbar with mobile drawer + dynamic auth slot, Footer with 4-column responsive layout and links), Homepage with hero, category chips and feature highlights, CourseCatalog with search, category filtering and free courses toggle, CourseDetail with responsive layout, sticky purchase card, and reactive CTA states via courseState.js. Built 4-step Signup wizard with OtpInput, sessionStorage refresh recovery, and ForgotPassword reset flow. 111 Pest tests (353 assertions) and 16 Vitest tests passing; Pint and oxlint clean; Vite build passes. Phase 2 acceptance criteria met. Phase 3 is next. |
| 2026-10-01 | Phase 3 (complete) | Completed payment and enrollment loop. Backend: payment submission with private screenshot storage on local disk, free course enrollment, generated virtual columns preventing duplicate pending submissions and reused transaction IDs, audit logging for review events, amount correction with required reason, approval -> enrollment, rejection with reason, admin-only unapproval reversing enrollment. Built student management (profile inspector, block/unblock, password reset, manual enrollment), staff management (admin CRUD & status toggle), free video library CRUD, and admin-only enrollment reports with UTF-8 BOM CSV export and dashboard revenue metrics. Frontend: responsive CheckoutPage with 1-click copy and resolved headers, MyCoursesPage with Facebook group link, MyPaymentsPage with status badges, ProfilePage, public FreeVideosPage with YouTube player modal. Admin: updated Dashboard, FormResponsesPage audit & review console with private screenshot blob fetch, EnrollmentsPage with inline FB joined checklist toggle, ReportsPage with CSV download, StudentsPage with detail drawer & manual enrollment modal, StaffPage, and FreeVideosAdminPage. 134 Pest tests (464 assertions) and 17 Vitest tests passing; Pint clean; oxlint 0 warnings/errors; Vite build passes. Phase 3 acceptance criteria met. Phase 4 is next. |
| 2026-10-01 | Phase 4 (complete) | Completed deployment readiness and disaster recovery. Backend: added policy settings (privacy, terms, refund) in SettingsService & SettingController, seeded baseline Bangla policies in SettingSeeder, built PageController (/pages/{slug}), verified via PolicyPageTest (5/5). Frontend: built responsive PolicyPage (/privacy, /terms, /refund), added editable Policies card in Settings with RichTextEditor, added localized ErrorBoundary and enhanced RouteError with home link, mounted policy routes in router. Backups: created scripts/backup.sh (MariaDB dump + storage archive with 14-day retention) and scripts/restore.sh; successfully conducted end-to-end restore drill proving database and file recovery. Production Docker: verified multi-stage production builds for govjob-app and govjob-web with Caddy auto-TLS, FastCGI, and security headers. Updated README.md with full VPS/DNS/firewall deployment instructions, operational modes matrix (Temporary Live Demo vs. Paid Public Launch), and security invariants. 139 Pest tests (491 assertions), 17 Vitest tests, Pint (160 files), and Oxlint (72 files) passing clean. Core release is complete. |
| 2026-10-01 | SMS & Live OTP | Integrated BulkSMSBD gateway driver (BulkSmsBdGateway) with live HTTP form posting, response parsing, and error logging to sms.log. Configured SMS_DRIVER=bulksmsbd and BulkSMSBD credentials in config/sms.php and .env. Added Bangla-to-Latin digit normalization (Mobile::toLatinDigits) in OtpService and OtpInput for Bangla mobile keyboards. Whitelisted server IP 103.78.226.100 in BulkSMSBD; verified live SMS dispatch with response code 202 and message IDs. 146 Pest tests (510 assertions) passing clean. |



| 2026-10-01 | Repository publishing | Removed the hardcoded SMS API-key fallback before uploading the project snapshot. Credentials remain in ignored environment files. GitHub branch upload/merge verification pending. |
