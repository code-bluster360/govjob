# GovJob — Theme & Design System

> Source of truth for every visual decision. If a color, font, radius or component style is not defined here, add it here first, then use it in code.
> The theme is **dark only**. There is no light mode.
> This describes the target design; implement only the core-release components/pages selected in `implementation.md` first. Deferred visual details are not launch blockers.

---

## 1. Brand

| Item | Value |
|---|---|
| Name (wordmark) | **GovJob**: "Gov" in `--color-fg`, "Job" in `--color-accent-500` (gold), matching the course banners |
| Tagline | *Ultimus to Job seeker* (exactly as on the banners) |
| Audience line (Bangla UI) | বিসিএস, বাংলাদেশ ব্যাংক, বিপিএসসি, সরকারি ব্যাংক, এনটিআরসিএ, প্রাথমিক শিক্ষক ও প্রাথমিক প্রধান শিক্ষক নিয়োগ প্রস্তুতি — চাকরি ও এনটিআরসিএ প্রার্থীদের জন্য। |
| Contact email | monirbuetbd@gmail.com (editable in Admin → Settings) |
| Personality | Serious, trustworthy, ambitious. Dark green and navy surfaces, sharp gold highlights, and a confident upward arrow from the logo |

### 1.1 Asset files (originals in project root, copied into `frontend/public/brand/` in Phase 0)

| File | What it is | Use it for |
|---|---|---|
| `logo.png` (1254², white on transparent, 500 KB) | Primary logo mark (original) | Source for derived web copies. Cutout verified 2026-10-01: the mark is opaque (mean alpha 253) and the only background residue is an invisible alpha ≤ 2/255 haze |
| `logo-256.png` (256², derived, 31 KB) | Web copy of the mark, haze removed | Navbar, footer, auth pages, admin sidebar. White mark, so dark backgrounds only. Regenerate from `logo.png` if the logo changes |
| `Govjob_logo.jpg` (932², white mark on dark green) | Square brand tile | Open Graph/social share image, `apple-touch-icon` (180²), PWA icons (192², 512²) |
| `favicon.ico` (16–256 px) | Favicon | `<link rel="icon">` |
| `course1.jpeg`, `course2.jpeg` (1600×901) | Reference course banners (green and blue variants) | Define the **16:9 course banner format** and demo seed data |

**Banner rule:** every course image is **16:9**. Upload at 1600×900 and the backend generates `1600w` and `800w` WebP. The same image is the card thumbnail and the detail-page banner.

---

## 2. Color tokens

Sampled from the brand assets (banner greens `#012b08 → #125b1c`, banner blues `#000e33 → #0c549c`, banner gold) and tuned for WCAG contrast on the dark surfaces. **Never hardcode hex values in components. Use the tokens.**

### 2.1 Surfaces & text

| Token | Hex | Use |
|---|---|---|
| `--color-bg` | `#070D12` | Page background (blue-tinted near-black) |
| `--color-surface` | `#0D1620` | Cards, navbar (at 85% opacity + blur), inputs |
| `--color-surface-2` | `#13202C` | Raised cards, table header, hover rows |
| `--color-surface-3` | `#1A2A38` | Active / selected rows, popovers |
| `--color-line` | `#223344` | Decorative dividers, card borders |
| `--color-line-strong` | `#52687D` | **Input / checkbox borders** (3.15:1 on surface, meets the WCAG 1.4.11 non-text minimum) |
| `--color-fg` | `#E8EEF4` | Primary text (16.7:1 on bg) |
| `--color-fg-2` | `#A9B8C6` | Secondary text, descriptions (9.6:1) |
| `--color-fg-muted` | `#8193A6` | Captions, placeholders, meta (6.2:1 on bg, 5.2:1 on surface-2) |
| `--color-ink` | `#03140A` | Dark text on bright fills (green / gold buttons) |

### 2.2 Brand colors

**Primary: Green** (growth, success, "go")

| Token | Hex | Use |
|---|---|---|
| `--color-primary-300` | `#6EE7A0` | Hover text on dark |
| `--color-primary-400` | `#34D27A` | Links on dark, success text (9.9:1) |
| `--color-primary-500` | `#16B364` | **Primary button fill** (with `ink` text, 6.9:1), icons, active nav |
| `--color-primary-600` | `#0D8446` | Fill under **white** text (4.77:1), gradient start |
| `--color-primary-700` | `#0A6B39` | Pressed state |
| `--color-primary-900` | `#05301A` | Tinted backgrounds (badges, highlight boxes) |
| `--color-primary-950` | `#031A0E` | Hero glow base |

