# FLYIFY — REPLIT BUILD PROMPT (CONTINUATION)
### Builds ON TOP of existing prototype — do not replace what works
### Version: Build from existing codebase forward
---

## CRITICAL FIRST INSTRUCTION

You are continuing development of an **existing Replit project called FlyerFi / Flyify**. The following are already built and working — **DO NOT rewrite or replace them unless explicitly instructed:**

### KEEP AS-IS (existing, working code):
- `client/src/pages/landing.tsx` — marketing homepage with hero, video, features
- `client/src/pages/dashboard.tsx` — client dashboard with stats, chart, campaigns table
- `client/src/pages/create-campaign.tsx` — 3-step campaign wizard with Leaflet map
- `client/src/pages/contractor-app.tsx` — contractor PWA phone frame mock
- `client/src/components/navbar.tsx` — scroll-aware nav with mobile sheet
- `client/src/components/dashboard-sidebar.tsx` — sidebar with active routing
- `client/src/components/ui/` — entire shadcn component library (40+ components)
- All Tailwind config, dark theme, CSS variables
- Font imports: Orbitron (display), Space Mono (body) — keep these

### EXISTING TECH STACK TO USE (already in package.json):
- React 19 + TypeScript
- Wouter (routing) — keep, do not swap to React Router
- Tailwind CSS v4
- shadcn/ui (Radix UI) — full library installed
- Framer Motion — use for all animations
- react-leaflet + leaflet — keep for maps (already working with CartoDB dark tiles)
- Recharts — keep for all charts
- Drizzle ORM + drizzle-zod — use for database schema
- Passport + express-session — use for authentication
- @tanstack/react-query — use for all server state
- Sonner — use for toast notifications
- Zod — use for all validation
- Express v5 — keep existing server structure
- ws (WebSockets) — use for real-time notifications

### NAME: Use "Flyify" in all new UI. Existing pages say "FlyerFi" — leave those as-is for now, new pages use "Flyify".

---

## WHAT TO BUILD (in this order)

---

## PHASE A — DATABASE SCHEMA (Drizzle)

Create `server/db/schema.ts`:

```typescript
import { pgTable, text, integer, boolean, real, timestamp, json, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const roleEnum = pgEnum("role", ["client", "contractor", "admin"]);
export const contractorStatusEnum = pgEnum("contractor_status", [
  "pending_review", "approved", "rejected", "suspended"
]);
export const campaignStatusEnum = pgEnum("campaign_status", [
  "draft", "pending_assignment", "assigned", "in_progress",
  "paused", "proof_submitted", "proof_rejected", "completed", "cancelled"
]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", [
  "pending", "approved", "rejected"
]);

// Users
export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Clients
export const clients = pgTable("clients", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  businessName: text("business_name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Contractors
export const contractors = pgTable("contractors", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  status: contractorStatusEnum("status").default("pending_review").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull().default("FL"),
  zip: text("zip").notNull(),
  transportTypes: json("transport_types").$type<string[]>().default([]),
  idFrontUrl: text("id_front_url"),
  idBackUrl: text("id_back_url"),
  ssnOrEinDoc: text("ssn_or_ein_doc"),
  insuranceDoc: text("insurance_doc"),
  businessDoc: text("business_doc"),
  adminNotes: text("admin_notes"),
  isAvailable: boolean("is_available").default(false).notNull(),
  reliabilityScore: real("reliability_score").default(100).notNull(),
  totalJobsCompleted: integer("total_jobs_completed").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Campaigns
export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientId: text("client_id").notNull().references(() => clients.id),
  name: text("name").notNull(),
  businessType: text("business_type").notNull(),
  status: campaignStatusEnum("status").default("draft").notNull(),
  flyerUrl: text("flyer_url"),
  printOrdered: boolean("print_ordered").default(false).notNull(),
  printQuantity: integer("print_quantity"),
  deliveryAreaGeo: json("delivery_area_geo"),
  areaType: text("area_type").default("polygon"),
  estimatedHomes: integer("estimated_homes").default(0).notNull(),
  flyersNeeded: integer("flyers_needed").default(0).notNull(),
  totalPriceCents: integer("total_price_cents").default(0).notNull(),
  scheduledDate: timestamp("scheduled_date"),
  isRecurring: boolean("is_recurring").default(false).notNull(),
  recurringFreq: text("recurring_freq"),
  campaignType: text("campaign_type").default("residential").notNull(),
  flyerType: text("flyer_type").default("flyer").notNull(),
  hasQR: boolean("has_qr").default(false).notNull(),
  qrUrl: text("qr_url"),
  landingPageSlug: text("landing_page_slug").unique(),
  landingPageData: json("landing_page_data"),
  hasSms: boolean("has_sms").default(false).notNull(),
  smsMessage: text("sms_message"),
  smsDripCount: integer("sms_drip_count").default(1),
  smsMmsUrl: text("sms_mms_url"),
  stripePaymentId: text("stripe_payment_id"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Assignments
export const assignments = pgTable("assignments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  contractorEarningsCents: integer("contractor_earnings_cents").notNull(),
  pickupLocation: text("pickup_location").notNull(),
  pickupAddress: text("pickup_address").notNull(),
  timeline: text("timeline").notNull(),
  adminNotes: text("admin_notes"),
  acceptedAt: timestamp("accepted_at"),
  rejectedAt: timestamp("rejected_at"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// GPS Sessions
export const gpsSessions = pgTable("gps_sessions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  startPhotoUrl: text("start_photo_url"),
  endPhotoUrl: text("end_photo_url"),
  pathCoords: json("path_coords").$type<Array<{lat:number,lng:number,speed:number,timestamp:string}>>().default([]),
  totalSteps: integer("total_steps"),
  avgSpeed: real("avg_speed"),
  maxSpeed: real("max_speed"),
  anomalyFlags: json("anomaly_flags").$type<Array<{reason:string,timestamp:string}>>().default([]),
  dayNumber: integer("day_number").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Proof Reports
export const proofReports = pgTable("proof_reports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  approvedAt: timestamp("approved_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectReason: text("reject_reason"),
  pdfUrl: text("pdf_url"),
  gpsSummary: json("gps_summary"),
  photoUrls: json("photo_urls").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// QR Scans
export const qrScans = pgTable("qr_scans", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  scannedAt: timestamp("scanned_at").defaultNow().notNull(),
  deviceType: text("device_type"),
  lat: real("lat"),
  lng: real("lng"),
  ip: text("ip"),
});

// Leads
export const leads = pgTable("leads", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  firstName: text("first_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  optedInSms: boolean("opted_in_sms").default(false).notNull(),
  smsSent: integer("sms_sent").default(0).notNull(),
  smsReplied: boolean("sms_replied").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Wallets
export const wallets = pgTable("wallets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  balanceCents: integer("balance_cents").default(0).notNull(),
  totalEarnedCents: integer("total_earned_cents").default(0).notNull(),
});

// Transactions
export const transactions = pgTable("transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  type: text("type").notNull(), // "credit" | "debit"
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  campaignId: text("campaign_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Withdrawals
export const withdrawals = pgTable("withdrawals", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  amountCents: integer("amount_cents").notNull(),
  status: withdrawalStatusEnum("status").default("pending").notNull(),
  adminNotes: text("admin_notes"),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull(),
  read: boolean("read").default(false).notNull(),
  link: text("link"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users);
export const insertCampaignSchema = createInsertSchema(campaigns);
export const insertContractorSchema = createInsertSchema(contractors);
export type User = typeof users.$inferSelect;
export type Campaign = typeof campaigns.$inferSelect;
export type Contractor = typeof contractors.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
```

