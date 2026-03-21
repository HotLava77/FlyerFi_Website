# Flyify Platform — Full Codebase Context for Claude

## STACK
- React 19 + Vite 7 + TypeScript + Tailwind CSS v4
- Express v5 + Passport.js (local strategy, session auth)
- PostgreSQL via Drizzle ORM
- Wouter (frontend routing), @tanstack/react-query, Framer Motion
- react-leaflet (maps), Recharts (charts), shadcn/ui (components)
- WebSocket (ws) for real-time notifications
- bcryptjs for password hashing, connect-pg-simple for session store

## DEMO ACCOUNTS (seeded in DB)
- Admin:      admin@flyify.com      / Admin123!
- Client:     demo@tampabaysushi.com / Demo123!
- Contractor: marcos@flyify.com      / Demo123!

## DESIGN SYSTEM
- Dark futuristic aesthetic, bg: #0a0e1a
- h1 color: #fefefd, h2 line1: #eeabf9 (purple glow), h2 line2: #708bfc (blue glow)
- Icons: #01b0f8, #4972e6, #25a7da
- Primary button: custom CSS classes (.button-container, .advertise-button, .corner, .button-inner-border)
- Glass cards: bg-card/50 backdrop-blur-sm border-white/5
- Font: Inter (extrabold for headings via @fontsource/inter)
- Money stored as cents (integers), divide by 100 to display