**Secondary: Blue** (trust, government, information)

| Token | Hex | Use |
|---|---|---|
| `--color-secondary-300` | `#8CC4FF` | Hover text |
| `--color-secondary-400` | `#4DA3FF` | Info text, focus ring, secondary links (7.4:1) |
| `--color-secondary-500` | `#2B7FE6` | Icons, chart series, progress |
| `--color-secondary-600` | `#1A5FC8` | Fill under **white** text (5.97:1), gradient end, **Facebook-group button** |
| `--color-secondary-700` | `#134A9E` | Pressed state |
| `--color-secondary-900` | `#071F45` | Tinted backgrounds |
| `--color-secondary-950` | `#04122A` | Hero glow base |

**Accent: Gold** (from the "Job" wordmark and banner highlights). Use sparingly: never as a large surface.

| Token | Hex | Use |
|---|---|---|
| `--color-accent-400` | `#FFD24D` | Hover |
| `--color-accent-500` | `#FFC21A` | "Job" in wordmark, discount badge fill (with `ink` text, 11.4:1), price highlight, star icons |

**Status**

| Token | Hex | Use |
|---|---|---|
| `--color-success` | = `primary-400` | Approved, enrolled |
| `--color-warning` | `#F5A524` | Pending payment, enrollment opening soon |
| `--color-danger` | `#F26464` | Errors, rejected (text on dark, 6.3:1) |
| `--color-danger-600` | `#C92A2A` | Destructive button fill (white text 5.46:1) |
| `--color-info` | = `secondary-400` | Info notices |

### 2.3 Gradients & effects

| Name | Value | Use |
|---|---|---|
| `brand-gradient` | `linear-gradient(135deg, #0D8446 0%, #1A5FC8 100%)` | Hero CTA, "কোর্সটি কিনুন" button (white text passes on both stops) |
| `brand-gradient-text` | `linear-gradient(90deg, #34D27A, #4DA3FF)` + `background-clip:text` | One highlighted word in hero headline only |
| `hero-glow` | Two radial glows: green `rgba(22,179,100,.18)` top-left, blue `rgba(43,127,230,.18)` top-right, on `--color-bg` | Hero and auth page backgrounds |
| `grid-pattern` | 1px lines `rgba(255,255,255,.03)` every 48px, masked with radial fade | Hero background texture |
| `glass` | `background: rgb(13 22 32 / .85); backdrop-filter: blur(12px)` | Sticky navbar, mobile bottom CTA bar |
| `card-hover` | `translateY(-2px)` + border to `primary-500/40` + `shadow-glow-green` | Course cards |
| `shadow-card` | `0 1px 0 rgba(255,255,255,.04) inset, 0 8px 24px rgba(0,0,0,.35)` | Cards |
| `shadow-glow-green` | `0 0 0 1px rgba(22,179,100,.25), 0 8px 32px rgba(22,179,100,.15)` | Card hover, primary focus |

---

## 3. Typography (Bangla-first)

The UI language is **Bangla**. Latin appears only in the brand name, numbers inside identifiers, and some course titles.

| Role | Font (Google Fonts) | Weights |
|---|---|---|
| Body / UI (`--font-sans`) | **Hind Siliguri** → fallback `Noto Sans Bengali`, system-ui | 400, 500, 600, 700 |
| Headings / display (`--font-display`) | **Anek Bangla** (covers Bangla and Latin) → fallback Hind Siliguri | 600, 700, 800 |

### 3.1 Scale

| Style | Size / line-height (desktop) | Mobile | Font / weight |
|---|---|---|---|
| Display (hero) | 48 / 60 | 32 / 44 | display 800 |
| H1 (page title) | 36 / 48 | 28 / 40 | display 700 |
| H2 (section) | 28 / 40 | 22 / 34 | display 700 |
| H3 (card title) | 20 / 30 | 18 / 28 | display 600 |
| Body | 16 / 28 | 16 / 28 | sans 400 |
| Body-strong | 16 / 28 | — | sans 600 |
| Small | 14 / 22 | — | sans 400/500 |
| Caption | 12 / 18 | — | sans 500 |

**Bangla rules**
- Line-height is **never below 1.6**. Bangla has tall matras and conjuncts that clip with tight leading.
- Don't use `uppercase` or `letter-spacing` on Bangla text. They have no effect or break the shaping.
- Don't use font-weight below 400. Thin Bangla is unreadable on dark backgrounds.
- Truncate titles with `line-clamp-2`, not fixed heights.