Run: `npm run db:push` after creating this file.

---

## PHASE B — AUTH SYSTEM

### `server/auth.ts` — Passport + Session Auth

```typescript
// Use passport-local strategy
// Sessions stored via connect-pg-simple in PostgreSQL
// After login, attach user object to session: req.user = { id, email, role, firstName }
// Role-based middleware:
//   requireAuth — any authenticated user
//   requireRole('admin') — admin only
//   requireRole('client') — client only  
//   requireRole('contractor') — contractor only
```

### API Routes to create:
```
POST /api/auth/register-client
  Body: { email, password, firstName, lastName, businessName }
  Creates: User (role=client) + Client record
  Returns: user session

POST /api/auth/register-contractor
  Body: { email, password, firstName, lastName, phone, city, state, zip, transportTypes }
  Creates: User (role=contractor) + Contractor record (status=pending_review)
  Returns: user session + sends welcome email with PWA instructions

POST /api/auth/login
  Body: { email, password }
  Returns: user object with role (frontend uses role to redirect)
  Redirect logic: admin→/admin | client→/dashboard | contractor→/app

POST /api/auth/logout
  Destroys session

GET /api/auth/me
  Returns: current user + role-specific profile data
```

### New Pages to create:

#### `client/src/pages/auth/login.tsx`
```
DESIGN: Split screen — left side has animated Flyify brand graphic (GPS breadcrumb animation),
right side has the form.

- Email field
- Password field  
- [Sign In] button (full width, primary color, Orbitron font)
- "Forgot password?" link (placeholder)
- Divider: "New to Flyify?"
- [Create Business Account] → links to /register
- [Apply as Contractor] → links to /become-a-contractor

After login: redirect based on role
  admin → /admin
  client → /dashboard  
  contractor → /app
```

#### `client/src/pages/auth/register.tsx`
```
DESIGN: Same split screen as login

Client registration form:
- First Name + Last Name (side by side)
- Business Name
- Email
- Password + Confirm Password
- [Create Account] button
- "Already have an account?" → /login

After register → /dashboard
```

---

## PHASE C — UPGRADE EXISTING PAGES

### Upgrade `landing.tsx` — Add missing sections BELOW existing content

Keep all existing hero, video, and features sections exactly as-is.
ADD these sections after the existing features section:

```
SECTION: How It Works (3 steps with large numbers)
Step 1: "Draw Your Area" — client draws polygon on map, gets instant price
Step 2: "We Handle Delivery" — verified contractor GPS-tracks every flyer
Step 3: "See Proof + Results" — GPS report + QR scan analytics + SMS leads

SECTION: VS Competitors Table
Headers: Feature | Flyify | USPS EDDM | Valpak | Generic Distribution
Rows:
- GPS Proof of Delivery | ✅ | ❌ | ❌ | ❌
- QR Scan Analytics | ✅ | ❌ | ❌ | ❌  
- SMS/MMS Follow-Up | ✅ | ❌ | ❌ | ❌
- Custom Delivery Area | ✅ | Limited | ❌ | Limited
- Instant Price Calculator | ✅ | ❌ | ❌ | ❌
- Real-Time Dashboard | ✅ | ❌ | ❌ | ❌
- Recurring Campaigns | ✅ | Manual | Manual | ❌
Flyify column highlighted in primary blue.

SECTION: Coverage Area (Tampa Bay focus)
- Embedded Leaflet map (reuse existing react-leaflet setup)
- Show highlighted service zones: Tampa · Riverview · Brandon · Lithia · Wimauma · Gibsonton
- Text: "Launching in Tampa Bay, FL — expanding soon"

SECTION: Dual CTA split
- Left half (dark blue bg): "For Local Businesses" → [Start Your First Campaign]
- Right half (darker bg): "For Contractors" → [Earn Money Delivering] 
  Sub: "Set your schedule. Get paid per campaign."

Update footer:
- Add nav links: How It Works | Pricing | Become a Contractor | Login
- "© 2025 Flyify LLC · Tampa, FL"
```

