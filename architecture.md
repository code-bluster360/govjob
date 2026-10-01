# GovJob — Architecture

> How the system is built and why. Business rules here are **authoritative**: if code disagrees with this file, either the code is wrong or this file must be updated in the same change.

---

## 1. What we are building

GovJob is a course-selling LMS for Bangladeshi government-job candidates (BCS, Bangladesh Bank, BPSC, Government Banks, NTRCA, Primary Teachers, Primary Head Teachers, other job seekers).

- **Teaching happens in private Facebook groups.** The website is the catalog, sign-up, manual-payment and enrollment system that controls *who gets the Facebook group link*. Staff manually match Facebook join requests to course enrollments; the link can be forwarded and does not itself enforce group membership.
- Payments are **manual mobile-money** (bKash / Nagad / Rocket "Send Money"). The student submits a payment form, and admin/staff verify it and tick **অনুমোদিত**. That creates the enrollment and reveals the FB group button.
- **Free content:** a public free-video library (YouTube) and **free courses** (price ৳0, instant enrollment).
- UI language: **Bangla**. Theme: dark, green + blue (see `theme.md`).

---

Core release scope and build order are in `implementation.md`. Reports, extensive UI polish, crawler previews and optional queue infrastructure are deferred; their specifications below remain the target for later work.

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | **React 19 + Vite + JavaScript (JSX)** | SPA, no TypeScript (by decision) |
| Styling | **Tailwind CSS v4** | Tokens in `@theme` (see `theme.md` §9) |
| Routing | React Router v7 (library / data-router mode) | |
| Server state | TanStack Query v5 | All API reads/writes go through it |
| Forms | react-hook-form + zod | Same rules as backend FormRequests |
| HTTP | axios | `withCredentials`, `withXSRFToken` |
| Rich text | TipTap (admin course description) | Output HTML, sanitized server-side |
| UI helpers | lucide-react, sonner (toasts), react-helmet-async (meta) | |
| Backend | **Laravel (latest stable, ≥12) on PHP 8.4** | JSON API only, no Blade pages except the OG-preview route |
| Auth | **Laravel Sanctum, SPA cookie mode** | Session cookie + CSRF, same origin, no tokens in localStorage |
| Database | **MariaDB 11.4 LTS** | utf8mb4 / `utf8mb4_unicode_ci` (Bangla-safe) |
| Queue / cache / session | Laravel `database` drivers | No Redis needed at this scale; swap later via env |
| Images | intervention/image v3 (GD) | Banner → WebP 1600w + 800w |
| HTML sanitizing | mews/purifier | Course description, teacher bio |
| Tests | Pest (backend), Vitest (frontend `lib/`) | |
| Web server / TLS | **Caddy 2** | Auto HTTPS (Let's Encrypt), serves SPA, FastCGI → PHP-FPM |
| Containers | Docker + Docker Compose v2 | Dev and prod from the same base files |

---

## 3. Repository layout

```
Govjob/
├── CLAUDE.md                 # imports claudeinstructions.md (auto-loaded by Claude Code)
├── claudeinstructions.md     # rules for AI/dev work in this repo
├── theme.md                  # design system
├── architecture.md           # this file
├── implementation.md         # phased plan + progress checkboxes
├── README.md                 # setup & deploy guide for humans
├── Makefile                  # all common commands (wrap docker compose)
├── compose.yaml              # base services
├── compose.dev.yaml          # dev overrides (bind mounts, vite, adminer, exposed ports)
├── compose.prod.yaml         # prod overrides (built images, caddy :80/:443, restart policies)
├── .env.example              # compose-level vars (DOMAIN, DB creds, ADMIN seed)
├── docker/
│   ├── php/                  # Dockerfile (multi-stage: base → dev → prod), php.ini, opcache.ini, entrypoint.sh
│   ├── caddy/                # Dockerfile (builds frontend into image for prod), Caddyfile, Caddyfile.dev
│   └── node/                 # Dockerfile for the dev Vite container
├── scripts/
│   ├── deploy.sh             # pull → build → up → migrate → optimize
│   └── backup.sh             # mariadb-dump + storage tarball, 14-day retention
├── backend/                  # Laravel app
└── frontend/                 # React app
```

### 3.1 Backend (`backend/`)
```
app/
├── Enums/                 UserRole, UserStatus, CourseStatus, ResponseStatus, EnrollmentSource, OtpPurpose, PaymentAccountType
├── Http/
│   ├── Controllers/Api/V1/
│   │   ├── Auth/          OtpController, RegisterController, LoginController, PasswordResetController, MeController
│   │   ├── Public/        CategoryController, CourseController, TeacherController, FreeVideoController, SiteController
│   │   ├── Student/       CheckoutController, PaymentController, FreeEnrollController, MyCoursesController, ProfileController
│   │   └── Admin/         DashboardController, EnrollmentController, ReportController, FormResponseController,
│   │                      StudentController, CourseController, CategoryController, TeacherController,
│   │                      FreeVideoController, PaymentMethodController, PaymentFormController, SettingController, StaffController
│   ├── Middleware/        EnsureRole (role:admin,staff), EnsureActiveUser
│   ├── Requests/          one FormRequest per write endpoint
│   └── Resources/         API Resources (CourseResource hides facebook_group_url unless allowed)
├── Models/                User, Category, Teacher, Course, CourseFeature, PaymentForm, PaymentMethod,
│                          FormResponse, Enrollment, FreeVideo, Setting, OtpRequest
├── Services/
│   ├── Otp/               OtpService (issue / verify / consume verification tokens)
│   ├── Sms/               SmsGateway (interface), BypassDriver, LogDriver, <Provider>Driver (later), SmsManager
│   ├── CoursePricing.php  effective price, offer active?, enrollment window
│   ├── CourseService.php  create/update course + features + teachers + its payment form (form_no, header description) in ONE transaction
│   ├── EnrollmentService.php  approve / unapprove / reject / free-enroll / manual-enroll (all in DB transactions)
│   ├── MediaService.php   image → WebP variants, PDF storage, private screenshots
│   └── SettingsService.php cached key/value settings
└── Policies/              CoursePolicy, FormResponsePolicy, StudentPolicy …
config/sms.php, config/govjob.php (limits, OTP TTLs, upload sizes)
database/{migrations,seeders,factories}
lang/bn/                   validation.php, auth.php, passwords.php (Bangla messages)
routes/api.php             /api/v1/* (see §8)
routes/web.php             /og/courses/{slug} (social preview), /up (health)
tests/Feature/             Auth, Checkout, Approval, Visibility, Permissions, Reports
```

### 3.2 Frontend (`frontend/`)
```
public/brand/              logo.png, favicon.ico, og-image.jpg, apple-touch-icon.png, icon-192/512.png
src/
├── main.jsx, App.jsx, router.jsx
├── api/                   client.js (axios), auth.js, courses.js, checkout.js, admin/*.js
├── context/AuthContext.jsx     user, role, login/logout, refetch /me
├── components/
│   ├── ui/                Button, Input, Select, Textarea, Checkbox, Chip, Badge, Card, Modal, Drawer,
│   │                      Table, Pagination, Skeleton, EmptyState, FileDropzone, OtpInput, Stepper,
│   │                      PriceTag, Countdown, Lightbox, RichTextEditor
│   ├── layout/            Navbar, Footer, PublicLayout, AuthLayout, AdminLayout, AdminSidebar,
│   │                      RequireAuth, RequireRole, ScrollToTop
│   └── course/            CourseCard, CourseGrid, PurchaseCard, CourseCTA, FeatureList, TeacherCard, VideoCard
├── pages/
│   ├── public/            Home, Courses, CourseDetail, FreeClasses, StaticPage, NotFound
│   ├── auth/              Login, Signup (4-step wizard), ForgotPassword (3 steps)
│   ├── student/           MyCourses, Checkout, Profile
│   └── admin/             Dashboard, FormResponses, EnrollmentReport, Students, StudentDetail,
│                          Courses, CourseForm, Categories, Teachers, FreeVideos, PaymentMethods, Settings, Staff
├── lib/                   format.js (bn digits/money/dates), mobile.js (normalize/validate),
│                          courseState.js (CTA state machine), queryKeys.js
├── lang/bn.js             every UI string
└── styles/index.css       Tailwind + tokens
```

---

## 4. Runtime topology (Docker)

### 4.1 Production (single VPS)
The core release runs `web`, `app` and `db`. Queue and scheduler services below are optional Compose profiles, enabled only when asynchronous SMS or scheduled application work is implemented. Backups run from host cron. A real SMS driver may send synchronously at first.
```
                Internet (80/443)
                       │
              ┌────────▼─────────┐
              │  caddy (web)     │  auto-TLS for $DOMAIN, gzip/zstd, security headers
              │  /           → SPA static files (built into image), fallback index.html
              │  /api/*      ┐
              │  /sanctum/*  ├──→ FastCGI app:9000  (Laravel public/index.php)
              │  /og/*  /up  ┘
              │  /storage/*  → static from shared storage volume (public disk only)
              └────────┬─────────┘
                       │ fastcgi
              ┌────────▼─────────┐     ┌──────────────────┐     ┌──────────────────┐
              │ app (php-fpm 8.4)│     │ queue (same img) │     │ scheduler (same) │
              │ Laravel API      │     │ queue:work       │     │ schedule:work    │
              └────────┬─────────┘     └────────┬─────────┘     └────────┬─────────┘
                       └──────────────┬─────────┴────────────────────────┘
                              ┌───────▼────────┐
                              │ db (mariadb)   │  volume: db_data (not exposed publicly)
                              └────────────────┘
Volumes: db_data, backend_storage (app/queue/scheduler rw, caddy ro), caddy_data, caddy_config
```

### 4.2 Development
- Same `app`, `db` services (queue optional), with the source **bind-mounted** (`./backend → /var/www/html`).
- `vite` service (node:24-alpine) runs `npm run dev` on **http://localhost:5173**, proxying `/api`, `/sanctum`, `/storage`, `/og` → `web` (Caddy dev on :8080 → php-fpm). The browser sees one origin, so Sanctum cookies work exactly like production.
- `adminer` on **http://localhost:8081** (dev profile only). MariaDB is published on `127.0.0.1:3306` in dev only.
- Nothing runs on the host except Docker. PHP, Composer and Node are **not installed locally**. Every command goes through `make` (see `claudeinstructions.md`).
- Containers run as the host UID/GID (`UID`/`GID` build args) so generated files aren't root-owned.

### 4.3 Upload / size limits
| Where | Limit |
|---|---|
| Caddy `request_body max_size` | 25 MB |
| PHP `upload_max_filesize` / `post_max_size` | 12M / 25M |
| Payment screenshot | **≤ 2 MB**, jpg/png/webp (validated client + server) |
| Course banner | ≤ 5 MB image, 16:9 recommended 1600×900, converted to WebP |
| Syllabus | ≤ 10 MB PDF |
| Teacher photo / payment-method logo | ≤ 2 MB image |

---

## 5. Data model

All tables use `utf8mb4_unicode_ci`. Money = **unsigned integer taka** (no paisa). Time zone = **Asia/Dhaka** (app and DB connection `+06:00`). The API emits ISO-8601 with offset.

```mermaid
erDiagram
    users ||--o{ enrollments : has
    users ||--o{ form_responses : submits
    users }o--o{ categories : "prepares for (user_preparations)"
    categories ||--o{ categories : "parent → sub"
    categories ||--o{ courses : "category / sub_category"
    courses ||--o{ course_features : has
    courses }o--o{ teachers : "course_teacher"
    courses ||--|| payment_forms : "default form"
    payment_forms ||--o{ form_responses : receives
    payment_methods ||--o{ form_responses : "paid via"
    form_responses ||--o| enrollments : "approval creates"
    courses ||--o{ enrollments : has
    categories ||--o{ free_videos : groups
```

### 5.1 Tables

**users**
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| name | varchar(100) | |
| mobile | char(11) **unique** | normalized `01XXXXXXXXX`, regex `^01[3-9]\d{8}$` |
| password | varchar | bcrypt |
| role | enum(`student`,`staff`,`admin`) | default `student`, indexed |
| age | tinyint unsigned null | 15–70 |
| facebook_url | varchar(255) null | normalized to `https://facebook.com/...` |
| status | enum(`active`,`blocked`) | blocked users cannot log in |
| mobile_verified_at | timestamp null | set at signup after OTP (bypass counts) |
| last_login_at | timestamp null | |
| remember_token, timestamps | | |

**user_preparations**: `user_id`, `category_id` (top-level categories only), PK(user_id, category_id). This is the signup "Preparing for" answer.

**otp_requests**
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| mobile | char(11) | indexed with purpose |
| purpose | enum(`signup`,`password_reset`) | |
| code_hash | varchar null | hash of the 6-digit code (null in bypass mode) |
| attempts | tinyint | max 5 |
| expires_at | timestamp | +5 min |
| verified_at | timestamp null | |
| token_hash | varchar null | hash of the **verification token** returned after a successful verify |
| token_expires_at | timestamp null | +30 min |
| consumed_at | timestamp null | token is single-use |
| ip, timestamps | | |

**categories**
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| parent_id | FK categories null | null = category, set = sub-category. **Max depth 2** (a sub-category cannot have children) |
| name | varchar(100) | Bangla |
| slug | varchar unique | Latin. Auto-generated, editable |
| sort_order | smallint | |
| is_active | bool | |
| timestamps | | |
Delete rule: refuse (422) if the category has courses, sub-categories or free videos. The admin must move or delete those first.

**teachers**
| column | type | notes |
|---|---|---|
| id, name, slug | | |
| designation | varchar(150) null | e.g. "মেন্টর" |
| qualifications | json | list of strings, e.g. `["BUET 97","MBA (IBA)","27th BCS","AD 2008 Bangladesh Bank"]` |
| bio | text null | sanitized HTML |
| photo_path | varchar null | WebP 400² |
| sort_order, is_active, timestamps | | |
Delete rule: refuse if attached to a course (detach first) or offer "deactivate".

**courses**
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| title | varchar(200) | |
| slug | varchar unique | `Str::slug(title)`. **Bangla titles slug to empty**, so fall back to `course-{id}`. Editable |
| category_id | FK categories | must be top-level |
| sub_category_id | FK categories null | must be a child of `category_id` |
| short_description | varchar(300) null | card + meta description |
| description | longtext | sanitized HTML (TipTap) |
| price | int unsigned | `0` ⇒ free course |
| offer_price | int unsigned null | must be `> 0` and `< price`; free courses use base price 0 and no offer |
| offer_expires_at | datetime null | requires offer_price; null = offer has no expiry |
| enrollment_starts_at | datetime | |
| enrollment_ends_at | datetime null | null ⇒ open until `class_ends_at` |
| class_starts_at | datetime | |
| class_ends_at | datetime | `> class_starts_at` |
| facebook_group_url | varchar(500) | **secret**: only exposed to enrolled users + admin/staff |
| thumbnail_path | varchar | 1600w WebP (card uses the `-800` variant) |
| syllabus_path | varchar null | PDF on the public disk |
| status | enum(`draft`,`published`,`archived`) | only `published` is visible publicly |
| is_featured | bool | shown on home |
| sort_order | smallint | |
| timestamps, deleted_at | | soft delete |

**course_features**: `id`, `course_id` (cascade), `text` varchar(200), `icon` varchar(20) default `check` (preset keys in `theme.md` §5.7), `sort_order`.

**course_teacher**: `course_id`, `teacher_id`, `sort_order`, PK(course_id, teacher_id).

**payment_forms** (one default form per course, created together with the course by `CourseService`. It is edited **inside the course create/edit page**, not on a separate screen)
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| course_id | FK unique | cascade |
| form_no | = the auto-increment `id` | no separate column: the id (AUTO_INCREMENT starts at **101**) is the human-facing form number, so numbering can never race. API fields stay named `form_no` |
| header_description | text null | **Form header description**: the per-course instructions the admin writes in the course create/edit form (rich text, sanitized HTML, ≤ 5,000 chars). Shown at the top of that course's payment form. Empty ⇒ falls back to Settings `checkout.default_form_header` (see §6.8) |
| is_active | bool | inactive ⇒ checkout shows "ফর্ম বন্ধ আছে" |
| timestamps | | |

**payment_methods** (global, Admin → Settings)
| column | type | notes |
|---|---|---|
| id, name | | e.g. bKash, Nagad, Rocket |
| account_number | varchar(20) | the receiving number shown to students |
| account_type | enum(`personal`,`agent`,`merchant`) | shown as "Send Money" / "Cash Out" / "Payment" hint |
| instructions | text null | step-by-step (Bangla) |
| logo_path | varchar null | |
| is_active, sort_order, timestamps | | |

**form_responses** (payment submissions)
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| payment_form_id | FK | |
| course_id | FK | denormalized for filtering |
| user_id | FK | |
| name | varchar(100) | prefilled from the profile, editable |
| payment_method_id | FK | |
| sender_number | char(11) | "send money from which number" |
| transaction_id | varchar(50) | trimmed, upper-cased |
| amount | int unsigned | student-declared amount actually sent (> 0); admin/staff verify against payment records before approval |
| expected_amount | int unsigned | snapshot of effective price at submission, for comparison only; never silently replaces amount |
| screenshot_path | varchar | **private disk** |
| status | enum(`pending`,`approved`,`rejected`) | indexed |
| reviewed_by | FK users null | |
| reviewed_at | timestamp null | |
| rejection_reason | varchar(255) null | shown to the student |
| timestamps | | |
Indexes: `(course_id, status)`, `(payment_form_id, status)`, `(user_id)`, `(payment_method_id, transaction_id)`.
Database invariants: nullable generated `active_transaction_id = CASE WHEN status IN ('pending','approved') THEN transaction_id ELSE NULL END`, unique `(payment_method_id, active_transaction_id)`; nullable generated `pending_course_id = CASE WHEN status = 'pending' THEN course_id ELSE NULL END`, unique `(user_id, pending_course_id)`. Handle duplicate-key conflicts as validation errors. Concurrent-submission tests must exercise separate DB connections against MariaDB.

**enrollments**
| column | type | notes |
|---|---|---|
| id | bigint PK | |
| user_id, course_id | FK | **unique(user_id, course_id)** |
| source | enum(`payment`,`free`,`manual`) | |
| form_response_id | FK unique null | set when source = payment |
| paid_amount | int unsigned | verified `form_responses.amount` / 0 / admin-entered |
| note | varchar(500) null | optional manual-enrollment note |
| enrolled_at | datetime | the "Date & Time" in the dashboard & report |
| fb_joined | bool | the **FB Join** checklist |
| fb_joined_at | timestamp null | |
| fb_marked_by | FK users null | |
| granted_by | FK users null | approver / admin |
| timestamps | | |

**payment_review_events**: `id`, `form_response_id` FK, `actor_id` FK users, `action` (`approve`, `reject`, `unapprove`, `correct_amount`), `from_status`, `to_status`, `old_amount`/`new_amount` nullable unsigned integers, `reason` nullable varchar(500), `created_at`. Append-only; written in the same transaction as each review action. A correction requires a reason and is allowed only while pending.

**free_videos** (public free classes)
| column | type | notes |
|---|---|---|
| id, title | | |
| category_id | FK null | filter on the free-classes page |
| youtube_id | varchar(20) | parsed from any YouTube URL form (watch, youtu.be, shorts, embed, live) |
| description | text null | |
| sort_order, is_published, published_at, timestamps | | |

**settings**: `key` varchar PK, `value` json. Cached forever, busted on write. Keys:
`contact.email` (seed `monirbuetbd@gmail.com`), `contact.phone`, `contact.whatsapp`, `contact.address`, `social.facebook_page`, `social.youtube`, `checkout.default_form_header` (HTML, fallback header for courses whose own box is empty), `policy.privacy`, `policy.terms`, `policy.refund` (HTML).

Framework tables: `sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`.

---

## 6. Business rules

### 6.1 Pricing (`CoursePricing`)
- `offer_active = offer_price !== null && (offer_expires_at === null || now <= offer_expires_at)`
- `effective_price = offer_active ? offer_price : price`
- `is_free = price === 0`
- Discount badge `round((price - offer_price) / price * 100)%` only when `offer_active`.

### 6.2 Enrollment window
- `opens_at = enrollment_starts_at`, `closes_at = enrollment_ends_at ?? class_ends_at`
- `state = now < opens_at ? 'not_open' : (now > closes_at ? 'closed' : 'open')`
- Checkout, payment submission and free-enroll all **re-check this server-side**. The UI state is only a convenience.

### 6.3 Viewer state (computed per request in `CourseResource` for a logged-in user)
```json
"viewer": {
  "is_enrolled": false,
  "payment": { "status": "pending", "submitted_at": "...", "transaction_id": "8KD7A9X2", "rejection_reason": null } | null,
  "window": "open",          // not_open | open | closed
  "can_buy": true
}
```
`can_buy = role === 'student' && window === 'open' && !is_free && !is_enrolled && payment?.status !== 'pending' && status === 'published' && payment_form.is_active && has_active_payment_method`.
Expose `can_enroll_free` separately: student, free, published, open, not enrolled. Payment-form toggles do not affect free enrollment. Return a reason for unavailable checkout. CTA precedence: enrolled → pending → unavailable/window → free enrollment → rejected/retry → buy; guests see login to continue when enrollment is available.
The frontend `lib/courseState.js` maps `(auth, course, viewer)` → exactly one CTA state from `theme.md` §5.6.

### 6.4 Facebook group link visibility (security-critical)
- `facebook_group_url` is **only** in API responses when the requester is enrolled in that course **or** is admin/staff. It is never in list endpoints and never in the public course payload. A Pest test must guard this.
- The FB button opens the link in a new tab (`rel="noopener noreferrer"`).

### 6.5 Buy → payment form → approval flow
```mermaid
sequenceDiagram
    actor S as Student
    participant FE as React
    participant API as Laravel
    actor A as Admin/Staff
    S->>FE: কোর্সটি কিনুন
    FE->>API: GET /courses/{slug}/checkout
    API-->>FE: form_no, header_description, expected_amount, active payment methods (+numbers)
    S->>FE: name, method, sender no., trx ID, actual amount sent, screenshot (≤2MB)
    FE->>API: POST /courses/{slug}/payments (multipart)
    API->>API: validate, window open, not enrolled, no pending, trx unused → status=pending
    API-->>FE: 201 → CTA shows "যাচাই চলছে"
    A->>API: tick অনুমোদিত (POST /admin/form-responses/{id}/approve)
    API->>API: TX: response=approved, create enrollment(source=payment, paid_amount=amount)
    API-->>A: 200
    S->>FE: reload course / আমার কোর্স
    FE->>API: GET /courses/{slug}
    API-->>FE: viewer.is_enrolled=true + facebook_group_url
    FE-->>S: buy hidden, "ফেসবুক গ্রুপে যোগ দিন" shown
```
Rules:
1. **One pending response per (user, course).** A new submission is blocked while one is pending.
2. **Transaction ID reuse is blocked** for pending/approved responses by the database constraints in §5.1. Rejected submissions release the ID. Rejected responses are terminal: resubmission creates a new response. Row locks serialize review actions on an existing response; they do not replace uniqueness constraints.
3. **Approve** (admin + staff): pending → approved only, after verifying the actual amount against payment records. An amount differing from expected is allowed after review; no automatic rejection when prices change. A verified correction while pending requires a reason and review event. Lock the student row, then response, then existing enrollment consistently across enrollment actions. Create enrollment with the verified amount. Repeated approval of the same response is a no-op; an enrollment from another payment/free/manual source returns 409 for explicit admin resolution rather than silently retaining it.
4. **Un-approve** (admin only, confirmed): approved → pending, deleting only the enrollment linked to that response. Repeated unapproval of the same pending response is a no-op. Never remove unrelated manual/free enrollments. Re-check active-transaction and pending-submission constraints; conflict returns 409 with no partial changes. Admin must remove the student from the Facebook group manually.
5. **Reject** (admin + staff): pending → rejected only, reason required. Repeated rejection is a no-op; approved responses must first be unapproved by admin. Student sees the reason and can resubmit. Every successful transition appends a review event; `reviewed_by/at` retain the latest reviewer.
6. Approving does not require the course window to be open (the admin can approve late submissions).
7. Optional later: SMS to the student on approve/reject (queued job; no-op while `SMS_DRIVER=bypass`).

### 6.6 Free courses
- `price = 0`: no payment form shown. **ফ্রিতে ভর্তি হোন** → `POST /courses/{slug}/enroll-free` → enrollment(source=`free`, paid_amount=0). Window rules still apply. Login required.
- Free courses also appear in a "ফ্রি কোর্স" section on `/free-classes`.

### 6.7 Manual enrollment (admin)
From Student detail: pick a course + paid amount + note → enrollment(source=`manual`). Covers cash and offline payments. Shows in the report like any other enrollment.

### 6.8 Payment form per course & its header description
- Creating a course **always** creates its payment form in the same transaction (`CourseService`), with the next `form_no`.
- The course create/edit page has a **"পেমেন্ট ফর্ম"** section with:
  - **ফর্ম হেডার বিবরণ** (form header description): a rich-text box (bold, italic, bulleted/numbered list, link) where the admin writes that course's payment instructions, e.g. which number to send to, the exact amount, the reference to write, and the deadline.
  - Form active toggle.
  - Form number (read-only; shown after the first save).
  - A live preview of how the header will look to students.
- At checkout the API returns a **resolved** `header_description`: the course's own text, or `checkout.default_form_header` from Settings if the course's box is empty. The frontend just renders it, so there's no fallback logic in the UI.
- The header is HTML-purified on save (allowed: `p, br, strong, em, ul, ol, li, a[href]`). Links get `rel="noopener noreferrer" target="_blank"`.
- Payment-method-specific steps (e.g. bKash "Send Money" steps) stay on the **payment method** (Settings) and show under the selected method. The form header is for course-specific notes.

---

## 7. Authentication, OTP & roles

### 7.1 Sessions
- Sanctum **SPA cookie** auth. The SPA calls `GET /sanctum/csrf-cookie` once, then `POST /api/v1/auth/login`. Laravel session cookie (HttpOnly, Secure in prod, SameSite=Lax).
- "মনে রাখুন" (remember me) ⇒ remember cookie (30 days). Otherwise session lifetime 1 day.
- `SANCTUM_STATEFUL_DOMAINS` = `localhost:5173` (dev), `$DOMAIN` (prod). Same origin, so no CORS config is needed.
- Login identifier = **mobile number** (normalized) + password. Rate limit: 5 attempts/min per mobile+IP.
- Blocked users get 403 "আপনার অ্যাকাউন্ট সাময়িকভাবে বন্ধ আছে".

### 7.2 Signup (4 steps)
| Step | Client | API |
|---|---|---|
| 1. মোবাইল | enter `01XXXXXXXXX` | `POST /auth/otp/send {mobile, purpose:"signup"}` → 422 if already registered. Cooldown 60s, 5/hour per mobile, 20/hour per IP |
| 2. OTP | 6-box input, resend timer | `POST /auth/otp/verify {mobile, code, purpose}` → `{verification_token}` (30 min, single use) |
| 3. পাসওয়ার্ড | password + confirm (min 8) | client-side only (kept in memory, **never** in storage) |
| 4. ব্যক্তিগত তথ্য | name, age, facebook id/link, preparing-for chips | `POST /auth/register {verification_token, password, password_confirmation, name, age, facebook_url, preparing_for:[category_ids]}` → creates the user, logs in, returns `me` |

The wizard stores `{step, mobile, verification_token}` only. After refresh, an unexpired verified token resumes at the password step, so the password is entered again before personal details. Expired tokens restart OTP verification. Passwords are never persisted.

### 7.3 Forgot password (3 steps)
mobile → `otp/send {purpose:"password_reset"}` (422 if no such account) → `otp/verify` → `POST /auth/password/reset {verification_token, password, password_confirmation}` → logs in, and all of that user's other sessions are invalidated.

### 7.4 SMS / OTP drivers (`config/sms.php`)
```
SMS_DRIVER=bypass        # bypass | log | <provider>
OTP_LENGTH=6
```
| Driver | Send | Verify |
|---|---|---|
| `bypass` (**current**, by decision) | sends nothing | **any 6-digit code is accepted** |
| `log` | writes the real code to `storage/logs/sms.log` | real code required (use for testing the real flow) |
| `<provider>` (e.g. SSL Wireless, BulkSMSBD, Alpha SMS: TBD) | HTTP API; synchronous initially, queue optional later | real code required |

All drivers implement `SmsGateway::send(string $mobile, string $message): void`, so adding the provider is one class + env vars, with no flow changes.
**Safety net:** while `SMS_DRIVER=bypass` in production, the app logs a `critical` warning on boot and the admin dashboard shows a warning banner. In bypass mode anyone who knows a mobile number can reset that account's password, A temporary live demo may use bypass, as explicitly chosen by the user. Keep the warning visible and document the demo mode in deployment instructions. A paid public launch requires a real SMS driver; demo approval is not permanent launch approval.

### 7.5 Roles & permissions

| Capability | admin | staff | student |
|---|:-:|:-:|:-:|
| Browse catalog, free classes | ✓ | ✓ | ✓ |
| Buy / free-enroll / My courses / Profile | — | — | ✓ |
| Navbar shows **ড্যাশবোর্ড** | ✓ | ✓ | — |
| Dashboard enrollments + **FB Join** checklist | ✓ | ✓ | — |
| Dashboard revenue stat | ✓ | — | — |
| Individual payment amounts and student payment history | ✓ | ✓ | own only |
| Form responses: view, screenshot, **approve**, reject | ✓ | ✓ | — |
| Form responses: **un-approve** | ✓ | — | — |
| Enrollment report + CSV | ✓ | — | — |
| Students: list & detail (read) | ✓ | ✓ | — |
| Students: reset password, block, manual enroll | ✓ | — | — |
| Courses, categories, teachers, free videos CRUD | ✓ | — | — |
| Settings, payment methods, staff accounts | ✓ | — | — |

Enforced **server-side** with `role:` middleware and Policies. The frontend hides what the role can't use, but that is only cosmetic. Admin/staff accounts are created by an admin (staff) or a seeder (first admin, from `ADMIN_MOBILE` / `ADMIN_PASSWORD` env). Admins and staff cannot buy courses.

---

## 8. API (all under `/api/v1`, JSON, snake_case)

Conventions: list endpoints paginate (`?page`, `per_page` ≤ 100) with Laravel's `{data, links, meta}`. Validation errors = 422 `{message, errors}` with Bangla messages (`APP_LOCALE=bn`). Dates are ISO-8601 `+06:00`. Money is integer taka.

### Public
| Method | Path | Purpose |
|---|---|---|
| GET | `/site` | contact, social, active payment methods (no numbers), top categories for the footer |
| GET | `/categories` | active tree `[ {id,name,slug,children:[…]} ]` |
| GET | `/courses` | `?category=slug&sub=slug&q=&free=1&featured=1&page=` |
| GET | `/courses/{slug}` | detail (+ `viewer` block if logged in, + `facebook_group_url` if allowed) |
| GET | `/teachers` | active teachers |
| GET | `/free-videos` | `?category=slug&page=` |
| GET | `/pages/{privacy\|terms\|refund}` | policy HTML |

### Auth
| Method | Path |
|---|---|
| POST | `/auth/otp/send` · `/auth/otp/verify` · `/auth/register` · `/auth/login` · `/auth/logout` · `/auth/password/reset` |
| GET | `/auth/me` → `{"user": {id,name,mobile,role,age,facebook_url,preparing_for}}`, or `{"user": null}` with **200** for guests (so the SPA's start-up check never logs a failed request). `/auth/login` returns the same `{"user": …}` |

### Student (auth, role=student)
| Method | Path | Purpose |
|---|---|---|
| GET | `/me/courses` | enrollments with course + FB link |
| GET | `/me/payments` | own form responses + status/reason |
| PUT | `/me/profile` · `/me/password` | |
| GET | `/courses/{slug}/checkout` | form_no, **header_description** (resolved, §6.8), expected_amount, payment methods **with receiving numbers** + their steps |
| POST | `/courses/{slug}/payments` | multipart: name, payment_method_id, sender_number, transaction_id, amount (actually sent), screenshot |
| POST | `/courses/{slug}/enroll-free` | |

### Admin (auth, role=admin|staff; 🔒 = admin only)
| Method | Path | Purpose |
|---|---|---|
| GET | `/admin/dashboard` | stats (+ revenue 🔒), `sms_bypass_active` flag |
| GET | `/admin/enrollments` | `?course_id&fb_joined&q&page`: Date&Time, Course, Student, Mobile, FB link, fb_joined |
| PATCH | `/admin/enrollments/{id}/fb-joined` | `{fb_joined: bool}` |
| GET | `/admin/reports/enrollments` 🔒 | `?course_id&from&to` → rows + `total_amount`, `count`; `&format=csv` streams CSV |
| GET | `/admin/form-responses` | `?form_no&course_id&status&q&page` |
| PATCH | `/admin/form-responses/{id}/amount` | admin/staff; pending only, verified amount + required correction reason |
| GET | `/admin/form-responses/{id}/review-events` | admin/staff; review history |
| GET | `/admin/form-responses/{id}/screenshot` | streams the private file (auth-checked) |
| POST | `/admin/form-responses/{id}/approve` · `/reject` | admin/staff; transition rules in §6.5 |
| POST | `/admin/form-responses/{id}/unapprove` 🔒 | admin only |
| GET | `/admin/payment-forms` | `[{id, form_no, course_title}]` for the filter dropdown (forms are edited through the course endpoints) |
| GET | `/admin/students` · `/admin/students/{id}` | `?q&preparing_for&course_id&page` |
| POST | `/admin/students/{id}/reset-password` 🔒 · `/block` 🔒 · `/enrollments` 🔒 (manual) | |
| CRUD | `/admin/courses` 🔒 | multipart. Includes `features[]`, `teacher_ids[]`, thumbnail, syllabus, **`form_header_description`**, `form_is_active`. Responses include `payment_form {form_no, header_description, is_active}`. `POST …/{id}?_method=PUT` for file updates |
| CRUD | `/admin/categories` 🔒 · `/admin/teachers` 🔒 · `/admin/free-videos` 🔒 · `/admin/payment-methods` 🔒 · `/admin/staff` 🔒 | |
| GET/PUT | `/admin/settings` 🔒 | |

### Non-API routes
- `GET /og/courses/{slug}` returns minimal HTML with Open Graph tags (title, description, banner) + a meta refresh to the SPA URL. Caddy routes `/courses/*` here **only for crawler user-agents** (`facebookexternalhit`, `Facebot`, `Twitterbot`, `WhatsApp`, `TelegramBot`, `LinkedInBot`, `Slackbot`, `Discordbot`), so links shared on Facebook show the course banner and title.
- `GET /up`: health check.

---

## 9. Files & storage

| Kind | Disk | Path | Served |
|---|---|---|---|
| Course banner | public | `courses/{id}/{uuid}-1600.webp`, `{uuid}-800.webp` | `/storage/...` via Caddy |
| Syllabus PDF | public | `syllabi/{uuid}.pdf` | `/storage/...` |
| Teacher photo | public | `teachers/{id}/{uuid}.webp` | `/storage/...` |
| Payment method logo | public | `payment-methods/{id}/{uuid}.webp` | `/storage/...` |
| **Payment screenshot** | **private** (`local`) | `payments/{Y}/{m}/{uuid}.{ext}` | only via the admin endpoint |

File names are UUIDs, never user-supplied. MIME is validated by content (`mimes:` + `image` rule). Old files are deleted on replace/delete.

---

## 10. Security checklist
- FB group link is gated (§6.4). Screenshots are private (§9).
- Every write goes through a FormRequest. Authorization goes through middleware + Policies, never only the UI.
- Rate limits: login, OTP send/verify, payment submit (5/hour/user), register.
- HTML from the admin (course description, **form header description**, teacher bio, policies, default form header) is sanitized with HTMLPurifier on save.
- Caddy headers: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (camera/mic/geo off). CSP later (allow `youtube-nocookie.com` frames, Google Fonts).
- `APP_DEBUG=false` in prod. `.env` is never committed. DB not exposed outside the Docker network.
- Mass-assignment guarded (`$fillable`). `role` and `status` are never fillable from student endpoints.
- Backups: nightly DB dump + storage tarball (see `scripts/backup.sh`), 14-day retention. Copy off-server (documented in README).

---

## 11. Environment variables

**Root `.env` (compose)**: `COMPOSE_PROJECT_NAME=govjob`, `DOMAIN`, `UID`, `GID`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`.

**`backend/.env` (Laravel)**: `APP_NAME=GovJob`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `APP_TIMEZONE=Asia/Dhaka`, `APP_LOCALE=bn`, `APP_FALLBACK_LOCALE=en`, `DB_*` (host `db`), `SESSION_DRIVER=database`, `SESSION_DOMAIN`, `SESSION_SECURE_COOKIE`, `SANCTUM_STATEFUL_DOMAINS`, `QUEUE_CONNECTION=database`, `CACHE_STORE=database`, `SMS_DRIVER=bypass`, `SMS_*` (provider creds later), `ADMIN_MOBILE`, `ADMIN_PASSWORD`, `ADMIN_NAME`.

**`frontend/.env`**: `VITE_API_BASE=/api/v1`, `VITE_SITE_NAME=GovJob`.

---

## 12. Out of scope (for now) / future extensions
- Online payment gateway (SSLCommerz / bKash PGW). The flow is built around `form_responses` + `EnrollmentService`, so a gateway can create approved responses automatically later.
- On-site lessons/videos for enrolled students (decided: FB group only).
- English UI toggle: all strings are already isolated in `lang/bn.js`, so adding `lang/en.js` + a switch is straightforward.
- Coupons, certificates, quizzes, Facebook Pixel / GA4 analytics.
