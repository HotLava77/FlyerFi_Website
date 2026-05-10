# FlyerFi

GPS-verified, scan-tracked flyer marketing platform built with React + TypeScript + Express.

## FlyerFi Resident Platform — Phase 6 (Production Hardened)

### New Directories
- `client/src/game/` — Full game state reducer, selectors, types, persistence, reward phase timeline, game model hook
- `client/src/services/` — Hardened service layer: storage adapter, retry w/ backoff, logger, analytics tracker, runtime API, scan API
- `client/src/liveops/` — LiveOps engine: admin types/validators/defaults, event selectors, runtime data fetching
- `client/src/hooks/` — Game-specific hooks: GPS watch (8m threshold), stable RAF (pauses when hidden), visibility state, runtime data, marker projection, haptics, sounds, mission camera
- `client/src/api-contracts/` — Typed API contracts for liveops runtime
- `client/src/components/flyerfi/` — Modular UI: MissionCard, TopHUD, CategoryRail, RewardEffects, ScanModal, RewardResultModal, MissionStatusPill, MapMarkerOverlay, MissionArrivalBanner, TargetPulseRing, MarkerBeam

### Key Phase 6 Improvements
- Game logic extracted from page into `useFlyerFiGameModel` reducer
- Storage never throws (quota errors swallowed gracefully)
- Scanner has 20s timeout + active guard (no double-open)
- GPS fires only when player moves ≥8m (not every tick)
- RAF loop pauses when app is backgrounded (`useVisibilityState`)
- All game events tracked via `analytics.ts` (swap console → sendBeacon)
- Retry with exponential backoff on all API calls
- Explicit error states with Retry button (no blank screens)
- Invariant guards (`safeNumber`, `safeArray`) throughout game logic

## Gamification System (Phase 5)

### New Pages
- `/hunt` - Public Scavenger Hunt (residents scan flyer QR codes to earn points + win prizes)
- `/dashboard/compete` - Client Compete page (achievement badges + business leaderboard)
- `/admin/gamification` - Admin Gamification Dashboard (contractor, client, resident stats)

### New DB Tables (8)
`client_achievements`, `client_leaderboard`, `hunt_participants`, `hunt_scans`, `hunt_prizes`, `hunt_redemptions`, `challenges`, `challenge_participants`

### New Components
- `client/src/components/AchievementPopup.tsx` - Animated achievement unlock modal with tier colors and confetti

### API Endpoints Added
- `POST/GET /api/public/hunt/*` - Join, leaderboard, prizes, progress, scan (public/no auth)
- `GET /api/client/achievements` - Client's earned badges
- `GET /api/client/leaderboard` - Business leaderboard by ROI
- `GET /api/client/gamification-stats` - Client's campaign stats + rank
- `GET /api/admin/gamification/stats` - All platform gamification stats
- `GET /api/admin/gamification/contractor-leaderboard` - Contractor rankings
- `GET /api/admin/gamification/client-leaderboard` - Client/business rankings
- `GET /api/admin/gamification/resident-leaderboard` - Scavenger hunt rankings

## Architecture

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Backend**: Express v5 + Passport.js (session auth) + Drizzle ORM
- **Database**: PostgreSQL via Replit DB
- **UI**: shadcn/ui (Radix) + Framer Motion + Recharts
- **Routing**: wouter (frontend), Express (backend)
- **State**: @tanstack/react-query for server state
- **Maps**: react-leaflet with CartoDB dark tiles
- **Real-time**: WebSocket (ws) for notifications

## Key Files

### Backend
- `server/index.ts` - Express server entry point
- `server/routes.ts` - All API routes (auth, client, admin, contractor, public)
- `server/auth.ts` - Passport.js local strategy + session config + role middleware
- `server/storage.ts` - DatabaseStorage class (Drizzle ORM CRUD)
- `server/db.ts` - PostgreSQL connection pool
- `server/websocket.ts` - WebSocket server for real-time notifications
- `server/seed.ts` - Seed script (run with `npx tsx server/seed.ts`)

### Backend Services
- `server/stripe.ts` - Stripe Connect for contractor ACH payouts
- `server/sms.ts` - Twilio SMS/MMS campaigns + webhook
- `server/email.ts` - Nodemailer transactional emails (gracefully disabled when SMTP not set)

### Shared
- `shared/schema.ts` - Drizzle schema: users, clients, contractors, campaigns, assignments, GPS sessions, proof reports, QR scans, leads, wallets, transactions, withdrawals, notifications, achievements, leaderboard, streaks, contractor_ratings + Zod schemas

### Frontend
- `client/src/App.tsx` - Route definitions
- `client/src/lib/auth.ts` - useAuth hook
- `client/src/pages/landing.tsx` - Marketing homepage
- `client/src/pages/auth/` - Login + Register
- `client/src/pages/admin/` - Admin: dashboard, campaigns, contractors, proof review, withdrawals, analytics
- `client/src/pages/contractor/` - Contractor PWA: home, jobs, active GPS tracking, leaderboard, wallet, profile, onboarding
- `client/src/pages/client/` - Campaign analytics with QR charts, leads, device breakdown, star ratings
- `client/src/pages/public/` - BecomeContractor, HowItWorks, LandingPageView
- `client/src/components/` - PWA install prompt, offline indicator, SMS modal, proof upload
- `client/public/sw.js` - Production service worker (smart caching + offline + background sync)
- `client/public/manifest.json` - PWA manifest with shortcuts

## Phase 4 Features (Complete)
- **Gamification**: Achievements, leaderboard (daily/weekly/monthly/all-time), streaks with bonus multiplier, contractor ratings (1-5 stars)
- **Campaign Analytics**: Hourly QR scan activity, device breakdown pie chart, leads table, conversion rate
- **Admin Analytics**: Monthly revenue chart, campaign status distribution, top contractors ranking
- **Bulk Operations**: Multi-campaign approve/cancel/assign, multi-contractor approve/reject/suspend
- **Email Notifications**: Contractor approved/rejected, job assigned, proof rejected, withdrawal processed (requires SMTP env vars)

## Environment Secrets Needed
- `STRIPE_SECRET_KEY` — Stripe Connect ACH payouts
- `TWILIO_ACCOUNT_SID` + `TWILIO_AUTH_TOKEN` + `TWILIO_PHONE_NUMBER` — SMS/MMS campaigns
- `SMTP_HOST` + `SMTP_PORT` + `SMTP_USER` + `SMTP_PASS` + `SMTP_FROM` — Email notifications

## Design System
- Font: Inter (extrabold for headers)
- Color palette: h1=#fefefd, purple=#eeabf9, blue=#708bfc
- Icons: #01b0f8, #4972e6, #25a7da
- Dark theme with glass card aesthetic (bg-card/50 backdrop-blur-sm border-white/5)
- Primary: #2563eb (blue)

## User Roles
- **Client**: Business owners creating flyer campaigns
- **Contractor**: Delivery personnel with GPS tracking
- **Admin**: Platform management (assign campaigns, review proof, manage withdrawals)

## Demo Accounts (seeded)
- Admin: admin@flyerfi.com / Admin123!
- Client: demo@tampabaysushi.com / FlyerFi2026!
- Contractor: marcos@flyerfi.com / Demo123!

## Money Convention
All monetary values stored as cents (integers) in DB, divided by 100 for display.