### 3.2 Numbers, money, dates

| Context | Format | Example |
|---|---|---|
| Public UI prices | Bangla digits, `৳` prefix, `Intl.NumberFormat('bn-BD')` | ৳৪,৫০০ |
| Public UI dates | `Intl.DateTimeFormat('bn-BD', {dateStyle:'long'})`, time `h:mm a` | ১৫ নভেম্বর, ২০২৬ · রাত ৮:০০ |
| Counts | Bangla digits | ১৫টি লাইভ ক্লাস |
| **Identifiers** (mobile, transaction ID, form no.) | **Always Latin digits**, monospace-ish (`tabular-nums`) | 01712345678 · TRX 8KD7A9X2 · ফর্ম #101 |
| **Admin panel** numbers & money | **Latin digits** (faster scanning, matches bKash/Nagad statements, CSV-safe) with Bangla labels | ৳ 4,500 |

All formatting goes through `frontend/src/lib/format.js`. No inline `toLocaleString` calls.

---

## 4. Layout, spacing, radius

| Token | Value |
|---|---|
| Container | `max-w-7xl` (1280px), side padding 16px mobile / 24px tablet / 32px desktop |
| Spacing base | 4px scale (Tailwind default). Section vertical padding: 64px mobile, 96px desktop |
| Radius | inputs & buttons `12px` (`rounded-xl`) · cards `16px` (`rounded-2xl`) · badges/chips `999px` · modals `20px` |
| Grid | Course cards: 1 col (<640) → 2 (≥640) → 3 (≥1024) → 4 (≥1280 on listing page only) |
| Breakpoints | Tailwind defaults: `sm 640` `md 768` `lg 1024` `xl 1280` |
| Touch targets | ≥ 44×44px for every interactive element |

---

## 5. Components

### 5.1 Navbar (public)
```
┌──────────────────────────────────────────────────────────────────────────┐
│ [G] GovJob                সকল কোর্স   ফ্রি ক্লাস   আমার কোর্স   [লগইন / সাইন আপ] │
└──────────────────────────────────────────────────────────────────────────┘
```
- Sticky, `glass` background, 1px bottom border `--color-line`, height 68px (60px mobile).
- **Left:** `logo-256.png` (36px) + wordmark "Gov**Job**".
- **Right:** menu → সকল কোর্স (`/courses`), ফ্রি ক্লাস (`/free-classes`), আমার কোর্স (`/my-courses`, which asks for login if needed). The last item is the auth slot:

| Viewer | Auth slot |
|---|---|
| Guest | Gradient button **লগইন / সাইন আপ** → `/login` |
| Student | Avatar initial + name → dropdown: আমার কোর্স, প্রোফাইল, লগআউট |
| Admin / Staff | Primary button **ড্যাশবোর্ড** → `/admin` (plus a small লগআউট in a dropdown chevron) |

- Active link: `primary-400` text + 2px bottom bar `primary-500`.
- Mobile (<768): hamburger → slide-down sheet with the same items stacked, auth slot full-width at the bottom.

### 5.2 Footer
```
┌───────────────────────────────────────────────────────────────────────────────┐
│ [G] GovJob                 দ্রুত লিংক        ক্যাটাগরি            যোগাযোগ          │
│ Ultimus to Job seeker      সকল কোর্স         বিসিএস              ✉ monirbuetbd@…  │
│ <audience line>            ফ্রি ক্লাস         বাংলাদেশ ব্যাংক       ☎ (settings)     │
│ [f] [▶]                    আমার কোর্স        এনটিআরসিএ …         পেমেন্ট মাধ্যম:     │
│                            লগইন                                 [bKash][Nagad][Rocket]│
├───────────────────────────────────────────────────────────────────────────────┤
│ © ২০২৬ GovJob — সর্বস্বত্ব সংরক্ষিত        গোপনীয়তা নীতি · শর্তাবলি · রিফান্ড নীতি    │
└───────────────────────────────────────────────────────────────────────────────┘
```
- Background `--color-surface` with a thin `brand-gradient` 2px line on top.
- Categories column is loaded from the API (top-level, active, max 6).
- Contact, social links and payment methods come from **Settings** (no hardcoding).
- Columns stack on mobile, brand column first.

### 5.3 Buttons