### Upgrade `dashboard.tsx` — Connect to real data

Replace all hardcoded mock data with React Query hooks:
```typescript
// Fetch from /api/client/dashboard
const { data: stats } = useQuery({ queryKey: ['dashboard-stats'], queryFn: fetchDashboardStats });
const { data: campaigns } = useQuery({ queryKey: ['campaigns'], queryFn: fetchCampaigns });

// Stats cards should show: Active Campaigns | Total Homes Reached | QR Scans | Total Spent
// Campaigns table: real campaigns from DB with real status badges
// Add "No campaigns yet" empty state with [Create Your First Campaign] CTA
```

### Upgrade `create-campaign.tsx` — Expand from 3 to 5 steps

**Keep existing Step 1 (Details & Upload) and Step 2 (Map) UI exactly as-is.**

ADD to Step 1:
- Business Type dropdown (Restaurant | Real Estate | Gym/Fitness | Home Services | Retail | Healthcare | Church/Non-Profit | Political | Other)
- Flyer Type radio (Standard Flyer | Door Hanger)
- Target Type radio (Residential | Business | Both)
- Scheduled Date picker (min: 3 days from today)
- Recurring toggle → if on: frequency select (Weekly | Biweekly | Monthly)
- Print fulfillment toggle: "Need us to print your flyers? (+$X)"

ADD to Step 2 (Map):
- Make the polygon ACTUALLY INTERACTIVE using existing react-leaflet setup
- When polygon is drawn, POST to /api/campaigns/calculate-price with GeoJSON
- Update the Campaign Summary sidebar with real calculated values
- Add mode tabs: [Draw Polygon] [Draw Route]
- Keep CartoDB dark tile layer (already working)

ADD Step 3 (NEW) — QR & Landing Page:
```
Toggle: "Add QR code + landing page" 
Subtext: "Let people scan your flyer to claim an offer or book an appointment."

If toggled:
  Landing Page Builder (live preview on right):
  - Business Name field
  - Headline field (e.g., "Get 20% Off Your First Order")
  - Body text (textarea)
  - CTA Button Text
  - CTA URL or phone
  - Logo upload (optional)
  - Hero image upload (optional)
  
  SMS Follow-Up sub-section:
  Toggle: "Auto-text leads who fill out the form"
  If on:
    - Message text (160 char, show counter, {firstName} token supported)
    - Attach MMS image (optional coupon upload)
    - Number of messages: 1 / 2 / 3
    - TCPA compliance note (show as info banner, not dismissible)

Live Preview Panel (right side):
  Shows phone frame mockup with landing page preview
  Updates in real-time as fields are filled
```

RENAME existing Step 3 → Step 4 (Review & Pay):
- Keep existing pricing summary UI
- Add itemized add-on costs (QR: +$49, SMS: +$29/$59, Print: calculated)
- Connect to Stripe Elements for real payment
- After successful payment: update campaign status to "pending_assignment"
- Show success screen with confetti (use framer-motion) and "We'll assign a contractor soon"

ADD Step 5 — Confirmation (shown after payment):
- Campaign created confirmation
- Show campaign ID
- "What happens next" timeline:
  1. Admin assigns a contractor (within 24hrs)
  2. Contractor picks up flyers and delivers
  3. You receive GPS proof report
  4. QR analytics go live immediately
- [View My Campaigns] button

### Upgrade `contractor-app.tsx` — Convert mock to real PWA pages

Replace the phone-frame wrapper with actual routed PWA pages under `/app/*`.
The phone-frame mockup was a prototype — now build real mobile-first pages.

Create these pages:

#### `client/src/pages/contractor/ContractorLayout.tsx`
```
Mobile-first layout wrapper for all /app/* routes
- Bottom navigation bar (fixed): Home | Jobs | Active | Wallet | Profile
- Top bar: Flyify logo (small) + notification bell with badge
- Body content area (scrollable)
- Styled for 375px-430px, but works on desktop too
- Keep existing dark theme
```

#### `client/src/pages/contractor/ContractorHome.tsx` → `/app`
```
- Availability toggle (large, prominent, top of screen)
  POST /api/contractor/availability when toggled
- Earnings summary card (reuse existing card from prototype — it looks great)
  Show: Current Balance | This Month | Total Earned
- Recent jobs list (last 3 completed)
- [View All Jobs] button
- If no jobs: "No jobs yet. Toggle available to start receiving assignments."
```

#### `client/src/pages/contractor/ContractorJobs.tsx` → `/app/jobs`
```
Tabs: [Available] [My Jobs] [Completed]

AVAILABLE tab:
  Fetch from GET /api/contractor/jobs?status=available
  Each card (reuse existing job card design — it's good):
    - Campaign name + business type
    - Delivery area (neighborhood/city)
    - Homes count
    - 💵 Your earnings: $XXX
    - 📅 Date
    - [View Details →]
  Empty state: "No available jobs right now. Check back soon."

MY JOBS tab:
  Active/assigned campaigns for this contractor
  Each card shows status badge + [Open →] button

COMPLETED tab:
  History cards with campaign name + earnings + date + reliability score impact
```