## GAP ANALYSIS — WHAT NEEDS BUILDING
### Stubs (need real data wired up):
1. `client/src/pages/dashboard.tsx` — hardcoded mock data, needs real /api/client/* calls
2. `client/src/pages/create-campaign.tsx` — form UI exists but doesn't POST to API, map defaults to San Francisco

### Missing entirely:
- Stripe Checkout (client pays for campaign) + Stripe Connect (contractor payouts)
- Real client dashboard stats from /api/client/dashboard-stats
- Working campaign creation form submitting to /api/client/campaigns
- PWA offline mode (sw.js is a stub)
- Camera/photo upload for contractor proof photos
- PWA install prompt (beforeinstallprompt handler)
- Gamification (reliability score badges, leaderboard)
- Price calculator (per home, based on delivery zone area)

---

## FILE: shared/schema.ts
```typescript
import { pgTable, text, integer, boolean, real, timestamp, json, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const roleEnum = pgEnum("role", ["client", "contractor", "admin"]);
export const contractorStatusEnum = pgEnum("contractor_status", ["pending_review", "approved", "rejected", "suspended"]);
export const campaignStatusEnum = pgEnum("campaign_status", ["draft", "pending_assignment", "assigned", "in_progress", "paused", "proof_submitted", "proof_rejected", "completed", "cancelled"]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", ["pending", "approved", "rejected"]);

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

export const clients = pgTable("clients", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  businessName: text("business_name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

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

export const assignments = pgTable("assignments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  status: text("status").default("assigned").notNull(),
  earningsCents: integer("earnings_cents").default(0).notNull(),
  timeline: text("timeline"),
  pickupLocation: text("pickup_location"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gpsSessions = pgTable("gps_sessions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  dayNumber: integer("day_number").notNull(),
  gpsPath: json("gps_path").$type<{ lat: number; lng: number; timestamp: string }[]>().default([]),
  totalDistanceMeters: real("total_distance_meters").default(0),
  flyers_delivered: integer("flyers_delivered").default(0),
});

export const proofReports = pgTable("proof_reports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  photoUrls: json("photo_urls").$type<string[]>().default([]),
  notes: text("notes"),
  adminReviewed: boolean("admin_reviewed").default(false),
  adminApproved: boolean("admin_approved"),
  adminNotes: text("admin_notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
});

export const qrScans = pgTable("qr_scans", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  scannedAt: timestamp("scanned_at").defaultNow().notNull(),
  deviceType: text("device_type"),
  ip: text("ip"),
});

export const leads = pgTable("leads", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  name: text("name"),
  phone: text("phone"),
  email: text("email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wallets = pgTable("wallets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id).unique(),
  balanceCents: integer("balance_cents").default(0).notNull(),
  totalEarnedCents: integer("total_earned_cents").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  type: text("type").notNull(),
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const withdrawals = pgTable("withdrawals", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  amountCents: integer("amount_cents").notNull(),
  status: withdrawalStatusEnum("status").default("pending").notNull(),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  processedAt: timestamp("processed_at"),
  adminNotes: text("admin_notes"),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull(),
  link: text("link"),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export const insertContractorSchema = createInsertSchema(contractors).omit({ id: true, createdAt: true });
export const insertCampaignSchema = createInsertSchema(campaigns).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAssignmentSchema = createInsertSchema(assignments).omit({ id: true, createdAt: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Contractor = typeof contractors.$inferSelect;
export type InsertContractor = z.infer<typeof insertContractorSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Assignment = typeof assignments.$inferSelect;
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type GpsSession = typeof gpsSessions.$inferSelect;
export type ProofReport = typeof proofReports.$inferSelect;
export type QrScan = typeof qrScans.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Wallet = typeof wallets.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export const registerClientSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  businessName: z.string().min(1),
});
export const registerContractorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
  city: z.string().min(1),
  state: z.string().default("FL"),
  zip: z.string().min(5),
  transportTypes: z.array(z.string()).default([]),
});
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
```

---

## FILE: server/auth.ts
```typescript
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import type { Express, Request, Response, NextFunction } from "express";

declare global {
  namespace Express {
    interface User {
      id: string; email: string; role: "client"|"contractor"|"admin";
      firstName: string; lastName: string;
    }
  }
}

export function setupAuth(app: Express) {
  const PgSession = connectPgSimple(session);
  app.use(session({
    store: new PgSession({ pool, tableName: "session", createTableIfMissing: true }),
    secret: process.env.SESSION_SECRET || "flyify-dev-secret",
    resave: false, saveUninitialized: false,
    cookie: { maxAge: 30*24*60*60*1000, httpOnly: true, secure: false, sameSite: "lax" },
  }));
  app.use(passport.initialize());
  app.use(passport.session());
  passport.use(new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
    try {
      const user = await storage.getUserByEmail(email);
      if (!user) return done(null, false, { message: "Invalid email or password" });
      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) return done(null, false, { message: "Invalid email or password" });
      return done(null, { id: user.id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName });
    } catch (err) { return done(err); }
  }));
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) return done(null, false);
      done(null, { id: user.id, email: user.email, role: user.role, firstName: user.firstName, lastName: user.lastName });
    } catch (err) { done(err); }
  });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Authentication required" });
}
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.isAuthenticated()) return res.status(401).json({ message: "Authentication required" });
    if (!roles.includes(req.user!.role)) return res.status(403).json({ message: "Insufficient permissions" });
    next();
  };
}
```

---

## FILE: server/db.ts
```typescript
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle(pool, { schema });
export { pool };
```

---

## FILE: server/routes.ts (KEY ENDPOINTS — condensed)
All routes are prefixed with /api

**Auth:**
- POST /api/auth/register-client
- POST /api/auth/register-contractor
- POST /api/auth/login
- POST /api/auth/logout
- GET  /api/auth/me  (returns user + client or contractor profile)

**Client routes (requireAuth + role=client):**
- GET  /api/client/dashboard-stats
- GET  /api/client/campaigns
- POST /api/client/campaigns
- GET  /api/client/campaigns/:id
- PUT  /api/client/campaigns/:id
- GET  /api/client/campaigns/:id/qr-scans
- GET  /api/client/campaigns/:id/leads
- POST /api/client/price-calculator

**Admin routes (requireRole("admin")):**
- GET  /api/admin/dashboard-stats
- GET  /api/admin/campaigns?filter=...
- POST /api/admin/campaigns/:id/assign
- GET  /api/admin/contractors?status=...
- PUT  /api/admin/contractors/:id/status
- GET  /api/admin/proof-reports
- POST /api/admin/proof-reports/:id/review
- GET  /api/admin/withdrawals?status=...
- POST /api/admin/withdrawals/:id/process

**Contractor routes (requireRole("contractor")):**
- GET  /api/contractor/profile
- PUT  /api/contractor/profile
- GET  /api/contractor/jobs
- GET  /api/contractor/jobs/:id
- POST /api/contractor/jobs/:id/accept
- POST /api/contractor/jobs/:id/gps-ping
- POST /api/contractor/jobs/:id/complete
- GET  /api/contractor/wallet
- GET  /api/contractor/wallet/transactions
- POST /api/contractor/wallet/withdraw

**Public:**
- GET  /api/lp/:slug           (QR landing page data)
- POST /api/lp/:slug/lead      (capture lead)
- POST /api/lp/:slug/scan      (log QR scan)

**Notifications:**
- GET  /api/notifications
- PUT  /api/notifications/:id/read
- PUT  /api/notifications/read-all

---

## FILE: server/storage.ts (IStorage interface — condensed)
```typescript
// All methods available on `storage` singleton:
getUser(id), getUserByEmail(email), createUser(data)
createClient(data), getClientByUserId(userId)
createContractor(data), getContractorByUserId(userId), getContractor(id),
  getContractors(status?), updateContractor(id, data)
createCampaign(data), getCampaign(id), getCampaignsByClientId(clientId),
  getCampaigns(status?), updateCampaign(id, data)
createAssignment(data), getAssignment(id), getAssignmentsByCampaignId(campaignId),
  getAssignmentsByContractorId(contractorId), updateAssignment(id, data)
createGpsSession(data), getGpsSession(id), getGpsSessionsByAssignmentId(assignmentId),
  updateGpsSession(id, data)
createProofReport(data), getProofReportByCampaignId(campaignId), updateProofReport(id, data)
createQrScan(data), getQrScansByCampaignId(campaignId)
createLead(data), getLeadsByCampaignId(campaignId)
createWallet(contractorId), getWalletByContractorId(contractorId), updateWallet(id, data)
createTransaction(data), getTransactionsByWalletId(walletId)
createWithdrawal(data), getWithdrawals(status?), updateWithdrawal(id, data)
createNotification(data), getNotificationsByUserId(userId),
  markNotificationRead(id), markAllNotificationsRead(userId)
getDashboardStats(clientId) // returns { activeCampaigns, totalHomes, totalScans, totalSpent }
getAdminDashboardStats()    // returns { totalCampaigns, pendingAssignment, inProgress, proofAwaitingReview, pendingContractors, pendingWithdrawals, totalRevenue }
```

---

## FILE: client/src/lib/auth.ts
```typescript
// useAuth() hook returns:
// { user, isLoading, isAuthenticated, login, registerClient, registerContractor, logout }
// user shape: { id, email, role, firstName, lastName, client?: { id, businessName }, contractor?: { id, status, city, isAvailable, reliabilityScore, totalJobsCompleted } }
// All mutations use fetch() with credentials:"include"
```

---

## FILE: client/src/App.tsx (ALL ROUTES)
```
/                        → LandingPage
/login                   → LoginPage
/register                → RegisterPage
/become-a-contractor     → BecomeContractor
/how-it-works            → HowItWorks
/lp/:slug                → LandingPageView (QR landing pages)
/dashboard               → DashboardPage (CLIENT — stub, needs real data)
/dashboard/create        → CreateCampaignPage (stub, needs API connection)
/app                     → ContractorHome
/app/jobs                → ContractorJobs
/app/jobs/:id            → ContractorJobDetail
/app/jobs/:id/active     → ContractorActiveJob (GPS tracking)
/app/wallet              → ContractorWallet
/app/profile             → ContractorProfile
/app/onboarding          → ContractorOnboarding
/admin                   → AdminDashboard
/admin/campaigns         → AdminCampaigns
/admin/contractors       → AdminContractors
/admin/proof-review      → AdminProofReview
/admin/withdrawals       → AdminWithdrawals
```

---

## FILE: client/src/pages/dashboard.tsx (STUB — needs real API)
Currently uses hardcoded mock data (fake stats, fake campaign table, "Welcome back, Alex").
Needs to call:
- GET /api/client/dashboard-stats → { activeCampaigns, totalHomes, totalScans, totalSpent }
- GET /api/client/campaigns → array of campaigns
Uses DashboardSidebar component, Recharts AreaChart.

---

## FILE: client/src/pages/create-campaign.tsx (STUB — needs API connection)
3-step wizard UI exists:
- Step 1: Campaign name, business type, flyer upload
- Step 2: Interactive Leaflet map (draw delivery polygon) — currently hardcoded San Francisco
- Step 3: Review & Pay (no Stripe yet)
Needs to: POST /api/client/campaigns with form data + geo polygon.
Map should default to Tampa Bay (lat: 27.9506, lng: -82.4572).

---

## FILE: client/src/index.css (KEY CUSTOM CLASSES)
```css
/* Hero button */
.button-container { position: relative; display: inline-block; }
.corner { position: absolute; width: 20px; height: 20px; pointer-events: none; }
.corner-tl { top:-2px; left:-2px; border-top:3px solid rgba(255,255,255,0.9); border-left:3px solid rgba(255,255,255,0.9); border-radius:12px 0 0 0; }
.corner-tr { top:-2px; right:-2px; border-top:3px solid rgba(255,255,255,0.8); border-right:3px solid rgba(255,255,255,0.8); border-radius:0 12px 0 0; }
.corner-bl { bottom:-2px; left:-2px; border-bottom:3px solid rgba(200,150,255,0.7); border-left:3px solid rgba(200,150,255,0.7); border-radius:0 0 0 12px; }
.corner-br { bottom:-2px; right:-2px; border-bottom:3px solid rgba(255,100,200,0.6); border-right:3px solid rgba(255,100,200,0.6); border-radius:0 0 12px 0; }
.button-inner-border { border-radius: 16px; padding: 3px; background: linear-gradient(135deg, rgba(255,255,255,0.3), rgba(120,80,255,0.4), rgba(255,50,180,0.3)); }
.advertise-button { background: linear-gradient(135deg, #1a0533 0%, #0d1a4a 50%, #0a0e1a 100%); border-radius: 14px; padding: 18px 48px; font-family: 'Inter', sans-serif; font-weight: 800; font-size: 1.1rem; color: #fefefd; letter-spacing: 0.04em; position: relative; overflow: hidden; animation: button-glow 3s ease-in-out infinite; }
/* Glass card */
.glass-card { background: rgba(15,23,42,0.6); backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; }
/* Glow button */
.btn-primary-glow { background: #2563eb; box-shadow: 0 0 20px rgba(37,99,235,0.4); }
/* CSS variables: --background: 225 43% 7% (#0a0e1a), --primary: 217 91% 60% (#3B82F6) */
```

---

## FILE: vite.config.ts (PATH ALIASES)
```typescript
// @/ → client/src/
// @shared/ → shared/
// Root: client/
// Build output: dist/public/
```

---

## WHAT TO BUILD NEXT (Priority Order):
1. **Client Dashboard** — wire up real API calls to /api/client/dashboard-stats and /api/client/campaigns. Replace mock data with real useQuery hooks.
2. **Campaign Creation** — connect form to POST /api/client/campaigns. Fix map to Tampa Bay. Add real price calculation ($0.68/home base rate).
3. **Stripe Integration** — add stripe npm package, create /api/client/campaigns/:id/checkout endpoint, handle webhook for paidAt. No Stripe in package.json yet.
4. **PWA Enhancements** — upgrade sw.js for offline caching, add install prompt component.
5. **Gamification** — reliability score badge on contractor profile, leaderboard page at /app/leaderboard.