| Variant | Style | Use |
|---|---|---|
| `primary` | bg `primary-500`, text `ink`, hover `primary-400`, pressed `primary-600` | Default positive action (save, submit) |
| `gradient` | `brand-gradient`, white text, hover `brightness-110` | Hero CTA, **কোর্সটি কিনুন**, লগইন / সাইন আপ |
| `secondary` | bg `surface-2`, 1px `line-strong`, text `fg`, hover `surface-3` | Cancel, secondary actions |
| `ghost` | transparent, text `fg-2`, hover `white/5` + `fg` | Toolbars, table actions |
| `facebook` | bg `secondary-600`, white text, Facebook glyph (inline SVG) | **ফেসবুক গ্রুপে যোগ দিন** (only for enrolled students) |
| `danger` | bg `danger-600`, white text | Delete, reject |

Sizes: `sm` 44px · `md` 44px (default) · `lg` 52px (hero, purchase card). Font sans 600. Radius 12px.
Loading state: spinner replaces the leading icon and the button is disabled. Disabled state: 50% opacity, `cursor-not-allowed`.
Focus ring (all interactive elements): `outline 2px solid secondary-400; outline-offset 2px`.

### 5.4 Form controls
- Input/select/textarea: bg `surface`, 1px `line-strong`, radius 12px, height 44px, text `fg`, placeholder `fg-muted`.
- Focus: border `secondary-400` + ring `secondary-400/30`.
- Error: border `danger`, helper text `danger` 14px with an icon. Errors appear **below** the field, in Bangla.
- Labels sit above the field, sans 500 14px `fg-2`. Mark required fields with `*` in `danger`.
- Mobile number input: prefix chip `+88`, `inputmode="numeric"`, `autocomplete="tel-national"`, max 11 digits.
- OTP input: 6 separate boxes 48×56, auto-advance, paste-to-fill, `autocomplete="one-time-code"`.
- File dropzone (screenshot/thumbnail/PDF): dashed `line-strong` border, preview after select, shows the limit text ("সর্বোচ্চ ২ MB"). It rejects over-limit files client-side **before** upload.
- Checkbox (admin "অনুমোদিত", "FB জয়েন"): 20px, checked = `primary-500` fill with an `ink` check. FB-join toggles may update optimistically and roll back on failure. Payment approval waits for server confirmation, disables repeat clicks while pending, and refreshes enrollment state after success.

### 5.5 Course card
```
┌──────────────────────────────┐
│  [ 16:9 banner image       ] │  ← rounded-t-2xl, lazy, WebP 800w
│  [বিসিএস]          [২০% ছাড়]  │  ← category chip (secondary tint) / discount (gold)
├──────────────────────────────┤
│ 51st BCS Preliminary Math    │  ← H3, line-clamp-2
│ Course                       │
│ (●) Engr. Monir Al Islam     │  ← teacher avatars (max 3) + first name
│ 🗓 ক্লাস শুরু: ১৫ নভেম্বর      │  ← fg-muted small
│ ৳৩,৬০০  ~~৳৪,৫০০~~            │  ← offer price primary-400 bold / old price fg-muted strike
│ [ বিস্তারিত দেখুন → ]           │  ← secondary button, full width
└──────────────────────────────┘
```
- If the student is enrolled, the price row is replaced by the badge **✓ ভর্তি আছেন** (success).
- Free course: price shows **ফ্রি** badge (gold tint).
- Whole card is a link. Hover = `card-hover`.

### 5.6 Course detail page
```
Desktop (≥1024)                                         Mobile
┌────────────────────────────────┬───────────────────┐   ┌───────────────────┐
│ Breadcrumb: হোম › কোর্স › বিসিএস │                   │   │ [banner 16:9]     │
│ [ 16:9 BANNER  ]               │  PURCHASE CARD    │   │ Title, chips      │
│ Title (H1) + category chips    │  (sticky top-24)  │   │ Purchase card     │
│ Key dates row (3 pills)        │  ৳৩,৬০০ ~~৪,৫০০~~  │   │ Highlights        │
│ ── কোর্স হাইলাইটস ──             │  অফার শেষ: ২ দিন… │   │ Description       │
│ [icon] ১৫টি লাইভ ক্লাস  [icon]…  │  ভর্তি: ১–৩০ নভে   │   │ Teachers          │
│ ── কোর্স বিবরণ ──               │  ক্লাস: ১৫ নভে → │   │ Syllabus          │
│ rich text description          │  [কোর্সটি কিনুন]    │   ├───────────────────┤
│ ── সিলেবাস ── [PDF ডাউনলোড]       │  or               │   │ ৳৩,৬০০ [কিনুন]    │ ← sticky glass bar
│ ── শিক্ষকবৃন্দ ──                │  [ফেসবুক গ্রুপে…]  │   └───────────────────┘
│ [photo] Name, qualifications   │                   │
└────────────────────────────────┴───────────────────┘
```
Purchase-card CTA states (one at a time; logic lives in `lib/courseState.js`):

