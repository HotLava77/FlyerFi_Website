# FlyerFi Platform — Complete UI/UX Requirements Specification

**Version:** 2.0 (Codebase-Verified)
**Last Verified Against Code:** April 2026
**Status:** AUTHORITATIVE — Generated directly from the live codebase. Every route, element, form field, color, and `data-testid` listed below has been confirmed to exist in the source.

---

## Table of Contents

1. [Platform Overview](#1-platform-overview)
2. [Design System & Color Palette](#2-design-system--color-palette)
3. [Element Type Key](#3-element-type-key)
4. [Site Map — Complete Route Inventory](#4-site-map--complete-route-inventory)
5. [Public Marketing Site](#5-public-marketing-site)
6. [Authentication](#6-authentication)
7. [Resident PWA](#7-resident-pwa)
8. [Client Dashboard](#8-client-dashboard)
9. [Contractor PWA](#9-contractor-pwa)
10. [Admin Portal](#10-admin-portal)
11. [Scan Admin (FlyerFi Scan Platform)](#11-scan-admin-flyerfi-scan-platform)
12. [Sitemap / Demo Navigator](#12-sitemap--demo-navigator)

---

## 1. Platform Overview

FlyerFi is a multi-portal flyer marketing platform that combines GPS-verified physical distribution with QR-code engagement tracking and a gamified scavenger-hunt layer for residents.

| Portal | Primary User | Access Method | Routes Under |
|---|---|---|---|
| Public Marketing | Anyone | Web (responsive) | `/`, `/how-it-works`, `/become-a-contractor`, `/hunt`, `/lp/:slug` |
| Auth | All registered users | Web | `/login`, `/register`, `/auth/login`, `/auth/register` |
| Client Dashboard | Business owners | Web (desktop/tablet) | `/dashboard/*` |
| Contractor PWA | Delivery personnel | Mobile PWA (iOS / Android installable) | `/app/*` |
| Admin Portal | Platform operators | Web (desktop) | `/admin/*` |
| Resident PWA | General public / hunt players | Mobile PWA | `/resident`, `/resident/3d` |

**Total active routes:** 41 (See Section 4 for the full inventory.)

---

## 2. Design System & Color Palette

The entire platform uses a **single unified dark futuristic palette** — there are no per-portal color themes. The aesthetic is "tech / sci-fi / neon glow" applied consistently across Public, Client, Contractor, Admin, and Resident.

### 2.1 Core Tokens (defined in `client/src/index.css`)

| Token | HSL | Hex | Usage |
|---|---|---|---|
| `--background` | `225 43% 7%` | `#0a0e1a` | App background — Dark Navy |
| `--foreground` | `210 40% 98%` | `#F8FAFC` | Primary text |
| `--card` | `225 43% 10%` | `#0f1326` | Card surface |
| `--popover` | `225 43% 7%` | `#0a0e1a` | Popovers / dropdowns |
| `--primary` | `217 91% 60%` | `#3B82F6` | **Bright Blue** — primary actions, links, focus |
| `--secondary` | `190 100% 50%` | `#00D4FF` | **Cyan Glow** — secondary accents, ring focus |
| `--accent` | `271 81% 56%` | `#9333EA` | **Purple** — tertiary accent |
| `--destructive` | `0 62.8% 30.6%` | `#7F1D1D` | Reject / delete actions |
| `--muted` | `217.2 32.6% 17.5%` | `#1E293B` | Muted surfaces, disabled |
| `--muted-foreground` | `215 25% 84%` | `#CBD5E1` | Secondary text |
| `--border` | `217.2 32.6% 17.5%` | `#1E293B` | Standard borders |
| `--ring` | `190 100% 50%` | `#00D4FF` | Focus ring (cyan glow) |
| `--sidebar` | `225 43% 5%` | `#070A14` | Sidebar background (admin) |

### 2.2 Chart Color Sequence

Used across all Recharts visualizations (analytics dashboards):

| Slot | Hex | Notes |
|---|---|---|
| `--chart-1` | `#3B82F6` | Blue (primary) |
| `--chart-2` | `#00D4FF` | Cyan |
| `--chart-3` | `#9333EA` | Purple |
| `--chart-4` | `#EAB308` | Gold/Amber |
| `--chart-5` | `#F97316` | Orange |

### 2.3 Brand Accent Colors (used on landing/marketing pages)

These appear as inline styles on the public-facing pages (`landing.tsx`, `scavenger-hunt.tsx`, headings, gradients):

| Hex | Name | Where used |
|---|---|---|
| `#eeabf9` | Glow Pink | Landing hero "GPS-Verified" word, scavenger hunt accent, contractor wallet balance |
| `#708bfc` | Brand Indigo | Landing "Scan-Tracked", comparison checkmarks, scavenger hunt links |
| `#01b0f8` | Sky Cyan | Feature icon — "Draw your delivery zone" |
| `#4972e6` | Indigo Blue | Feature icon — "GPS-verified every delivery" |
| `#25a7da` | Steel Cyan | Feature icon — "QR scan analytics included" |
| `#fefefd` | Off-White | Heading text on dark gradient sections |

### 2.4 Status Colors (used across all dashboards)

| State | Hex | Tailwind class | Used for |
|---|---|---|---|
| Draft | `#9CA3AF` | `text-gray-400` | Campaign drafts |
| Pending Assignment | `#F59E0B` | `text-amber-500` | Awaiting admin action |
| Assigned | `#3B82F6` | `text-blue-500` | Contractor accepted |
| In Progress | `#10B981` | `text-emerald-500` | Active delivery |
| Proof Submitted | `#06B6D4` | `text-cyan-500` | Awaiting verification |
| Completed | `#8B5CF6` | `text-violet-500` | Done |
| Paused | `#6B7280` | `text-slate-500` | On hold |
| Rejected / Cancelled | `#EF4444` | `text-red-500` | Failed / killed |
| Approved / Success | `#10B981` | `text-emerald-500` | Verified, paid |

### 2.5 Game Tier Colors (Contractor + Client gamification)

| Tier | Glow Hex | Usage |
|---|---|---|
| Bronze | `#CD7F32` | Tier 1 contractors, lowest-tier badges |
| Silver | `#C0C0C0` | Tier 2 |
| Gold | `#FFD700` | Tier 3 — `rgba(255,215,0,0.19)` shadow glow |
| Platinum | `#E5E4E2` | Tier 4 |
| Diamond / Legendary | `#B9F2FF` | Top tier |

### 2.6 Scavenger-Hunt Category Color Codes (Resident PWA)

The Resident PWA color-codes business markers on the map by category. Used in both 2D and 3D versions:

| Category | Tint | Glow (rgba) | Emoji |
|---|---|---|---|
| Food | `#fb923c` (orange) | `rgba(249,115,22,0.35)` | 🍔 |
| Auto | `#60a5fa` (blue) | `rgba(59,130,246,0.35)` | 🚗 |
| Grocery | `#4ade80` (green) | `rgba(34,197,94,0.35)` | 🛒 |
| Service | `#c084fc` (purple) | `rgba(168,85,247,0.35)` | ✂️ |
| Style | `#34d399` (emerald) | `rgba(16,185,129,0.35)` | 👕 |
| Social | `#f472b6` (pink) | `rgba(236,72,153,0.35)` | 🎉 |
| Rare drop | `#f43f5e` (rose) | — | special pulse |
| Owned (already scanned) | `#1e3a8a` / `#3b82f6` | — | dimmed |

### 2.7 Typography

| Role | Family | Weight | Notes |
|---|---|---|---|
| Body / sans | `Inter` (fallback `Space Mono`, monospace) | 400/500 | `--font-sans` |
| Display / headings | `Inter` | 700/800 | `--font-display`; uppercase tracking-wide preferred for h2-h3 |
| Mono / data | `Space Mono` | 400 | `--font-mono` — used for amounts, codes, IDs |

Heading default class: `font-display tracking-wide font-bold`.
Subheading micro-label convention: `uppercase tracking-widest text-xs text-muted-foreground`.

### 2.8 Effects & Reusable Utility Classes

| Class | Definition | Where |
|---|---|---|
| `.glass-card` | `background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(20px); border: 1px solid rgba(59, 130, 246, 0.2);` | Every card surface across the app |
| `.glass-card:hover` | Border `rgba(59, 130, 246, 0.5)` + triple blue box-shadow glow | Card hover state |
| Body grid pattern | Two-axis 1px lines at `rgba(255,255,255,0.03)` over a `50px × 50px` grid | Global background |
| Body dark overlay | Fixed `rgba(10, 14, 26, 0.85)` over the grid | Mood dim |
| `.text-gradient-cyan-blue` | Linear gradient `#00D4FF → #3B82F6` clip-text | Hero headings on `/how-it-works` |
| `.glow-triple-blue` | Triple-stack `box-shadow` in primary blue | Active contractor nav icons, primary CTAs |
| `.afu` / `.d1`–`.d7` | `fadeInUp` animation with staggered delays | Compete page card entrances |

### 2.9 Radii & Spacing

- Default radius: `--radius: 0.5rem` (computed); override base: `0.25rem` in theme.
- Card padding: `p-6` (24px).
- Section padding: `py-16` to `py-24`.
- Container max-width on PWAs: `430px` (mobile-bound, centered).

---

## 3. Element Type Key

| Type Label | Meaning |
|---|---|
| Button (Primary) | Main call-to-action, filled background, primary blue or gradient |
| Button (Secondary) | Outlined / ghost variant for supporting actions |
| Button (Destructive) | Red — irreversible actions (reject, delete) |
| Button (Toggle) | On/Off switch that persists state |
| Link | Text hyperlink |
| Form Field | Text input, dropdown, checkbox, radio, date picker, file picker |
| Display Card | Read-only data panel — usually `glass-card` |
| Stat Tile / KPI Card | Large numeric value + icon + label |
| Table | Sortable / filterable data grid |
| Map Component | Leaflet (2D) or Google Maps 3D Photorealistic (3D) |
| Modal / Dialog | Overlay requiring action before close |
| Toast / Alert | Temporary on-screen notification |
| Badge / Pill | Small status / count indicator |
| Progress Bar | % completion indicator |
| Upload Zone | Drag-and-drop or tap-to-upload area |
| Video Player | Embedded HTML5 video |
| Tab | Switches sub-views within a page |
| Accordion | Expand/collapse panel |
| Live Feed | Real-time updating stream |

Every interactive element in the codebase has a `data-testid` attribute following these conventions:
- Interactive: `{action}-{target}` → `button-submit`, `input-email`
- Display: `{type}-{content}` → `text-balance`, `stat-active-campaigns`
- Dynamic: append id → `card-job-${id}`, `row-withdrawal-${id}`

---

## 4. Site Map — Complete Route Inventory

### 4.1 Public Marketing (5 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/` | Landing Page | No | Marketing homepage |
| `/how-it-works` | How It Works | No | 6-phase process explainer + FAQ |
| `/become-a-contractor` | Contractor Recruitment | No | Application form |
| `/hunt` | Scavenger Hunt Promo | No | Public marketing page for the resident hunt |
| `/lp/:slug` | Campaign Landing Page | No | Dynamic per-campaign QR target page |

### 4.2 Authentication (2 routes, 4 paths total)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/login`, `/auth/login` | Login | No | Shared login (Client + Admin) |
| `/register`, `/auth/register` | Client Registration | No | Business owner sign-up |

### 4.3 Resident PWA (2 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/resident` | Hunt Map (2D) | Optional | 2D Leaflet map + ArcGIS satellite |
| `/resident/3d` | Hunt Map (3D) | Optional | Immersive Google 3D Photorealistic map |

### 4.4 Client Dashboard (5 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/dashboard` | Client Overview | Client | KPIs + campaign list |
| `/dashboard/create` | Create Campaign Wizard | Client | 3-step new campaign |
| `/dashboard/campaigns/:id/analytics` | Campaign Analytics | Client | Per-campaign deep analytics |
| `/dashboard/templates` | Templates Library | Client | Pre-built campaign templates |
| `/dashboard/compete` | Compete (Gamification) | Client | Leaderboard + achievements |

### 4.5 Contractor PWA (8 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/app` | Contractor Home | Contractor | Daily summary + availability toggle |
| `/app/jobs` | Available Jobs | Contractor | Browse open jobs (3 tabs) |
| `/app/jobs/:id` | Job Detail | Contractor | View / accept a specific job |
| `/app/jobs/:id/active` | Active Job | Contractor | Live GPS tracking + flyer counter |
| `/app/wallet` | Wallet & Earnings | Contractor | Balance, withdrawals, transactions |
| `/app/profile` | Profile | Contractor | Stats, badges, streak, transport |
| `/app/leaderboard` | Leaderboard | Contractor | Top contractors ranked |
| `/app/onboarding` | Onboarding | Contractor (Pending) | 5-step doc upload wizard |

### 4.6 Admin Portal (8 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/admin` | Admin Overview | Admin | Platform KPIs |
| `/admin/campaigns` | Campaign Queue | Admin | All campaigns, filterable |
| `/admin/campaigns/search` | Advanced Search | Admin | Global campaign search + filters |
| `/admin/contractors` | Contractor Queue | Admin | All contractors + approval queue |
| `/admin/proof-review` | Proof Review | Admin | Verify GPS + photo proofs |
| `/admin/withdrawals` | Withdrawals | Admin | Approve / reject contractor payouts |
| `/admin/analytics` | Platform Analytics | Admin | Revenue + status breakdown |
| `/admin/gamification` | Game Health Dashboard | Admin | Leaderboards, achievements, fraud |

### 4.7 Scan Admin (5 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/admin/scan` | Scan Platform Dashboard | Admin | Real-time scan activity + KPIs |
| `/admin/scan/businesses` | Locations & QR Codes | Admin | Manage businesses + generate QR nonces |
| `/admin/scan/residents` | Residents | Admin | Resident leaderboard + analytics |
| `/admin/scan/rewards` | Rewards | Admin | Issued + redeemed reward codes |
| `/admin/scan/events` | Surprise Events | Admin | Schedule LiveOps events |

### 4.8 Utility (2 routes)

| Route | Page | Auth | Description |
|---|---|---|---|
| `/sitemap`, `/demo` | Demo Navigator | No | This in-app sitemap |

### 4.9 Dynamic Route Templates

| Pattern | Page | Notes |
|---|---|---|
| `/lp/:slug` | Campaign Landing | One per campaign; `:slug` examples: `summer-roll`, `demo-pizza` |
| `/app/jobs/:id` | Job Detail | `:id` is contractor job id |
| `/app/jobs/:id/active` | Active Job | Same `:id` |
| `/dashboard/campaigns/:id/analytics` | Campaign Analytics | `:id` is campaign id |

---

## 5. Public Marketing Site

### 5.1 Landing Page (`/`)

**Purpose:** First impression for all visitor types. Converts business owners → clients (`/register` / `/dashboard`) and prospective deliverers → contractors (`/become-a-contractor`).

#### Section Structure (top → bottom)

1. Top Navbar (logo + nav links)
2. Hero Section (headline, two CTAs, location badge, scroll cue)
3. Promo Video Section (`reloop-video.mp4`)
4. Precision Marketing Features (4 icons)
5. How It Works (3-step overview)
6. Comparison Table (FlyerFi vs traditional)
7. Coverage Area (Tampa Bay cities)
8. Local Businesses CTA gradient block
9. Contractor CTA gradient block
10. Footer

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Navbar | Navigation | Site-wide header | — |
| Logo "FLYERFI" | Link | Returns to `/` | — |
| "Now serving Tampa Bay" badge | Badge | Pulse animation; static text | — |
| Hero headline | Heading | "Smarter Flyer Marketing." with gradient color words "GPS-Verified" (`#eeabf9`) and "Scan-Tracked" (`#708bfc`) | — |
| **Advertise My Business** | Button (Primary) | Routes to `/dashboard` (which redirects unauthenticated users to login) | `button-start-campaign-hero` |
| See How It Works | Link | Smooth scrolls to `#how-it-works` | `button-how-it-works` |
| Become a Contractor | Link | Routes to `/become-a-contractor` | — |
| Feature icon — MapPin | Icon | Color `#01b0f8`, label "Draw your delivery zone" | — |
| Feature icon — ShieldCheck | Icon | Color `#4972e6`, label "GPS-verified every delivery" | — |
| Feature icon — BarChart3 | Icon | Color `#25a7da`, label "QR scan analytics included" | — |
| Scroll Indicator | Icon | Animated bounce | — |
| Promo Video | Video | Autoplays `reloop-video.mp4` when in viewport | — |
| Comparison Table | Table | Static comparison: FlyerFi vs traditional flyer drops | `comparison-table` |
| Comparison checkmarks | Icon | `Check` icon, color `#708bfc` | — |
| Coverage map placeholder | Display Card | Shows Tampa Bay city list + MapPin icon `#708bfc` | — |
| Start Your First Campaign | Button (Primary) | Routes to `/register` | `button-start-campaign` |
| Earn Delivering Flyers | Button (Primary) | Routes to `/become-a-contractor` | `button-earn-delivering` |
| Footer — links | Link set | Links to `/how-it-works`, `/login`, social URLs | — |

#### Notable Styling

- Hero heading text shadow: `0 0 15px rgba(255,255,255,0.2)` on `#fefefd` base.
- Highlight word "GPS-Verified": `color: #eeabf9; text-shadow: 0 0 20px rgba(206,166,247,0.4)`.
- CTA blocks use linear gradient: `linear-gradient(135deg, #1a1f3a 0%, #0f1328 100%)` and `linear-gradient(135deg, #0f1328 0%, #0a0e1f 100%)`.
- Custom `<HeroButton>` component wraps CTAs with corner accents + pulse animation.

---

### 5.2 How It Works (`/how-it-works`)

**Purpose:** Educational page explaining the 6-phase campaign lifecycle and answering common questions.

#### Section Structure
1. Hero (gradient title)
2. 6-Phase Flow (grid of 6 cards)
3. FAQ Accordion (9 items)
4. CTA Section (2 buttons)

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Page Title "How FlyerFi Works" | Heading | Cyan-blue gradient text | `text-page-title` |
| Phase Cards (6) | Display Card | Strategy → Creative → Printing → Distribution → Tracking → Analytics | `card-phase-0` … `card-phase-5` |
| FAQ Section Title | Heading | "Frequently Asked Questions" | `text-faq-title` |
| FAQ Items (9) | Accordion | Collapsible Q&A | `faq-item-0` … `faq-item-8` |
| Launch Campaign | Button (Primary) | Routes to `/dashboard` | `button-cta-launch` |
| Become a Deliverer | Button (Primary) | Routes to `/become-a-contractor` | `button-cta-deliver` |

#### Notable Styling
- Title uses `.text-gradient-cyan-blue` (clip-text linear gradient `#00D4FF → #3B82F6`).
- Cards use `.glass-card`.
- Background ambient: blurred orbs at `[100px]` blur in primary + secondary colors.

---

### 5.3 Become a Contractor (`/become-a-contractor`)

**Purpose:** Recruit delivery personnel. Combines marketing content (earnings, requirements) with a full application form.

#### Section Structure
1. Hero (headline + apply CTA)
2. 4-Step Process Card Grid (Apply → Onboard → Approved → Get Paid)
3. Earnings Card + Requirements Card (side-by-side)
4. Application Form
5. Success State (after submit)

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Hero Title | Heading | "Deliver Flyers. Earn Cash. Stay Flexible." | `text-hero-title` |
| Apply Now (hero) | Button (Primary) | Smooth-scrolls to application form | `button-hero-apply` |
| Process Step Cards (4) | Display Card | Icons + step descriptions | `card-step-1` … `card-step-4` |
| Potential Earnings Card | Display Card | Shows "$40–$120 / shift" and "2–4h" | `card-earnings` |
| Requirements Card | Display Card | List: 18+, smartphone, transport, optional insurance | `card-requirements` |
| Apply Application | Button (Primary) | Submits via `registerContractor` mutation; shows success view | `button-submit-application` |
| Return Home (success view) | Button (Secondary) | Routes to `/` | `button-return-home` |

#### Application Form Fields

| Field Label | Input Type | Validation | Stored / Sent To | Required |
|---|---|---|---|---|
| First Name | Text input | Min 2 chars | `users.firstName` | Yes |
| Last Name | Text input | Min 2 chars | `users.lastName` | Yes |
| Email | Email input | Valid email | `users.email` | Yes |
| Phone | Tel input | 10 digits | `users.phone` | Yes |
| City | Select | One of: Tampa, St. Petersburg, Riverview, Brandon, Wesley Chapel, Clearwater, Other | `users.city` | Yes |
| State | Read-only Text | Default "FL" | `users.state` | Yes |
| ZIP Code | Text input | 5 digits | `users.zip` | Yes |
| Transportation | Multi-select Checkbox | One or more: Walking, Bicycle, Scooter, Motorcycle, Car, Van | `users.transport[]` | Yes (≥1) |
| Referral Source | Select | Options (label / value): Google Search (`google`), Social Media (`social`), Word of Mouth / Friend (`friend`), Saw a Flyer (`flyer`), Other (`other`) | `users.referralSource` | Yes |
| I agree to platform requirements | Checkbox | Must be checked | gate only | Yes |
| I will operate as an Independent Contractor | Checkbox | Must be checked | gate only | Yes |

| data-testids: `input-firstName`, `input-lastName`, `input-email`, `input-phone`, `select-city`, `input-state`, `input-zip`, `checkbox-transport-walking` … `checkbox-transport-other`, `select-referral`, `checkbox-terms`, `checkbox-ic` |

#### Data Flow
- POST → `registerContractor` mutation → creates row in `users` with `role = 'contractor'` and `status = 'pending_review'`.
- Success state replaces form with confirmation; user receives onboarding email.

---

### 5.4 The Great Business Hunt (`/hunt`)

**Purpose:** Public-facing marketing/promo page for the Resident scavenger-hunt feature. Lets residents pre-register to play, view leaderboards, and see prizes.

#### Section Structure
1. Hero with full-bleed background
2. Push-Notification Opt-In Banner
3. Tabbed Section: Join | Joined
4. Leaderboard
5. Prize Gallery

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Hero Section | Section | Full-bleed image + overlay | — |
| Start Hunting | Button (Primary) | Smooth-scrolls to join form | `hero-start-hunting` |
| View Leaderboard | Button (Secondary) | Smooth-scrolls to leaderboard | `hero-view-leaderboard` |
| Push Notification Banner | Toast/Banner | Prompts to enable notifications | `banner-push-hunt` |
| Enable Push | Button (Primary) | Triggers browser push subscription | `button-push-enable-hunt` |
| Join tab | Tab | Switches to registration view | `tab-join` |
| Joined tab | Tab | Switches to "your progress" view | `tab-joined` |
| Hunt Name | Form Field | Text input | `input-hunt-name` |
| Hunt Email | Form Field | Email input (stored in localStorage as `hunt_email`) | `input-hunt-email` |
| Start Hunting! 🎯 | Button (Primary) | Triggers `joinMutation` → POST signup | — |
| Leaderboard Table | Table | Cols: Name, Points, Tier | `hunt-leaderboard` |
| Prize Cards | Display Card | Image, Name, Value, Points required | — |

#### Notable Styling
- Page-scoped `<style>` block (`HUNT_CSS`) with custom keyframes including `button-glow` (cycling box-shadow on CTAs).
- Background: `#0a0e1a`. Pink accent `#eeabf9`, Blue accent `#708bfc`.

---

### 5.5 Campaign Landing Page (`/lp/:slug`)

**Purpose:** Mobile-optimized destination triggered by scanning a campaign QR code. Captures leads (name + phone + email) for the business and serves as the entry point to the resident scavenger hunt.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Business Video | Video | Plays campaign-specific video (HTML5 player) | `video-business` |
| Headline | Heading | Dynamic from campaign config | `text-headline` |
| Body Text | Section | Dynamic from campaign config | `text-body` |
| First Name | Form Field | Text input, min 2 chars | `input-firstName` |
| Phone Number | Form Field | Tel input (US format) | `input-phone` |
| Email Address | Form Field | Email input | `input-email` |
| SMS Opt-In | Form Field | Checkbox | `checkbox-sms-opt-in` |
| CTA Button | Button (Primary) | Submits lead via `submitLead` mutation → `POST /api/lp/:slug/submit` | `button-cta-submit` |
| Start Hunting | Button (Secondary) | Routes to `/resident/3d` | `button-join-hunt` |

#### Form Fields

| Field | Type | Validation | Stored / Sent To | Required |
|---|---|---|---|---|
| First Name | Text | Min 2 chars | `leads.firstName` | Yes |
| Phone | Tel | Format (10 digits) | `leads.phone` | Yes |
| Email | Email | Valid format | `leads.email` | Yes |
| SMS Opt-In | Checkbox | — | `leads.smsOptIn` | No |

#### Data Flow
- On page load: `POST /api/lp/:slug/scan` (auto-fires to log the QR scan).
- On submit: `POST /api/lp/:slug/submit` writes to `leads` table.

#### Notable Styling
- Selection color: `selection:bg-primary/30`.
- "Join the Hunt" sub-section uses gradient `linear-gradient(135deg, rgba(88,28,135,0.25) 0%, rgba(30,58,138,0.25) 100%)` (purple → indigo at 25% opacity).

---

## 6. Authentication

### 6.1 Login (`/login`, `/auth/login`)

**Purpose:** Single shared login for Client and Admin accounts. (Contractors log in inside the PWA at `/app`; the same backend auth applies but the entry pattern differs.) Detects role from credentials and redirects accordingly.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Branding Block | Display Card | Animated MapPin icon in glow box | — |
| GPS Animation | Decorative | Animated breadcrumb dots showing "movement" | — |
| Email | Form Field | Required text input | `input-email` |
| Password | Form Field | Required password input (with show/hide affordance) | `input-password` |
| Forgot Password? | Link | Routes to `/forgot-password` (page is currently a placeholder route — **not built**) | `link-forgot-password` |
| Sign In | Button (Primary) | Triggers `login` mutation | `button-submit` |
| Create Client Account | Button (Secondary) | Routes to `/register` | `link-register` |
| Become a Contractor | Link | Routes to `/become-a-contractor` | `link-become-contractor` |

#### Form Fields

| Field | Type | Validation | Sent To | Required |
|---|---|---|---|---|
| Email | Email | Valid format | `POST /api/auth/login.email` | Yes |
| Password | Password | Min 1 char | `POST /api/auth/login.password` | Yes |

#### Post-Login Redirect Rules

| User role | Destination |
|---|---|
| `admin` | `/admin` |
| `contractor` | `/app` |
| `client` | `/dashboard` |

#### Business Rules
- Failed login shows inline error: "Invalid email or password".
- Admin accounts are seeded server-side; they cannot self-register via `/register`.

---

### 6.2 Register (`/register`, `/auth/register`)

**Purpose:** New client (business owner) account creation. Contractors register through `/become-a-contractor`; this page is for clients only.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| First Name | Form Field | Required text input | `input-first-name` |
| Last Name | Form Field | Required text input | `input-last-name` |
| Business Name | Form Field | Required text input | `input-business-name` |
| Email | Form Field | Required email input | `input-email` |
| Password | Form Field | Required, min 6 chars | `input-password` |
| Confirm Password | Form Field | Must match Password | `input-confirm-password` |
| Create Account | Button (Primary) | Triggers `registerClient` mutation; on success → `/dashboard` | `button-create-account` |
| Sign In | Link | Routes to `/login` | `link-login` |

#### Form Fields

| Field | Type | Validation | Stored In | Required |
|---|---|---|---|---|
| First Name | Text | Min 1 char | `users.firstName` | Yes |
| Last Name | Text | Min 1 char | `users.lastName` | Yes |
| Business Name | Text | Min 2 chars | `users.businessName` | Yes |
| Email | Email | Unique + valid | `users.email` | Yes |
| Password | Password | Min 6 chars | `users.passwordHash` (server-hashed) | Yes |
| Confirm Password | Password | Must equal Password | not stored | Yes |

> **Note:** The current client registration form does NOT collect Phone or City. These are collected on the contractor application form only. If the spec requires Client Phone/City, this is an enhancement to be implemented.

---

## 7. Resident PWA

The Resident PWA is the gamified scavenger-hunt experience for the public. Two parallel implementations exist — a **2D map** (`/resident`) for low-power devices and a **3D photorealistic map** (`/resident/3d`) for the premium experience.

### 7.1 Hunt Map — 2D (`/resident`)

**Purpose:** 2D map-based "Hunt Mode" where residents see nearby business "drops", navigate to them, scan QR codes, earn coins, and unlock rewards.

#### Element Inventory

**Loading Screen**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Logo (📍) + "FLYERFI" | Display | Branding | — |
| Subtitle "Hunt Mode" | Display | Branding | — |
| Loading Status | Toast | e.g. "Requesting location…" | `ff-ld-msg` |
| Loading Bar | Progress Bar | Reflects `loadPct` state | `ff-ld-fill` |

**Top HUD**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Drop Indicator | Badge | "50🪙 DROP" or "HUNT MODE" | `ff-hud-drop` |
| Coin Balance | Stat Tile | User's total coins (e.g. "1200🪙") | `ff-hud-bal` |
| Set Progress | Stat Tile | Category set completion (e.g. "1/3") | `ff-hud-set` |
| Event Bar | Live Feed | Horizontal pills for active events: Bonus Multiplier ⚡, Lucky Scan 🎲, Streak Bonus 🔥 | `ff-event-bar` |
| 3D Toggle | Link | Routes to `/resident/3d` | `ff-3d-btn` |

**Banner**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Set Complete Banner | Toast | Appears when category set is finished — "SET COMPLETE!" + bonus | `ff-set-banner` |

**Bottom Panel**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Category Rail | Tab Set | 6 categories: Food 🍔, Auto 🚗, Grocery 🛒, Service ✂️, Style 👕, Social 🎉 | `ff-cats` |
| Coins Earned Display | Stat | `chosen.coins` of selected business | — |
| Category + Distance | Display | `chosen.category` and `chosen.distanceM` | — |
| Reward Description | Display | `chosen.rewardText` | — |
| Set Progress Mini-bar | Progress Bar | Small bars for category set | — |
| Action Button | Button (Primary) | "Simulate" (QA mode) or "Go There" (opens scanner) | `button-go-there` |

**QR Scanner Modal**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Camera Preview | Video | Live camera stream | — |
| Scanning Box | Display | Target overlay frame | `ff-scan-box` |
| Cancel | Button | Closes scanner modal | — |
| Modal Container | Modal | Full-screen overlay | `ff-scanner-modal` |

**Result Overlay**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Result Card | Modal | Shows success 🎉 / failure ❌ / out-of-range 📍 / cooldown ⏳ | `ff-result-card` |
| Reward Code | Display | Unique alphanumeric code | `ff-reward-code` |
| Awesome / Got It | Button (Primary) | Closes overlay | — |
| Result Container | Modal | Full-screen overlay | `ff-result-overlay` |

#### Map Features
- **Base Layers:** ArcGIS World Imagery (satellite) + CartoDB Dark Matter labels overlay.
- **User Marker:** Blue dot (#3B82F6) with white border + pulse shadow.
- **Property Tiles (Markers) — Tier system:**
  - Primary (active selection) — pulse animation `ptPulse`
  - Secondary (nearby)
  - Tertiary (distant, dimmed)
- **Color Coding by category:** see Section 2.6 above.

#### Game Mechanics
- **Coins** earned per successful scan; multiplier varies by event.
- **Sets** = 3 businesses per category; completing a set triggers the banner + bonus coins.
- **Events** (LiveOps) modify rewards: Bonus Multiplier (×N), Lucky Scan (jackpot probability), Streak Bonus (consecutive-day bonus).
- **Proximity check** via Haversine; scanning requires being within `proxRadiusM` of the business GPS coordinate.

#### Navigation
- 3D toggle → `/resident/3d`.
- Google Maps directions (external URL) when "Go There" is tapped on a far business.

---

### 7.2 Hunt Map — 3D (`/resident/3d`)

**Purpose:** Immersive, neon-heavy 3D version of the hunt map using Google Maps 3D Photorealistic tiles. Includes haptic feedback on supported devices.

#### Element Inventory

**Map Container**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| 3D Map | Map Component | Google `gmp-map-3d` element | — |

**Top HUD** (compact, neon-bordered)

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Drop Pill | Badge | "50 DROP" or "HUNT MODE" | `ff-hud-drop-val` |
| Event Pills | Badge set | Smaller, glowing | `ff-ev-pill` |
| 2D Link | Link | Routes back to `/resident` | `ff-2d-link` |

**Arrival Banner**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Arrival Banner | Toast | Floating green pill: "✅ In range — scan now" | `ff-arrival-banner` |

**Mission Card**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Mission Card Container | Modal/Panel | Slides up from bottom | `mission-card` |
| Mission Header | Display | "Current Mission" + status pill (color-coded by tier) | — |
| Coin Earnings | Stat | "+50" in gold | — |
| Business Name | Display | Selected business | — |
| Reward Text | Display | What you'll receive | — |
| Badges | Badge Set | 🏆 SET!, RARE, ✓ Owned, ⚡ Bonus | — |
| Set Progress Segments | Progress Bar | 3-segment bar for category | — |
| Scan to Claim | Button (Primary) | Opens scanner; only enabled when in range | `button-scan` |
| Move Closer | Button (Secondary) | Hint when out of range | `button-move-closer` |
| Simulate Scan | Button (Secondary) | QA-mode bypass | `button-simulate` |
| Go There | Button (Secondary) | Opens Google Maps directions | `button-go-there` |

**Category Rail** (glassmorphism)

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| All filter | Tab | Show all categories | `category-all` |
| Food / Auto / Grocery / Service / Style / Social | Tab | Filter map markers | `category-food`, `category-auto`, `category-grocery`, `category-service`, `category-style`, `category-social` |

#### Map Features
- 3D tiles via `google.maps.maps3d.Map3DElement`.
- Markers projected from 3D coordinates to 2D overlays with neon glow matched to category palette.
- Vignette effect: `box-shadow: inset 0 0 180px rgba(3,6,14,0.55)`.

#### Game Mechanics
Identical mechanics to 2D (coins, sets, events, proximity). Adds:
- `useFlyerFiGameModel` hook for state persistence across reloads.
- `useHaptics` hook for tactile feedback on iOS/Android.

#### Notable Styling
- Glassmorphism throughout: `rgba(255,255,255,0.04)` panels with neon active indicators.
- Per-category neon tints documented in Section 2.6.

---

### 7.3 Resident Onboarding (`ResidentOnboarding.tsx`)

**Purpose:** Welcome/intro modal shown to new residents (triggered when `localStorage.ff_onboarding_complete` is not set). Mounted as a fullscreen overlay over the map; not a separate route.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Root Container | Modal | Full-screen onboarding | `onboarding-screen` |
| FLYERFI Logo + Tagline | Display | "Your neighborhood. Playable." | — |
| Nearest Mission Card | Display Card | Card showing nearest business | `ob-card` |
| Coin Value | Stat | e.g. "+50" | — |
| Business Name | Display | — | — |
| Reward Text | Display | — | — |
| Dollar Value Badge | Badge | e.g. "$10" if present | `ob-dollar` |
| Distance Row | Display | e.g. "300m away" | `ob-dist-row` |
| Step Guide | Numbered List | 1. Pick a mission → 2. Walk there → 3. Scan the flyer | `ob-steps` |
| Start Hunting | Button (Primary) | Pulse animation; sets `ff_onboarding_complete` | `btn-start-hunting` |
| Skip Intro | Button (Text) | Bypasses onboarding | `btn-skip-intro` |

#### Notable Styling
- Background: `#07080e` with blue radial glow `rgba(59,130,246,0.12)`.
- Step number bullet: `rgba(59,130,246,0.18)` background, `#60a5fa` text.
- Dollar badge: `#10b981` with alpha background.
- CTA gradient: `linear-gradient(180deg, #3b82f6, #1d4ed8)`.

---

## 8. Client Dashboard

### 8.1 Dashboard Overview (`/dashboard`)

**Purpose:** Central hub for clients. Shows campaign performance KPIs, the QR scan trend, and a campaign list with quick actions.

#### Element Inventory

**Sidebar:** `DashboardSidebar` component (shared shell across `/dashboard/*`).

**KPI Tiles (4)**

| Tile | Icon Color | data-testid |
|---|---|---|
| Active Campaigns (count) | Blue | `stat-active-campaigns` |
| Total Homes Reached | Dark Blue | `stat-total-homes` |
| QR Code Scans | Cyan | `stat-total-scans` |
| Total Spent (USD) | Pink | `stat-total-spent` |

**Charts**

| Chart | Type | Axes | Notes |
|---|---|---|---|
| QR Scan Activity | Area Chart (Recharts) | X: date (MMM dd), Y: scan count | Linear gradient fill `#3B82F6`, slate tooltips |

**Campaigns Table**

| Column | Type | Notes |
|---|---|---|
| Campaign Name | Text | — |
| Status | Badge | Color from Section 2.4 |
| Homes | Number | — |
| Cost | Currency | — |
| Scheduled Date | Date | — |
| Actions | Button group | View / SMS / Analytics |

**Per-row Actions**

| Action | Type | Functionality | data-testid |
|---|---|---|---|
| View | Button (Icon) | Eye icon, blue text — opens detail (currently no separate detail page; opens analytics) | `button-view-campaign-{id}` |
| SMS | Button (Icon) | MessageSquare icon, pink text — opens SMSCampaignModal | `button-sms-campaign-{id}` |
| Analytics | Button (Icon) | BarChart3 icon, cyan text — routes to `/dashboard/campaigns/:id/analytics` | `button-analytics-campaign-{id}` |

**Header Action**

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Create Campaign | Button (Primary) | Routes to `/dashboard/create` | `button-create-campaign` |

**Empty State**
- MapPin icon + "No campaigns yet" + Get Started button (`button-get-started`).

---

### 8.2 Create Campaign Wizard (`/dashboard/create`)

**Purpose:** 3-step wizard to configure a campaign, draw a delivery polygon, and review/checkout.

#### Step 1 — Campaign Details

| Field | Type | Validation | data-testid | Required |
|---|---|---|---|---|
| Campaign Name | Text input | Min 2 chars | `input-campaign-name` | Yes |
| Business Type | Select | Restaurant / Retail / Service / Real Estate / Fitness / Other | `select-business-type` | Yes |
| Upload Flyer | File input | PNG/JPG | `input-flyer-upload` | Yes |
| Scheduled Date | Date picker | Future date | `input-scheduled-date` | No |
| Landing Page — Headline | Text input | — | `input-landing-headline` | No |
| Landing Page — Description | Text input | — | `input-landing-body` | No |
| Landing Page — Video URL | Text input | URL format | `input-landing-video-url` | No |
| Landing Page — Button Text | Text input | — | `input-landing-cta-text` | No |
| Landing Page — Button Link | Text input | URL format | `input-landing-cta-url` | No |

#### Step 2 — Define Delivery Area

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Interactive Map | Map Component | Leaflet + EditControl (polygon drawing tool) | — |
| Pricing Preview Box | Display Card | Live calc as polygon changes | `pricing-preview` |
| Estimated Homes | Stat | `text-estimated-homes` | `text-estimated-homes` |
| Flyers Needed | Stat | `text-flyers-needed` | `text-flyers-needed` |
| Total Cost | Stat | Pink color | `text-total-cost` |

#### Step 3 — Review & Pay

Summary list: Campaign Name, Business Type, Flyer file name, Estimated Homes, Total Price.

#### Wizard Navigation

| Button | Functionality | data-testid |
|---|---|---|
| Back to Dashboard | Routes to `/dashboard` | `button-back` |
| Next (Step 1 → 2) | Validates step 1 | `button-next-step-1` |
| Back (Step 2 → 1) | Returns to step 1 | `button-back-step-2` |
| Next (Step 2 → 3) | Requires polygon drawn | `button-next-step-2` |
| Create Campaign | Submits + routes to `/dashboard` | `button-create-campaign` |

---

### 8.3 Campaign Analytics (`/dashboard/campaigns/:id/analytics`)

**Purpose:** Deep-dive analytics for a single campaign — geographic scan hotspots, audience breakdown, lead capture history.

#### Element Inventory

**Header:** Campaign name display.

**Key Metrics (4 cards)**

| Metric | data-testid |
|---|---|
| Total Scans | `metric-total-scans` |
| Leads Captured | `metric-leads` |
| Conversion Rate | `metric-conversion` |
| Homes Reached | `metric-homes` |

**Visualizations**

| Element | Type | Notes | data-testid |
|---|---|---|---|
| QR Scan Heatmap | Map (Leaflet + leaflet.heat) | Gradient: Blue → Cyan → Green → Yellow → Red | `map-qr-heatmap` |
| Scan Activity by Hour | Bar Chart | X: hour (0–23), Y: scans, blue bars | — |
| Device Types | Donut/Pie Chart | Multi-color slices | — |
| Recent Leads | List | Each row: Name / Email / Phone / Timestamp | `card-lead-{id}` |

---

### 8.4 Campaign Templates (`/dashboard/templates`)

**Purpose:** Library of pre-configured campaign templates (Restaurant, Real Estate, Fitness, etc.) to accelerate campaign creation.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Start from Scratch Card | Display Card | Routes to `/dashboard/create` (blank) | `card-template-blank` |
| Template Cards | Display Card | Each: name + description + feature tags | `card-template-{id}` |
| `{count} homes` tag | Badge | Gray, shows estimated reach | — |
| QR Code tag | Badge | Blue + QrCode icon | — |
| SMS tag | Badge | Purple + MessageSquare icon | — |
| Business-type Icons | Icon | Store (Restaurant) / Home (Real Estate) / Dumbbell (Fitness) | — |

---

### 8.5 Compete (`/dashboard/compete`)

**Purpose:** Gamified leaderboard and achievements for clients to benchmark against other businesses in their city.

#### Section Structure
1. Header (badge + title + "Next Best Move" advice card)
2. Stat Strip (5 KPIs)
3. Rival Watch Card
4. Weekly Focus Challenge Card
5. Achievement Gallery
6. Leaderboard

#### Element Inventory

**Stat Strip (5 KPIs)** — `data-testid="stat-card-{label}"` for each

| Stat | Color |
|---|---|
| Your Rank | Gold |
| Campaigns | Blue |
| Homes Reached | Green |
| Total Scans | Amber |
| Avg ROI | Emerald |

**Leaderboard Filter:** All Time / Monthly / Weekly buttons.

**Rival Watch Card** (`card-rival-watch`)

| Sub-element | Description |
|---|---|
| Your Position | Detailed rank + metrics |
| Above You | Business name + progress bar (gap to catch up) |
| Behind You | Business name + their rank |

**Weekly Focus Challenge** (`card-challenge`)
- Title + Description + Animated progress bar (`progress-bar-challenge`) with shimmer gradient `#3b82f6 → #8b5cf6 → #2dd4bf`.

**Achievement Gallery** (`badge-gallery`)
- Badges Unlocked counter with gold/orange progress bar.
- Earned Badges grid with tier-specific glow (Bronze / Silver / Gold / Platinum).
- Locked Badges grid (grayed out): 🎯 First Campaign, 💯 Century, 🔥 Hot Streak, etc.

**Leaderboard List**
- Top 3 use medals 🥇🥈🥉 with gold/silver/bronze backgrounds.
- Other rows: rank number + business name + score.

#### Notable Styling
- `fadeInUp` (`afu`) animation with staggered delays `d1`–`d7` on cards.
- Tier glow: Gold uses `box-shadow: 0 0 20px rgba(255,215,0,0.19)`.

---

## 9. Contractor PWA

### 9.1 Shared Shell — ContractorLayout

**Top Header**

| Element | Type | data-testid |
|---|---|---|
| Logo "FLYERFI" (FI in primary blue) | Branding | — |
| Notification Bell | `NotificationBell` component | — |

**Bottom Navigation** (fixed, max-width 430px, sticky)

| Item | Icon | Label | Route | data-testid |
|---|---|---|---|---|
| Home | `Home` | Home | `/app` | `link-nav-home` |
| Jobs | `Briefcase` | Jobs | `/app/jobs` | `link-nav-jobs` |
| Leaderboard | `Trophy` | Ranks | `/app/leaderboard` | `link-nav-ranks` |
| Wallet | `Wallet` | Wallet | `/app/wallet` | `link-nav-wallet` |
| Profile | `User` | Profile | `/app/profile` | `link-nav-profile` |

**Styling:** Sticky header `backdrop-blur`, fixed bottom nav, active icon uses `.glow-triple-blue`.

---

### 9.2 Contractor Home (`/app`)

**Purpose:** Daily landing page after login. Shows availability toggle, current earnings, and recent jobs.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Push Notification Banner | Toast | Glass blue banner — "Enable notifications to get job alerts" | `banner-push-contractor` |
| Enable Push | Button | Browser push subscribe | `button-push-enable-contractor` |
| Dismiss | Button (Icon) | × close | `button-push-dismiss-contractor` |
| Availability Toggle | Toggle | "Accepting Jobs" with online/offline label | `toggle-availability` |
| Current Balance Card | Display Card | Primary gradient background | `text-balance` |
| This Month Card | Display Card | Earnings for current month | `text-earnings-month` |
| Total Earned Card | Display Card | All-time earnings | `text-earnings-total` |
| Recent Jobs List | List | "Recent Jobs" header + "View All" link | — |
| View All | Link | Routes to `/app/jobs` | — |
| Job Card (recent) | Display Card | MapPin + Campaign Name + Area + Earnings + Status Badge | `card-job-{id}` |

---

### 9.3 Available Jobs (`/app/jobs`)

**Purpose:** Browse / triage jobs across availability states.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Page Title | Heading | "Campaigns" | — |
| Status Tabs | Tab | Available / My Jobs / Completed | — |
| Job Card | Display Card | Campaign name, Area (MapPin), Earnings (primary blue), Status Badge, Homes count (Home icon), Date (Calendar icon). Click → `/app/jobs/:id` | `card-job-{id}` |
| Empty State | Display | "No available campaigns…" / "You don't have any active campaigns." | — |

---

### 9.4 Job Detail (`/app/jobs/:id`)

**Purpose:** View a specific campaign's details before accepting or starting it.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Back Button | Button (Icon) | ArrowLeft → `/app/jobs` | — |
| Map Preview | Map Component | Leaflet `MapContainer` + `Polygon` of delivery area, dark overlay | — |
| Campaign Header | Display | Name + Area + Earnings + Status Badge | — |
| Estimated Time | Stat Tile | "~X Hours" | — |
| Homes Count | Stat Tile | Number | — |
| Pickup Instructions Card | Display Card | `Package` icon + Pickup Location name + detailed instructions | — |
| Accept Campaign | Button (Primary, Hero) | Visible when job is Available | `button-accept-job` |
| Start Campaign | Button (Primary, Hero) | Visible when job is Accepted; routes to `/app/jobs/:id/active` | `button-start-job` |

---

### 9.5 Active Job (`/app/jobs/:id/active`)

**Purpose:** Live in-progress job view — GPS tracking, heatmap of breadcrumbs, flyer counter, and completion controls.

#### Element Inventory

**Stats Grid (4 tiles)**

| Stat | Icon | data-testid |
|---|---|---|
| Distance | `Navigation` | `stat-distance` |
| Flyers (count) | `CheckCircle` | `stat-flyers` |
| Progress (% with bar) | — | `stat-progress` |
| GPS Points (count) | — | `stat-gps-points` |

**Live Map**

| Element | Type | Notes |
|---|---|---|
| Map | Leaflet `MapContainer` with leaflet.heat | — |
| Delivery Area | Polygon | Purple `#8B5CF6` |
| Current Path | Polyline | Blue `#3B82F6` |
| Heatmap Toggle | Button | `button-toggle-heatmap` (Flame icon) |
| Heatmap Legend | Display | Scale: Low (Blue) → High (Red) |

**Flyer Counter Controls**

| Control | Functionality | data-testid |
|---|---|---|
| Decrement | Button "−" | `button-decrement-flyers` |
| Display | Large bold count | `text-flyer-count` |
| Increment | Button "+" | `button-increment-flyers` |
| Requirement Hint | Text — "Minimum required: X (80%)" | — |

**Tracking Controls**

| Control | Icon | Functionality | data-testid |
|---|---|---|---|
| Start Tracking | `Play` | Begins GPS recording | `button-start-tracking` |
| Pause / Resume | `Pause` | Toggles GPS recording | `button-pause-tracking` |
| Complete Job | `CheckCircle` | Submits proof; disabled if under 80% progress | `button-complete-job` |

**Warnings**
- Orange text shown if flyer count is below required minimum.

---

### 9.6 Wallet (`/app/wallet`)

**Purpose:** Manage earnings, connect Stripe, and request ACH withdrawals.

#### Element Inventory

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Available Balance Card | Display Card | `WalletIcon`, value in pink `#eeabf9` | `text-balance` |
| Total Earned Card | Display Card | `TrendingUp`, value in indigo `#708bfc` | `text-total-earned` |
| Stripe Connect Card | Display Card | Description + button | — |
| Connect Stripe | Button (Primary) | `CreditCard` icon, opens Stripe Connect flow | `button-connect-stripe` |
| Withdrawal Amount | Form Field | `DollarSign` prefix | `input-withdraw-amount` |
| Fee Calculation | Display | "Fee: $X • You receive: $Y" | — |
| Request Withdrawal | Button (Primary) | `ArrowUpRight` icon | `button-request-withdrawal` |
| Pending Withdrawal Row | List Row | Status pill (Approved/Rejected/Pending) + icons | `row-withdrawal-{id}` |
| Transaction Row | List Row | Description + date + amount (Green +, Red −) | `row-transaction-{id}` |

---

### 9.7 Profile (`/app/profile`)

**Purpose:** Personal stats, achievements, transport preferences, and account controls.

#### Game Mechanics Inventory

| Element | Type | Notes |
|---|---|---|
| XP / Level Bar | Progress Bar | XP to next level + Level badge ("Level 7") |
| Tier Badge | Badge | Bronze / Silver / Gold / Platinum / Legendary with tier color glow |
| Reliability Score | Progress Meter | 0–100% (circular or bar) |
| Current Streak | Stat | Flame icon + day count |
| Best Streak | Stat | Day count |
| Bonus Multiplier | Stat | e.g. "1.2×" |
| Territory Mastery | Display | "Tampa Bay Area — 4 zones completed" |
| Achievements Grid | Grid of Badges | Rocket (Early Adopter), Bolt (Speed Demon), etc. | `card-achievement-{id}` |

#### Profile Form Fields

| Field | Type | data-testid |
|---|---|---|
| Full Name | Text (read-only) | `input-name-readonly` |
| City | Text | `input-city` |
| State | Text | `input-state` |
| Zip Code | Text | `input-zip` |
| Transport Method | Multi-select Chips: Walking / Bicycle / E-Bike / Scooter / Car | `checkbox-transport-{type}` |
| Active Status | Toggle | `toggle-availability-profile` |
| Logout | Button (Destructive) | `button-logout` |

---

### 9.8 Leaderboard (`/app/leaderboard`)

**Purpose:** Rank contractors by performance.

| Element | Type | Notes | data-testid |
|---|---|---|---|
| Leaderboard Row | List Row | Rank (medals for top 3) + Name + Flyers Delivered + Completion Rate | `row-leaderboard-{id}` |

---

### 9.9 Onboarding (`/app/onboarding`)

**Purpose:** 5-step wizard to collect identity, tax, and insurance documents before contractor activation.

#### Steps

| # | Step | Content |
|---|---|---|
| 1 | Welcome | Briefcase icon + intro |
| 2 | Identity Verification | Upload zone for Government ID |
| 3 | Tax Information | Upload zone for W-9 |
| 4 | Insurance & Docs | Upload zone for business insurance / permits |
| 5 | Ready for Review | CheckCircle2 icon + success state |

#### Form Elements (Steps 2–4)

| Element | Type | Notes |
|---|---|---|
| Document Upload Zone | Upload Zone | Aspect-ratio card, Upload icon, "Tap to upload" (PDF, JPG, PNG) |
| Document Name | Text input | Title for the uploaded file |

#### Wizard Controls

| Button | data-testid |
|---|---|
| Continue (per step) | `button-next-step-{step}` |
| Go Back | `button-back-step` |
| Finish & Submit | `button-complete-onboarding` |
| Progress Tracker | "Step X of 5" + percentage + Progress bar |

---

## 10. Admin Portal

### 10.1 Shared Shell — AdminLayout

**Sidebar Navigation**

| Section | Icon | Label | Route |
|---|---|---|---|
| Main | `LayoutDashboard` | Overview | `/admin` |
| | `Map` | Campaigns | `/admin/campaigns` |
| | `Users` | Contractors | `/admin/contractors` |
| | `CheckSquare` | Proof Review | `/admin/proof-review` |
| | `Wallet` | Withdrawals | `/admin/withdrawals` |
| | `BarChart3` | Analytics | `/admin/analytics` |
| | `Search` | Search | `/admin/campaigns/search` |
| | `Trophy` | Gamification | `/admin/gamification` |
| **Scan Platform** | `ScanLine` | Scan Platform | `/admin/scan` |
| | `Store` | Locations & QR | `/admin/scan/businesses` |
| | `Users` | Residents | `/admin/scan/residents` |
| | `Gift` | Rewards | `/admin/scan/rewards` |
| | `Zap` | Surprise Events | `/admin/scan/events` |

**Header:** Notification Bell.
**Footer:** Sign Out button (red hover).
**Theme:** `bg-background`, `bg-card/50` sidebar, primary blue accents.

---

### 10.2 Admin Overview (`/admin`)

**Purpose:** Top-level operational snapshot.

#### KPI Tiles

| Tile | Icon Color |
|---|---|
| Total Campaigns | Blue |
| Pending Assignment | Orange |
| In Progress | Blue |
| Proof Awaiting Review | Orange |
| Pending Contractors | Orange |
| Total Revenue | Green |

Loading state: skeleton loaders for each value.

---

### 10.3 Campaign Queue (`/admin/campaigns`)

**Purpose:** Monitor and assign delivery campaigns.

#### Filter Tabs
All / Draft / Pending Assignment / Assigned / In Progress / Proof Submitted / Completed.

#### Table Columns

| Column | Notes |
|---|---|
| Name | Campaign name |
| Status | Badge — colors per Section 2.4 |
| Est. Homes | Number |
| Price | USD |
| Date | Created/scheduled |
| Action | "Assign" button (only for `pending_assignment`) |

#### Assign Campaign Modal

| Field | Type |
|---|---|
| Contractor | Select dropdown (approved contractors) |
| Contractor Earnings | Number input |
| Timeline / Deadline | Text input |
| Pickup Location | Text input |

| Action | Type |
|---|---|
| Cancel | Button (Outline) |
| Assign Campaign | Button (Primary, Hero) |

---

### 10.4 Contractor Management (`/admin/contractors`)

**Purpose:** Approve / reject / review contractor applicants.

#### Filter Tabs
All / Pending Review / Approved / Rejected.

#### Table Columns

| Column | Notes |
|---|---|
| Name | First + last |
| City | "City, State" |
| Status | Badge: Pending Review (Amber) / Approved (Green) / Rejected (Red) |
| Reliability | % |
| Jobs | Count |
| Actions | "Review" button |

#### Contractor Application Modal

| Field | Notes |
|---|---|
| Email | Read-only |
| Location | Read-only |
| Current Status | Read-only |
| Reliability Score | Read-only |
| Jobs Completed | Read-only |

| Action (if pending) | Notes |
|---|---|
| Reject | Button (Destructive — Red) |
| Approve | Button (Primary, Hero — Blue) |
| Close (otherwise) | Button (Outline) |

---

### 10.5 Proof Review (`/admin/proof-review`)

**Purpose:** Verify GPS path and delivery photos for completed jobs.

#### Card Grid View
Lists campaigns with `proof_submitted` status. Each card has a "View Details" button.

#### Detail View

| Element | Type | Notes |
|---|---|---|
| Back to List | Button | Returns to grid |
| GPS Tracking Path | Map (Leaflet, dark tiles) | Polyline (blue) + Start/End markers |
| Delivery Photos | Grid | Selectable thumbnails |
| Reject Proof | Button (Destructive) | Red |
| Approve Proof | Button (Primary, Hero) | Blue |

#### Deeper "Job Review" Page (`/admin/jobs/:id/review` — accessed from Proof Review)

| Element | Type | Notes |
|---|---|---|
| Status Badge | Badge | Amber (Completed) / Green (Approved) |
| Fraud Flag Count | Badge | Red |
| Map Toggles | Buttons | Trail (Map icon) / Dwell (Flame icon) / Speed (Lightning icon) |
| Path Color Coding | Map | Green (normal) / Yellow (warn) / Red (flagged) |
| Pause Pins | Markers | Yellow circles with tooltips |
| Fraud Flag Pins | Markers | Red circles |
| Delivery Area | Polygon | Blue shaded |
| Replay Controls | Buttons + Slider | Play/Pause + Replay Speed Slider (1× to 50×) + Scrubbing slider |
| Coverage Score | Radial Progress | — |
| Speed Distribution | Segmented bar | Normal / Warn / Flag |
| Time Stats | Display | Total / Active / Idle Duration |
| Photo Viewer | Side-by-side | Start vs End photo |
| Decision | Form | Select (Approve/Reject/Resubmit) + Admin Note textarea + Submit |

---

### 10.6 Withdrawal Management (`/admin/withdrawals`)

**Purpose:** Approve or reject contractor payment requests.

#### Filter Tabs
Pending / Approved / Rejected.

#### Table Columns

| Column | Notes |
|---|---|
| Contractor Name | — |
| Amount | Monospace font |
| Requested Date | — |
| Status | Badge |
| Actions | Reject / Approve (only if pending) |

#### Confirmation Modal
Shows amount + contractor name; Cancel + Confirm Approval/Rejection buttons.

---

### 10.7 Platform Analytics (`/admin/analytics`)

**Purpose:** Real-time monetary and operational performance.

#### KPI Row
Total Revenue / Total Campaigns / Completed (% rate) / Avg Campaign Value.

#### Charts

| Chart | Type | Notes |
|---|---|---|
| Monthly Revenue | Bar Chart (Recharts) | Blue bars, custom dark tooltip |
| Campaign Status Distribution | Pie Chart | Multi-color slices: Blue / Purple / Pink / Amber / Green / Indigo / Red |

#### Top Contractors Table

| Column | Notes |
|---|---|
| Rank | Badge |
| Name | — |
| Reliability Score | Number |
| Jobs Count | — |
| Star Rating | Yellow Star icon |

---

### 10.8 Advanced Search (`/admin/campaigns/search`)

**Purpose:** Global search and filtering across all campaigns.

#### Element Inventory

| Element | Type | Notes |
|---|---|---|
| Search Bar | Form Field | Placeholder: "Search by campaign name or business…" |
| Status Filter | Dropdown | Draft / Pending Assignment / Assigned / In Progress / Proof Submitted / Completed / Cancelled |
| QR Code Filter | Dropdown | Yes / No |
| SMS Filter | Dropdown | Yes / No |
| Result Card | Display Card | Campaign Name + Business + Home Count + Tags |
| QR badge | Badge | Blue |
| SMS badge | Badge | Purple |

---

### 10.9 Game Health Dashboard (`/admin/gamification`)

**Purpose:** Operate the gamification layer — leaderboards, achievements, fraud monitoring.

#### Tabs
Contractor Leaderboard / Client Leaderboard / Scavenger Hunt / Achievements / Fraud Alerts.

#### Leaderboard Rows

| Element | Notes |
|---|---|
| Rank | Medal for top 3 (🥇🥈🥉) |
| Name | Display |
| Tier Pill | Diamond / Platinum / Gold etc. |
| Score | Number |
| Progress Bar | Relative to leader |

#### Achievement Panel

| Element | Notes |
|---|---|
| Summary Tiles | Badges Active / Total Awarded / Coming Soon |
| Badge Grid | Emoji + Label + Description + Earned Count + Lock status |

#### Fraud Alerts Panel

| Element | Notes |
|---|---|
| Severity Pill | Red (High) / Amber (Medium) |
| Device ID | — |
| Reason | — |
| Distance from QR | If applicable |
| Business ID | — |

---

## 11. Scan Admin (FlyerFi Scan Platform)

The Scan Platform is a separate set of admin tools for managing the resident scavenger-hunt experience — businesses (drop locations), QR-code lifecycle, residents, rewards, and live events.

### 11.1 Scan Dashboard (`/admin/scan`)

**Purpose:** Real-time monitoring of scan activity, fraud, and daily resets.

#### Element Inventory

| Element | Type | Functionality |
|---|---|---|
| Page Header | Heading | "FlyerFi Scan Platform" |
| Reset Daily Scans | Button | Triggers confirmation UI |
| Confirmation Block | Display | AlertTriangle icon + "Wipe all scans from today?" + Yes / Cancel |
| Status Indicator | Toast | ✓ success or ✗ error |

#### KPI Tiles

| Tile | Icon |
|---|---|
| Total Scans | `ScanLine` (Blue) |
| Residents | `Users` (Green) |
| Rewards Issued | `Gift` (Amber) |
| Active Locations | `Store` (Purple) |
| Rewards Redeemed | `TrendingUp` (Green) |
| Fraud Blocked | `ShieldX` (Rose) |

#### Live Activity Feed

| Element | Notes |
|---|---|
| Live indicator | Pulsing green dot |
| Row | Business icon/name + Device ID (truncated) + Distance (m) + Earned coins + Fraud reason (if blocked) + Timestamp |
| Row Variants | Red bg (Blocked) / Green bg (Reward Issued) / Standard (Scan) |
| Row Badges | "Blocked · [reason]" / "+[X]🪙 Reward" / "+[X]🪙 Scan" |

---

### 11.2 Locations & QR Codes (`/admin/scan/businesses`)

**Purpose:** Manage scan locations, configure rewards, and rotate QR-code nonces for security.

#### Element Inventory

| Element | Type | Functionality |
|---|---|---|
| Add Location | Button | Toggles new-location form |
| Location Card | Display Card | Per business: Icon + Name + Environment Badge (PROD/QA) + Active Toggle |
| Card Details | Display | Address (MapPin), Reward Text, Coins, Proximity Radius |
| Row Buttons | Buttons | Toggle Active/Inactive, Edit, New QR, Expand Nonces |

#### Add / Edit Location Form

| Field | Type | Notes |
|---|---|---|
| Business Name | Text | — |
| Icon (emoji) | Text | — |
| Address | Text | — |
| Reward Text | Text | — |
| Latitude | Number | Decimal degrees |
| Longitude | Number | Decimal degrees |
| Coins | Number | Per-scan reward |
| Scans Per Day | Number | Cap |
| Proximity Radius (m) | Number | GPS check distance |
| Hours | Text | e.g. "9am–9pm" |
| Environment | Select | Production / QA Testing / Both |
| Reward Type | Select | First scan of day / Every scan |
| Require GPS proximity check | Checkbox | — |

| Action | Notes |
|---|---|
| Save Location / Save Changes | Primary |
| Cancel | Outline |

#### QR Nonces (nested per row)

| Element | Notes |
|---|---|
| Nonce | Monospace string |
| Status Badge | Expired / Used / Active |
| Expiration Date | — |
| New QR | Button → calls `/api/qr/generate` |

---

### 11.3 Residents (`/admin/scan/residents`)

**Purpose:** Resident user analytics + leaderboard.

#### KPI Tiles
Total Residents / Active Today / Total Coins Earned.

#### Resident Leaderboard Table

| Column | Notes |
|---|---|
| Rank | 🥇🥈🥉 or `#X` |
| User Info | Device ID (truncated) + Email (if available) |
| Total Coins | 🪙 |
| Streak | 🔥 |
| Activity | Time-since-last-active (`timeAgo`) |

---

### 11.4 Rewards (`/admin/scan/rewards`)

**Purpose:** Track reward issuance and redemption.

#### KPI Tiles
Total Issued / Redeemed / Pending.

#### Reward Codes Table

| Column | Notes |
|---|---|
| Code | Monospace bold |
| Reward Info | Reward Text + Business Name + Device ID (truncated) |
| Status Badge | Redeemed (Green) / Expired (Gray) / Active (Yellow) |
| Date | Created |

---

### 11.5 Surprise Events (`/admin/scan/events`)

**Purpose:** Configure and schedule LiveOps events for the scavenger hunt (multipliers, lucky scans, streaks, mystery drops).

#### Element Inventory

| Element | Notes |
|---|---|
| Info Box | Amber alert — "How it works" |
| Event Card | Per event: Type icon + Status (LIVE / OFF) + Active config pills + Config / Activate buttons |

#### Event Types & Configurations

| Event | Icon | Config Fields |
|---|---|---|
| Bonus Multiplier | `Zap` | `multiplier` (Number) |
| Lucky Scan | `Dice5` | `probability` (0–1), `jackpot_coins` (Number) |
| Streak Bonus | `Flame` | `days_required` (Number), `bonus_coins` (Number) |
| Mystery Business | `Gift` | `coins`, `duration_minutes`, `lat`, `lng` |

| Action | Notes |
|---|---|
| Save Parameters | Primary |
| Cancel | Outline |
| Activate / Turn Off | Toggle |

---

## 12. Sitemap / Demo Navigator

### `/sitemap` and `/demo` — Internal Demo Hub

**Purpose:** A dark-themed in-app navigation page listing every active route across all portals with one-click jump links and copy-to-clipboard demo credentials. Used for QA, demos, and stakeholder walkthroughs.

#### Header

| Element | Type | Functionality | data-testid |
|---|---|---|---|
| Page badge | Badge | "FLYERFI · DEMO SITEMAP" | — |
| Page title | Heading | "Project Navigation Map" | — |
| Stats Strip | Stat Tiles | 8 Portals / 41 Active Pages / 2 PWAs | — |

#### Sections (one per portal — see Section 4 above for the full list)

For each section:
- Header with portal emoji + name + subtitle
- Demo credentials card (if applicable) with copy-to-clipboard for email + password
- Grid of route cards — each card shows: route path, page name, description, badge (DEMO / PWA / QA)

#### Demo Credentials Available

| Portal | Email | Password |
|---|---|---|
| Client | `demo@tampabaysushi.com` | `FlyerFi2026!` |
| Contractor | `marcos@flyerfi.com` | `Demo123!` |
| Admin | `admin@flyerfi.com` | `Admin123!` |

---

## Appendix A — Conventions & Standards

- **Routing library:** `wouter`.
- **Test ID convention:** `data-testid` on every interactive element. See Section 3.
- **Form validation:** `zod` schemas (resolved via `@hookform/resolvers/zod` for `react-hook-form`). HTML5 attributes (`required`, `min`, `max`) for native validation.
- **API patterns:** REST. Frontend uses `tanstack/react-query` for server state. Mutations: `useMutation`. Endpoints prefixed `/api`.
- **Persistence:** PostgreSQL via Drizzle ORM. Schema in `shared/schema.ts`.
- **Map libraries:**
  - Client analytics + contractor preview → Leaflet + leaflet.heat
  - Resident 2D (`/resident`) → Leaflet + ArcGIS Imagery + CartoDB Dark Matter
  - Resident 3D (`/resident/3d`) → Google Maps 3D Photorealistic Tiles
- **Charts:** Recharts (Area, Bar, Pie/Donut). Color sequence per Section 2.2.
- **Icons:** `lucide-react` throughout.
- **Animation:** `tw-animate-css` plus custom keyframes (`fadeInUp`, `button-glow`, `ptPulse`, `glow-triple-blue`).

---

## Appendix B — What's NOT Built (Gaps to be aware of)

These pages are referenced from links/buttons but are **not** implemented in the current codebase:

| Referenced From | Target Route | Status |
|---|---|---|
| Login → "Forgot Password?" | `/forgot-password` | Not built |
| Email reset flow | `/reset-password` | Not built |
| Public navbar | `/pricing`, `/about`, `/contact` | Not built |
| Footer | `/privacy`, `/terms` | Not built |
| Doc references | `/dashboard/payments`, `/dashboard/settings`, `/dashboard/analytics` (top-level) | Not built |
| Doc references | `/admin/clients`, `/admin/payments`, `/admin/settings` | Not built — closest equivalents: `/admin/withdrawals`, `/admin/contractors` |
| Doc references | `/app/settings`, `/app/gameboard` | Not built — game features live inside `/app/profile` |

If these pages are required, they need to be added — they are NOT silently aliased to other pages.

---

*End of specification.*