#### `client/src/pages/contractor/ContractorJobDetail.tsx` → `/app/jobs/:id`
```
- Back button → /app/jobs
- Campaign name + status badge
- Map (Leaflet, read-only) showing delivery area polygon
- Details: homes | earnings | pickup location | timeline | admin notes
- If status = assigned (not started):
  [Accept Job ✓] [Decline ✗] buttons
  Accept: PUT /api/contractor/jobs/:id/accept
  Decline: PUT /api/contractor/jobs/:id/reject
- If status = accepted (not started):
  [▶ Start Campaign] button (large, green, full width)
  Note: "Starting will begin GPS tracking. Have your flyers ready."
  Start: POST /api/contractor/jobs/:id/start → navigates to /app/jobs/:id/active
```

#### `client/src/pages/contractor/ContractorActiveJob.tsx` → `/app/jobs/:id/active`
```
FULL SCREEN MAP (react-leaflet):
- Delivery area outlined in blue
- GPS breadcrumb trail drawing in real-time (green polyline, updates every 15s)
- Current position (pulsing blue dot)
- Dark CartoDB tile layer

TOP STATUS BAR (fixed, above map):
- [● LIVE] badge (red pulse)
- Duration counter (counting up from start)

BOTTOM SHEET (slides up from bottom, always visible):
- Campaign name
- Homes in area: X,XXX
- Elapsed time
- Current speed: X.X mph (from GPS)
- [⏸ PAUSE] [🏁 END CAMPAIGN] buttons

GPS TRACKING LOGIC:
```javascript
// useGPSTracking hook
// setInterval every 15 seconds:
navigator.geolocation.getCurrentPosition((pos) => {
  const point = {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    speed: pos.coords.speed ?? 0,
    timestamp: new Date().toISOString()
  };
  // Add to local path state (draws on map)
  // POST to /api/contractor/jobs/:id/gps-ping
}, { enableHighAccuracy: true });
```

PAUSE FLOW:
- Modal: "Pause campaign? Your location will be saved."
- On confirm: POST /api/contractor/jobs/:id/pause
- Shows paused screen with [Resume] button

END CAMPAIGN FLOW (multi-step modal):
Step 1: "Done distributing all flyers in this area?" → [Yes, End] [Cancel]
Step 2: Camera capture component for end photo (required)
  Use: <input type="file" accept="image/*" capture="environment" />
  Upload to Cloudinary, get URL
Step 3: Optional notes textarea
Step 4: POST /api/contractor/jobs/:id/end with { endPhotoUrl, notes }
Success screen: "Proof submitted! Admin reviews within 24 hours."
Show estimated earnings. [Back to Jobs]
```

#### `client/src/pages/contractor/ContractorWallet.tsx` → `/app/wallet`
```
Large balance card (reuse existing design from prototype):
- Current Balance: $XXX.XX
- This Month Earned: $XXX
- Total Ever Earned: $X,XXX

[Request Withdrawal] button

Withdrawal Flow (modal):
- Amount input (max = current balance, shows available)
- [Submit Request] → POST /api/contractor/wallet/withdraw
- Confirmation: "Request submitted. Admin will process within 2-3 business days."

Transaction History (scrollable list below):
Fetch GET /api/contractor/wallet/transactions
Each row: date | description | +/- amount (green credit, red debit)
Show campaign name for credit transactions
```

#### `client/src/pages/contractor/ContractorProfile.tsx` → `/app/profile`
```
- Avatar (upload)
- Name, email (read-only)
- City, State, ZIP (editable)
- Transport types (multi-select checkboxes, editable)
- Availability toggle
- Reliability Score: XX/100 with progress bar
  Tooltip: "Based on on-time completion, GPS coverage, and proof quality"
- Total Jobs Completed: XX
- [Save Changes] button
- [Logout] button (destructive style)
```

#### `client/src/pages/contractor/ContractorOnboarding.tsx` → `/app/onboarding`
```
Show this page when contractor is logged in but status = "pending_review" 
and documents not yet uploaded.

Multi-step flow (4 steps, progress bar):

Step 1: Welcome
"Complete your application to start earning with Flyify."
Show requirements list. [Get Started →]

Step 2: Upload ID
Two upload zones: "Front of ID" + "Back of ID"
Each: <input type="file" accept="image/*" capture="environment" />
Upload to Cloudinary on select, show thumbnail preview. [Next →]

Step 3: Tax Information
Toggle: Individual (SSN) | Business (EIN)
Single document upload zone for the relevant form.
Note: "Your information is encrypted and stored securely." [Next →]

Step 4: Insurance
Upload proof of insurance or a signed letter stating you will obtain it.
"Required: $100,000 general liability insurance" [Next →]

Step 5: Business Docs (optional)
LLC/Corp documents if applicable.
[Skip] [Upload & Submit Application]

Final: "Application submitted! We review within 24 hours and will notify you."
Shows status: Pending Review (with spinning clock icon)
```

---

## PHASE D — ADMIN DASHBOARD

Create all pages under `/admin` route. Admin sidebar similar to dashboard sidebar.