| State | UI |
|---|---|
| Guest | gradient **কোর্সটি কিনুন** → `/login?next=/courses/:slug/checkout` |
| Enrollment not open yet | disabled secondary: **ভর্তি শুরু হবে {date}** + warning note |
| Enrollment closed | disabled secondary: **ভর্তি বন্ধ** |
| Free course, not enrolled | primary **ফ্রিতে ভর্তি হোন** (instant) |
| Payment pending | warning panel: **⏳ আপনার পেমেন্ট যাচাই করা হচ্ছে**, plus submitted date and trx ID |
| Payment rejected | danger panel with reason + gradient **আবার পেমেন্ট করুন** |
| Enrolled | success badge **✓ আপনি এই কোর্সে ভর্তি আছেন** + facebook button **ফেসবুক গ্রুপে যোগ দিন** (opens in a new tab). Buy button hidden |
| Can buy | gradient **কোর্সটি কিনুন** → `/courses/:slug/checkout` |

Offer countdown: if `offer_expires_at` is within 7 days, show "অফার শেষ হতে বাকি: ২ দিন ৫ ঘণ্টা" in `accent-500`.

### 5.7 Highlight (feature) list
- 2-col grid (1-col mobile). Each item has a round 40px icon disc (`primary-900` bg, `primary-400` icon) + text.
- Icon: chosen by the admin from a preset (`live`, `exam`, `sheet`, `solve`, `video`, `pdf`, `support`, `check`), default `check`. These mirror the banner icons (Live Tutorial, Exam, Practice Sheet, Solve Sheet, Solve Class).

### 5.8 Auth pages (login / signup / forgot)
- Centered card 440px max on the `hero-glow` background, logo above the card.
- **Signup stepper** (4 steps) at the top: `১ মোবাইল → ২ OTP → ৩ পাসওয়ার্ড → ৪ ব্যক্তিগত তথ্য`. Done = `primary-500` disc with check, current = `secondary-400` ring, upcoming = `line-strong`.
- "Preparing for" (প্রস্তুতি নিচ্ছেন) = multi-select **chips** (toggle). Selected = `primary-900` bg + `primary-400` border/text.
- Show/hide password toggle (eye icon) on all password fields.

### 5.9 Admin panel
```
┌──────────┬───────────────────────────────────────────────────────────┐
│ [G] GovJob│  Page title                               [action button] │
│           │───────────────────────────────────────────────────────────│
│ ড্যাশবোর্ড  │  [stat] [stat] [stat] [stat]                              │
│ ফর্ম রেসপন্স│  ┌ filters: [course ▾] [status ▾] [from] [to] [🔍 search]┐ │
│ ভর্তি রিপোর্ট│  │ table …                                              │ │
│ শিক্ষার্থী   │  └──────────────────────────────────────────────────────┘ │
│ কোর্স      │                                       ‹ 1 2 3 › pagination │
│ ক্যাটাগরি   │                                                           │
│ শিক্ষক     │                                                           │
│ ফ্রি ক্লাস  │                                                           │
│ সেটিংস     │                                                           │
│ স্টাফ      │                                                           │
│ ───────── │                                                           │
│ সাইটে যান ↗│                                                           │
└──────────┴───────────────────────────────────────────────────────────┘
```
- Sidebar 248px, `surface`; active item = `surface-3` bg + 3px left bar `primary-500`. Collapses to a drawer below 1024px.
- Items the current role can't access are **hidden**, not disabled (see the permission matrix in `architecture.md`).
- Stat card: label `fg-2` 14px, value display 700 28px, small trend/link.
- Tables: header `surface-2` sticky, rows 52px, zebra off, hover `surface-2`, Latin digits, `tabular-nums`. Horizontal scroll wrapper on mobile.
- The screenshot thumbnail (48px) in form responses opens a **lightbox** with zoom.
- **OTP bypass warning banner** (warning tint) shows at the top of the dashboard while `SMS_DRIVER=bypass`.

### 5.10 Badges

| Label | Style |
|---|---|
| অপেক্ষমাণ (pending) | `warning` text on `warning/15` bg |
| অনুমোদিত (approved) / ভর্তি আছেন | `primary-400` on `primary-900` |
| বাতিল (rejected) | `danger` on `danger/15` |
| ড্রাফট | `fg-muted` on `surface-3` |
| প্রকাশিত | `secondary-400` on `secondary-900` |
| ফ্রি / ছাড় | `ink` on `accent-500` |

### 5.11 Feedback
- Toasts (sonner): bottom-center mobile, top-right desktop, `surface-3` bg, left 3px status bar.
- Skeletons: `surface-2` blocks with a shimmer (`white/5` sweep). Every list and detail page has one. No spinners for page loads.
- Empty states: lucide icon 40px `fg-muted` + one line of Bangla + an optional action. Example: "এখনো কোনো কোর্সে ভর্তি হননি" → [কোর্স দেখুন].
- Modals: `surface` bg, 20px radius, backdrop `black/70` + blur 4px, focus-trapped, Esc closes.

### 5.12 Checkout page (course payment form)
```
┌──────────────────────────────────────────────────────────────┐
│ পেমেন্ট ফর্ম                                  [ফর্ম নং #101]    │  ← header card (surface, rounded-2xl)
│ [thumb] 51st BCS Preliminary Math Course     প্রদেয়: ৳৩,৬০০   │
│ ┌──────────────────────────────────────────────────────────┐ │
│ │ ℹ  ফর্ম হেডার বিবরণ (admin's per-course instructions)       │ │  ← header description panel
│ │    ১. নিচের যেকোনো নম্বরে ৳৩,৬০০ Send Money করুন            │ │
│ │    ২. রেফারেন্সে আপনার মোবাইল নম্বর লিখুন                  │ │
│ │    ৩. ৩০ নভেম্বরের মধ্যে ফর্মটি জমা দিন                      │ │
│ └──────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────────────────────────┤
│ পেমেন্ট মাধ্যম বেছে নিন *                                       │
│ ( ) [bKash] 01XXXXXXXXX ⧉   ( ) [Nagad] 01X… ⧉   ( ) [Rocket] …│  ← radio cards
│     └ selected method's own steps (from Settings)             │
│ নাম *                         [________________]              │
│ যে নম্বর থেকে টাকা পাঠিয়েছেন * [+88|___________]                │
│ ট্রানজেকশন আইডি *              [________________]              │
│ পাঠানো টাকার পরিমাণ *           [________________]              │
│ স্ক্রিনশট *                    [ dropzone · সর্বোচ্চ ২ MB ]      │
│ [                 জমা দিন  (gradient, lg, full width)       ]  │
└──────────────────────────────────────────────────────────────┘
```
- Amount field: label **পাঠানো টাকার পরিমাণ**, initially empty; expected price displayed separately. Student enters what they actually sent. Explain that admin/staff verify it and that a price difference does not automatically reject the payment.
- Single column, `max-w-2xl` centered. On mobile the header card stays on top and the form follows.
- **Header description panel**: bg `secondary-900`, 1px border `secondary-700`, 3px left bar `secondary-400`, `info` icon in `secondary-400`, radius 12px, padding 16px. Content is rendered with the **prose** styles below. It always shows: the course's own text, or the default header from Settings when the course box is empty.
- Payment-method radio cards: `surface-2`. Selected = 1px `primary-500` border + `shadow-glow-green`. Each shows the logo, name, receiving number (Latin, `tabular-nums`), a type hint ("Send Money"), and a ghost copy button (toast: "নম্বর কপি হয়েছে").
- **Prose styles** (shared by the course description, form header and policy pages, as a `.prose-govjob` class): paragraphs `fg` 16/28; `strong` `fg` 600; lists with 1.25em indent and 4px item gap; `a` in `primary-400` underlined; no headings bigger than H3.