#### `client/src/pages/admin/AdminLayout.tsx`
```
Left sidebar (same style as DashboardSidebar):
- Overview
- Campaigns
- Contractors  
- Proof Review (show count badge if pending)
- Withdrawals (show count badge if pending)
- Users

Sidebar header: "FLYIFY ADMIN" in Orbitron, small warning badge "Admin"
Keep dark theme, same border/bg treatment as existing sidebar
```

#### `client/src/pages/admin/AdminDashboard.tsx` → `/admin`
```
Stats row (6 cards):
Fetch GET /api/admin/dashboard-stats
- Total Campaigns (all time)
- Pending Assignment (orange, action needed — clickable links to /admin/campaigns?filter=pending)
- In Progress (blue)
- Proof Awaiting Review (orange badge, clickable → /admin/proof-review)
- Pending Contractor Applications (orange badge, clickable → /admin/contractors?tab=pending)
- Pending Withdrawal Requests (yellow badge, clickable → /admin/withdrawals)
- Total Revenue (sum all paid campaigns, formatted as currency)

Activity Feed (right column, real-time via WebSocket):
Show last 20 system events:
- 🆕 New contractor application — [Name]
- 📋 Proof submitted — Campaign [name]
- 💳 Campaign paid — [Business] $X,XXX
- 💸 Withdrawal request — [Contractor] $XXX
- ✅ Campaign completed — [name]
Each item: icon | text | timestamp (time ago)
WebSocket connection to backend broadcasts events
```

#### `client/src/pages/admin/AdminCampaigns.tsx` → `/admin/campaigns`
```
Filter bar: All | Draft | Pending Assignment | Assigned | In Progress | Proof Submitted | Completed

Table columns:
Campaign Name | Client (business name) | Status badge | Est. Homes | Price | Contractor (or "Unassigned") | Date | Actions

Row actions:
- [View] → opens campaign detail
- [Assign] (only on pending_assignment rows) → opens assignment modal

Assignment Modal (when [Assign] clicked):
1. Shows campaign details summary
2. Contractor picker:
   - List of available approved contractors
   - Each row: Name | City | Transport | Reliability Score | Jobs Completed
   - [Select] button per row
3. After contractor selected, fill in:
   - Pickup location (text)
   - Pickup address (text)
   - Timeline / instructions (textarea)
   - Contractor earnings ($ input — suggest based on pricing)
   - Admin notes (optional)
4. [Send Assignment] button
   POST /api/admin/campaigns/:id/assign
   Triggers push notification to contractor
```

#### `client/src/pages/admin/AdminContractors.tsx` → `/admin/contractors`
```
Tabs: [All] [Pending Review] [Approved] [Rejected]

Default to "Pending Review" tab if there are pending contractors.

Table: Name | City | Transport Types | Status badge | Reliability | Jobs | Applied Date | Actions

[Review] button on each row → opens ContractorReviewModal:

ContractorReviewModal:
- Full contractor info (all submitted fields)
- Document links (view ID front/back, SSN doc, insurance, business docs)
  Each as: [View Document] button that opens in new tab
- Current status badge
- Admin Notes textarea (editable, saved on blur)
- Action buttons:
  [✓ Approve Contractor] — green, prominent
  [✗ Reject Contractor] — red
  [Suspend] — gray (only for approved contractors)

On Approve:
  PUT /api/admin/contractors/:id/approve
  System auto-creates wallet for contractor
  Fires email: "Your Flyify contractor application has been approved!"
  Fires in-app notification to contractor

On Reject:
  Shows textarea: "Reason for rejection (will be sent to contractor)"
  PUT /api/admin/contractors/:id/reject with reason
  Fires email with reason to contractor
```

#### `client/src/pages/admin/AdminProofReview.tsx` → `/admin/proof-review`
```
Header: "Proof Submissions" + count badge

List of all campaigns with status = proof_submitted
Each card:
- Campaign name + client business name
- Contractor name + reliability score
- Submission date
- Quick stats: GPS sessions | Start time | End time | Est. duration
- Start photo thumbnail + End photo thumbnail (side by side, clickable to expand)
- [Review in Detail →] button

Detail Review Page → `/admin/proof-review/:id`
Full screen layout:

LEFT PANEL — GPS Map:
  react-leaflet map with:
  - Delivery area polygon (blue outline)
  - Full GPS breadcrumb path drawn as polyline (green)
  - Start point (green marker) + End point (red marker)
  - Each GPS session as different shade if multi-day
  Dark CartoDB tile layer

RIGHT PANEL — Proof Data:
  Section 1: Sessions Summary
    Table: Day | Start Time | End Time | Duration | Avg Speed | Max Speed | Anomaly Flags
    Anomaly flags shown in orange (e.g., "Speed exceeded 8mph for 3 minutes at 2:34 PM")
    Note: anomalies are advisory, admin makes final call
  
  Section 2: Photos
    Grid: start photo(s) + end photo(s) + any additional
    Each full-size on click
  
  Section 3: Coverage Estimate
    "GPS path covers approximately X% of the defined delivery area"
  
  Section 4: Admin Actions
    Admin Notes textarea
    [✓ Approve Proof] — green, large
    [↩ Request More Proof] — outline button, requires note input
    
  On Approve:
    PUT /api/admin/proof/:id/approve
    Campaign status → completed
    Contractor wallet credited
    PDF report generated and sent to client
    Both contractor + client notified

  On Request More Proof:
    Campaign status → proof_rejected  
    Contractor notified with admin's note
    Contractor can resubmit
```