### 5.13 Admin course create/edit form
```
┌ কোর্স তৈরি করুন ──────────────────────────────── [ড্রাফট সংরক্ষণ] [প্রকাশ করুন] ┐
│ ① মৌলিক তথ্য      নাম · ক্যাটাগরি · সাব-ক্যাটাগরি · সংক্ষিপ্ত বিবরণ · বিবরণ (rich)  │
│ ② মূল্য           মূল্য · অফার মূল্য · অফারের মেয়াদ                               │
│ ③ সময়সূচি         ভর্তি শুরু · ভর্তি শেষ (ঐচ্ছিক) · ক্লাস শুরু · ক্লাস শেষ           │
│ ④ শিক্ষক           multi-select with photos                                    │
│ ⑤ মিডিয়া           ব্যানার 16:9 (crop preview) · সিলেবাস PDF                      │
│ ⑥ কোর্স হাইলাইটস   repeatable rows [icon ▾][text______][↑↓][✕]  + নতুন যোগ করুন │
│ ⑦ ফেসবুক গ্রুপ      গ্রুপ লিংক                                                  │
│ ⑧ পেমেন্ট ফর্ম      [ফর্ম নং #101] (edit) / "সংরক্ষণের পর তৈরি হবে" (create)     │
│                   ফর্ম হেডার বিবরণ  ┌ B  I  • 1.  🔗 ───────────────┐ [প্রিভিউ] │
│                                    │ rich-text box (min 160px)    │          │
│                                    └──────────────────────────────┘          │
│                   helper: "এই নির্দেশনা কোর্সের পেমেন্ট ফর্মের উপরে দেখানো হবে।   │
│                            খালি রাখলে সেটিংসের ডিফল্ট নির্দেশনা দেখানো হবে।"     │
│                   [■] ফর্ম চালু আছে                                            │
│ ⑨ প্রকাশ          স্ট্যাটাস · ফিচার্ড · স্লাগ                                     │
└─────────────────────────────────────────────────────────────────────────────┘
```
- Sections are stacked `surface` cards (`max-w-4xl`) with numbered headings. On desktop, a section jump-list sticks on the right. The action buttons sit in a sticky top bar on desktop and a sticky bottom bar on mobile.
- **ফর্ম হেডার বিবরণ** uses the same `RichTextEditor` as the description, with a reduced toolbar (bold, italic, bulleted list, numbered list, link) and a character counter (max 5,000).
- **প্রিভিউ** toggles a read-only render of the header description panel (§5.12) exactly as students will see it. When the box is empty, it previews the Settings default with a "ডিফল্ট" badge.
- Validation errors scroll to and highlight the first invalid section.

---

## 6. Iconography & imagery
- Icons: **lucide-react**, 20px default, stroke 1.75. Brand glyphs (Facebook, YouTube, bKash, Nagad, Rocket) are inline SVG/PNG in `src/assets/brands/` because lucide's brand icons are deprecated.
- Teacher photos: square, displayed round, WebP 400². Placeholder = initials on `secondary-900`.
- Free class (YouTube) thumbnails: `i.ytimg.com/vi/{id}/hqdefault.jpg`, 16:9, with a play-button overlay. Use a click-to-load **facade**, so no iframe loads until play is clicked.

## 7. Motion
- Durations: 150ms (hover/press), 200ms (dropdown/toast), 300ms (modal/drawer). Easing `cubic-bezier(.2,.8,.2,1)`.
- No parallax and no auto-playing carousels.
- Respect `prefers-reduced-motion`: disable transforms and shimmer.

## 8. Accessibility checklist
- All text meets **WCAG AA** (ratios listed in §2 were computed). Input borders ≥ 3:1.
- Visible focus ring everywhere. Never remove `outline` without a replacement.
- `lang="bn"` on `<html>`. Latin brand/title fragments get `lang="en"` spans where practical.
- Status is never conveyed by color alone: badges carry text, checkboxes carry labels.
- Forms: label `for` ids, `aria-invalid`, `aria-describedby` for errors. The stepper exposes `aria-current="step"`.
- Images: meaningful `alt` (course title / teacher name). Decorative = `alt=""`.

---

## 9. Tailwind v4 tokens (`frontend/src/styles/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-sans: "Hind Siliguri", "Noto Sans Bengali", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Anek Bangla", "Hind Siliguri", ui-sans-serif, sans-serif;

  --color-bg: #070D12;
  --color-surface: #0D1620;
  --color-surface-2: #13202C;
  --color-surface-3: #1A2A38;
  --color-line: #223344;
  --color-line-strong: #52687D;
  --color-fg: #E8EEF4;
  --color-fg-2: #A9B8C6;
  --color-fg-muted: #8193A6;
  --color-ink: #03140A;

  --color-primary-300: #6EE7A0;
  --color-primary-400: #34D27A;
  --color-primary-500: #16B364;
  --color-primary-600: #0D8446;
  --color-primary-700: #0A6B39;
  --color-primary-900: #05301A;
  --color-primary-950: #031A0E;

  --color-secondary-300: #8CC4FF;
  --color-secondary-400: #4DA3FF;
  --color-secondary-500: #2B7FE6;
  --color-secondary-600: #1A5FC8;
  --color-secondary-700: #134A9E;
  --color-secondary-900: #071F45;
  --color-secondary-950: #04122A;

  --color-accent-400: #FFD24D;
  --color-accent-500: #FFC21A;

  --color-success: #34D27A;
  --color-warning: #F5A524;
  --color-danger: #F26464;
  --color-danger-600: #C92A2A;
  --color-info: #4DA3FF;

  --radius-xl: 12px;
  --radius-2xl: 16px;
  --shadow-card: 0 1px 0 rgb(255 255 255 / .04) inset, 0 8px 24px rgb(0 0 0 / .35);
  --shadow-glow-green: 0 0 0 1px rgb(22 179 100 / .25), 0 8px 32px rgb(22 179 100 / .15);
}

@layer base {
  html { color-scheme: dark; }
  body { @apply bg-bg text-fg font-sans antialiased; line-height: 1.75; }
  h1, h2, h3, h4 { @apply font-display; line-height: 1.6; }
  :focus-visible { outline: 2px solid var(--color-secondary-400); outline-offset: 2px; }
}

@utility bg-brand-gradient { background-image: linear-gradient(135deg, #0D8446 0%, #1A5FC8 100%); }
@utility glass { background-color: rgb(13 22 32 / .85); backdrop-filter: blur(12px); }
```

Google Fonts link (in `index.html`):
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Anek+Bangla:wght@600;700;800&family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
```

---

## 10. UI copy glossary (Bangla)

All strings live in `frontend/src/lang/bn.js`. Use these exact terms for consistency:

| Concept | Bangla | Concept | Bangla |
|---|---|---|---|
| All courses | সকল কোর্স | Free classes | ফ্রি ক্লাস |
| My courses | আমার কোর্স | Login / Sign up | লগইন / সাইন আপ |
| Dashboard | ড্যাশবোর্ড | Logout | লগআউট |
| Buy course | কোর্সটি কিনুন | Enroll free | ফ্রিতে ভর্তি হোন |
| Join Facebook group | ফেসবুক গ্রুপে যোগ দিন | View details | বিস্তারিত দেখুন |
| Course highlights | কোর্স হাইলাইটস | Course description | কোর্স বিবরণ |
| Teachers | শিক্ষকবৃন্দ | Syllabus | সিলেবাস |
| Price / Offer price | মূল্য / অফার মূল্য | Discount | ছাড় |
| Enrollment starts | ভর্তি শুরু | Class starts / ends | ক্লাস শুরু / ক্লাস শেষ |
| Mobile number | মোবাইল নম্বর | Password | পাসওয়ার্ড |
| OTP | ওটিপি কোড | Forgot password | পাসওয়ার্ড ভুলে গেছেন? |
| Name / Age | নাম / বয়স | Facebook ID/link | ফেসবুক আইডি / লিংক |
| Preparing for | প্রস্তুতি নিচ্ছেন | Profile | প্রোফাইল |
| Payment method | পেমেন্ট মাধ্যম | Sender number | যে নম্বর থেকে টাকা পাঠিয়েছেন |
| Transaction ID | ট্রানজেকশন আইডি | Screenshot | স্ক্রিনশট |
| Amount sent | পাঠানো টাকার পরিমাণ | Expected price | বর্তমান কোর্স মূল্য |
| Submit | জমা দিন | Save | সংরক্ষণ করুন |
| Pending / Approved / Rejected | অপেক্ষমাণ / অনুমোদিত / বাতিল | Enrolled | ভর্তি আছেন |
| Form responses | ফর্ম রেসপন্স | Form no. | ফর্ম নং |
| Payment form | পেমেন্ট ফর্ম | Form header description | ফর্ম হেডার বিবরণ |
| Preview | প্রিভিউ | Default | ডিফল্ট |
| Enrollment report | ভর্তি রিপোর্ট | Students | শিক্ষার্থী |
| Categories / Sub-categories | ক্যাটাগরি / সাব-ক্যাটাগরি | Settings | সেটিংস |
| Date & time | তারিখ ও সময় | Paid amount | পরিশোধিত টাকা |
| FB joined | FB জয়েন | Start / End date | শুরুর তারিখ / শেষের তারিখ |