#### `client/src/pages/admin/AdminWithdrawals.tsx` → `/admin/withdrawals`
```
Header: "Withdrawal Requests" + pending count badge

Tabs: [Pending] [Approved] [Rejected]

Table: Contractor Name | Amount | Requested | Wallet Balance | Status | Actions

Each pending row:
[✓ Approve] [✗ Reject] buttons

Approve Confirmation Modal:
"Confirm you have paid $XXX to [Contractor Name] in cash or offline transfer."
[Confirm — I've Paid Them] button
On confirm: PUT /api/admin/withdrawals/:id/approve
  Wallet balance deducted, transaction logged, contractor notified

Reject Modal:
Reason textarea (required)
PUT /api/admin/withdrawals/:id/reject
```

---

## PHASE E — BACKEND API ROUTES

Create all routes in `server/routes/`:

### `server/routes/auth.ts`
All auth endpoints as specified in Phase B.

### `server/routes/client.ts`
```
GET /api/client/dashboard
  Returns: { stats: { activeCampaigns, totalHomes, totalScans, totalSpent }, recentCampaigns: [] }

POST /api/campaigns
  Body: campaign creation data
  Validates with zod
  Creates campaign in DB
  Returns: created campaign

GET /api/campaigns
  Returns: all campaigns for authenticated client
  
GET /api/campaigns/:id
  Returns: full campaign with assignment, GPS sessions, QR scans, leads, proof report
  
POST /api/campaigns/calculate-price
  Body: { geoJson, flyerType, campaignType, printOrdered, hasQR, hasSMS, smsDripCount }
  Logic:
    1. Calculate polygon area using turf.js (install: npm i @turf/turf)
    2. Look up zip code density for Tampa Bay area
    3. estimatedHomes = area * density
    4. flyersNeeded = Math.ceil(estimatedHomes * 1.1)
    5. baseCost = estimatedHomes * 0.50 (+ $0.10 for door hangers)
    6. Add print, QR, SMS costs
    7. Return { estimatedHomes, flyersNeeded, totalPriceCents, breakdown }

POST /api/campaigns/:id/pay
  Creates Stripe PaymentIntent
  On success: updates campaign status to pending_assignment
  Notifies admin via WebSocket + notification record

GET /api/campaigns/:id/analytics
  Returns: { scans: QRScan[], leads: Lead[], scansByDay: [], conversionRate }

GET /api/campaigns/:id/leads
  Returns: all leads for campaign
```

### `server/routes/admin.ts`
```
All admin routes with requireRole('admin') middleware:

GET /api/admin/dashboard-stats
  Counts: campaigns by status, contractors by status, pending withdrawals, total revenue

GET /api/admin/contractors?tab=pending|approved|all
POST /api/admin/contractors/:id/approve  → creates wallet record
POST /api/admin/contractors/:id/reject   → body: { reason }

GET /api/admin/campaigns?filter=pending_assignment|in_progress|all
POST /api/admin/campaigns/:id/assign
  Body: { contractorId, pickupLocation, pickupAddress, timeline, earningsCents, adminNotes }
  Creates assignment record
  Updates campaign status to assigned
  Creates notification for contractor
  Sends WebSocket event to admin feed

GET /api/admin/proof-submissions  (status = proof_submitted)
GET /api/admin/proof-review/:campaignId  (full data: GPS sessions, photos, coverage)
POST /api/admin/proof/:campaignId/approve
  Updates campaign status to completed
  Credits contractor wallet
  Creates transaction record
  Creates notification for both client and contractor
  Triggers PDF report generation (async)

POST /api/admin/proof/:campaignId/reject
  Body: { reason }
  Updates campaign status to proof_rejected
  Notifies contractor

GET /api/admin/withdrawals?status=pending|all
POST /api/admin/withdrawals/:id/approve
  Updates withdrawal status to approved
  Deducts from wallet balance
  Creates debit transaction record
  Notifies contractor

POST /api/admin/withdrawals/:id/reject
  Body: { reason }
  Notifies contractor
```

### `server/routes/contractor.ts`
```
All routes with requireRole('contractor') middleware:

GET /api/contractor/profile
PUT /api/contractor/profile  (city, zip, transportTypes, isAvailable)
POST /api/contractor/documents  (upload URLs to cloudinary, save to contractor record)
PUT /api/contractor/availability  body: { isAvailable: boolean }

GET /api/contractor/jobs  (campaigns assigned to this contractor, by status)
GET /api/contractor/jobs/:assignmentId  (full details)
PUT /api/contractor/jobs/:assignmentId/accept  → updates assignment acceptedAt
PUT /api/contractor/jobs/:assignmentId/reject  → updates rejectedAt, notifies admin

POST /api/contractor/jobs/:assignmentId/start
  Creates new GPSSession record with startTime = now
  Updates campaign status to in_progress
  Updates assignment startedAt
  Returns: { sessionId }

POST /api/contractor/jobs/:assignmentId/gps-ping
  Body: { lat, lng, speed, timestamp, sessionId }
  Appends to gpsSessions.pathCoords JSON array
  Runs speed anomaly check (> 8mph sustained = flag)
  Returns: 200 OK

POST /api/contractor/jobs/:assignmentId/pause
  Sets gpsSession endTime = now
  Updates campaign status to paused
  Returns: 200 OK

POST /api/contractor/jobs/:assignmentId/resume
  Creates new GPSSession (dayNumber += 1)
  Updates campaign status to in_progress
  Returns: { sessionId }

POST /api/contractor/jobs/:assignmentId/end
  Body: { endPhotoUrl, notes }
  Sets gpsSession endTime, endPhotoUrl
  Calculates session summary (avgSpeed, maxSpeed, anomalyFlags)
  Creates ProofReport record aggregating all sessions
  Updates campaign status to proof_submitted
  Notifies admin

GET /api/contractor/wallet
GET /api/contractor/wallet/transactions
POST /api/contractor/wallet/withdraw
  Body: { amountCents }
  Validates: amountCents <= wallet.balanceCents
  Creates withdrawal record (status=pending)
  Notifies admin
```

### `server/routes/public.ts`
```
GET /qr/:campaignId
  Logs QR scan (device, ip, timestamp)
  Redirects to /lp/:landingPageSlug

GET /api/lp/:slug
  Returns landing page data (no auth required)
  
POST /api/lp/:slug/submit
  Body: { firstName, phone, email?, optedInSms }
  Validates TCPA opt-in required
  Creates Lead record
  If optedInSms && campaign.hasSms: trigger Twilio SMS
  Notifies client via notification
  Returns: { success: true, message: "Thanks [firstName]!" }
```

### `server/routes/notifications.ts`
```
GET /api/notifications  (for current user)
PUT /api/notifications/:id/read
PUT /api/notifications/read-all
```

---

## PHASE F — PUBLIC LANDING PAGES

#### `client/src/pages/public/LandingPageView.tsx` → `/lp/:slug`
```
Mobile-optimized, no navbar/footer (standalone page)

Fetch campaign landing page data from GET /api/lp/:slug

Layout:
- Client logo (if uploaded, centered top)
- Hero image (full width, if uploaded) or gradient bg using accent color
- Headline (large, bold, from landingPageData.headline)
- Body text (from landingPageData.body)

LEAD CAPTURE FORM:
  First Name * (input)
  Phone Number * (input, tel type)
  Email (optional, input)
  Checkbox: "☑ I agree to receive text messages from [businessName]. 
    Message & data rates may apply. Reply STOP to opt out." *
  [CTA Button] (full width, accent color, from landingPageData.ctaText)
  
  On submit: POST /api/lp/:slug/submit
  
  After submit:
  - Replace form with thank you message
  - "Thanks [firstName]! [businessName] will be in touch shortly."
  - If client has ctaUrl: show [Visit Our Website] button

QR scan logging: on page load, POST /api/lp/:slug/scan with device info
```

#### `client/src/pages/public/BecomeContractor.tsx` → `/become-a-contractor`
```
Keep same dark theme as rest of site.

HERO:
"Deliver Flyers. Earn Cash. Set Your Schedule."
Sub: "Join Flyify's verified contractor network in Tampa Bay."
[Apply Now →] → scrolls to form

HOW IT WORKS (4 steps horizontal):
1. Apply below (2 min)  
2. Complete onboarding in the Flyify app
3. Get approved by our team
4. Accept jobs & get paid

EARNINGS HIGHLIGHT CARD:
"Earn $40–$120 per campaign"
"Most campaigns take 2–4 hours"
"Get paid to your wallet after each delivery"

REQUIREMENTS:
- 18 years or older
- Smartphone (Android or iOS)
- Reliable transportation to pickup location
- Ability to obtain $100,000 liability insurance (we help you find affordable options)
- Independent contractor (1099) status

APPLICATION FORM:
First Name * | Last Name *
Email * | Phone *
City * (select: Tampa | Riverview | Brandon | Lithia | Wimauma | Gibsonton | Other)
State: FL (read-only)
ZIP Code *
Transportation Types * (checkbox group):
  ☐ Walking ☐ Bicycle ☐ Scooter/Moped ☐ Motorcycle ☐ Car ☐ Van/Truck
How did you hear about us? (select)
☐ I agree to Flyify's Contractor Terms and Independent Contractor Agreement *
☐ I understand I am an independent contractor (1099), not an employee *

[Submit Application] button

On submit:
  POST /api/auth/register-contractor
  Success screen: 
  "Application received! Check your email for the Flyify app download link 
  to complete your onboarding."
  Shows what happens next timeline
```

---

## PHASE G — REAL-TIME NOTIFICATIONS (WebSocket)

```typescript
// server/websocket.ts
// Use existing 'ws' package (already in package.json)

// WebSocket server attached to Express HTTP server
// Each client connects and authenticates with their userId
// Map: userId → WebSocket connection

// Broadcast function: send notification to specific userId
export function sendToUser(userId: string, payload: NotificationPayload) {
  const ws = connections.get(userId);
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

// Client-side: 
// In NotificationBell component, maintain WebSocket connection
// On message: 
//   - Increment unread badge count
//   - Show Sonner toast notification
//   - Refresh notifications list
```

#### `client/src/components/shared/NotificationBell.tsx`
```
Bell icon with unread count badge (show only if > 0)
Click → dropdown showing last 5 notifications
Each: icon | title | body | time ago | link
[Mark all read] link at bottom
[View All →] link to /notifications page
```

---

## PHASE H — BECOME A CONTRACTOR PAGE ADDITIONS

#### `client/src/pages/public/HowItWorks.tsx` → `/how-it-works`
```
Full explainer page:
- Detailed 6-phase flow (matches FDD phases)
- FAQ accordion (use existing Accordion component from shadcn):
  Q: How is pricing calculated?
  Q: How do I know flyers were actually delivered?
  Q: What areas do you cover?
  Q: How long does a campaign take?
  Q: Can I see the GPS route after delivery?
  Q: How does the QR code work?
  Q: What is door hanger delivery?
  Q: How do recurring campaigns work?
  Q: What's included in the proof report?
  Q: Can I target businesses instead of homes?
```

---

## PHASE I — PWA MANIFEST & SERVICE WORKER

Create `client/public/manifest.json`:
```json
{
  "name": "Flyify Contractor",
  "short_name": "Flyify",
  "description": "GPS-verified flyer distribution — contractor app",
  "start_url": "/app",
  "display": "standalone",
  "background_color": "#080B14",
  "theme_color": "#2563eb",
  "orientation": "portrait-primary",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

Add to `client/index.html`:
```html
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#2563eb" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Flyify" />
<link rel="apple-touch-icon" href="/icons/icon-192.png" />
```

Create `client/public/sw.js` service worker:
```javascript
const CACHE_NAME = 'flyify-v1';
const STATIC_ASSETS = ['/', '/app', '/app/jobs', '/app/wallet', '/app/profile'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(STATIC_ASSETS)));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .catch(() => caches.match(e.request))
  );
});

// Push notifications
self.addEventListener('push', (e) => {
  const data = e.data?.json() ?? {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'Flyify', {
      body: data.body,
      icon: '/icons/icon-192.png',
      data: { link: data.link }
    })
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data?.link || '/app'));
});
```

Register service worker in `client/src/main.tsx`:
```typescript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js');
  });
}
```

---

## PHASE J — ROUTING UPDATE

Update `client/src/App.tsx` with all routes:

```typescript
// Public routes
/                          → LandingPage (existing)
/how-it-works              → HowItWorks
/become-a-contractor       → BecomeContractor
/login                     → Login
/register                  → Register
/lp/:slug                  → LandingPageView
/qr/:campaignId            → (backend redirect, no frontend page needed)

// Client routes (require auth + role=client)
/dashboard                 → DashboardPage (existing, upgraded)
/dashboard/campaigns       → CampaignsListPage
/dashboard/campaigns/new   → CreateCampaignPage (existing, upgraded to 5 steps)
/dashboard/campaigns/:id   → CampaignDetailPage
/dashboard/analytics       → AnalyticsPage
/dashboard/billing         → BillingPage
/dashboard/settings        → ClientSettingsPage

// Admin routes (require auth + role=admin)
/admin                     → AdminDashboard
/admin/campaigns           → AdminCampaigns
/admin/contractors         → AdminContractors
/admin/proof-review        → AdminProofReview
/admin/proof-review/:id    → AdminProofReviewDetail
/admin/withdrawals         → AdminWithdrawals
/admin/users               → AdminUsers

// Contractor PWA routes (require auth + role=contractor)
/app                       → ContractorHome (with ContractorLayout wrapper)
/app/onboarding            → ContractorOnboarding (if docs not uploaded)
/app/jobs                  → ContractorJobs
/app/jobs/:id              → ContractorJobDetail
/app/jobs/:id/active       → ContractorActiveJob
/app/wallet                → ContractorWallet
/app/profile               → ContractorProfile
/app/notifications         → ContractorNotifications
```

---

## PHASE K — SEED DATA

Create `server/seed.ts` — run with `npm run db:seed`:

```typescript
// Creates:
// 1. Admin user: admin@flyify.com / Admin123!
// 2. Demo client: demo@tampabaysushi.com / Demo123!
//    Client: Tampa Bay Sushi Co.
//    3 campaigns in various states:
//      - "Summer Roll Promo" — completed (full GPS, QR scans, leads, proof)
//      - "Grand Opening" — in_progress (assigned to contractor, GPS active)  
//      - "Back to School Special" — pending_assignment (paid, waiting contractor)
// 3. Demo contractor: marcos@flyify.com / Demo123!
//    Contractor: Marcos Rivera, Riverview FL, approved, reliability 94
//    Wallet: $240.00 balance, 8 completed jobs
// 4. Sample QR scans (50) and leads (12) for completed campaign
// 5. One pending withdrawal request from Marcos: $120
// All GPS sessions for completed campaign have realistic Tampa-area coordinates
```

---

## ENVIRONMENT SETUP

Create `.env` file (add to .gitignore):
```
DATABASE_URL=postgresql://...   (Replit PostgreSQL)
SESSION_SECRET=flyify_secret_change_in_production_xxxxx

# Add these as Replit Secrets, not in .env file:
GOOGLE_MAPS_API_KEY=       (optional for v1 — react-leaflet works without it)
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
SENDGRID_API_KEY=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
```

For SMS, Cloudinary, and Stripe: build the integration code but gracefully degrade if keys not present:
```typescript
if (!process.env.TWILIO_ACCOUNT_SID) {
  console.log('[SMS] Twilio not configured — skipping SMS send');
  return;
}
```

---

## FINAL NOTES FOR REPLIT AI

1. **Do not replace existing working pages** — upgrade and extend them only
2. **Keep all existing design tokens** — dark theme, Orbitron font, blue primary color (#2563eb), all CSS variables
3. **All money stored as cents** (integers) in DB — divide by 100 for display
4. **All new components** should match the existing glass-card aesthetic: `bg-card/50 backdrop-blur-sm border-white/5`
5. **Use Sonner** (already installed) for all toast notifications — success in green, error in red
6. **Use Framer Motion** for all page transitions and important UI animations — already installed and working
7. **Mobile-first for all /app/* routes** — these are the contractor PWA screens
8. **Every form uses react-hook-form + zod** — both already installed
9. **React Query for all API calls** — already installed, use for caching + refetching
10. **After building each phase, run the dev server and verify no TypeScript errors** before proceeding to next phase
```
