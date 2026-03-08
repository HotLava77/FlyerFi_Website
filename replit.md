# Flyify / FlyerFi

GPS-verified, scan-tracked flyer marketing platform built with React + TypeScript + Express.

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

### Shared
- `shared/schema.ts` - Drizzle schema (users, clients, contractors, campaigns, assignments, GPS sessions, proof reports, QR scans, leads, wallets, transactions, withdrawals, notifications) + Zod validation schemas

### Frontend
- `client/src/App.tsx` - Route definitions
- `client/src/lib/auth.ts` - useAuth hook (login, register, logout mutations)
- `client/src/pages/landing.tsx` - Marketing homepage
- `client/src/pages/auth/` - Login + Register pages
- `client/src/pages/admin/` - Admin dashboard (campaigns, contractors, proof review, withdrawals)
- `client/src/pages/contractor/` - Contractor PWA (home, jobs, active tracking, wallet, profile, onboarding)
- `client/src/pages/public/` - BecomeContractor, HowItWorks, LandingPageView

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
- Admin: admin@flyify.com / Admin123!
- Client: demo@tampabaysushi.com / Demo123!
- Contractor: marcos@flyify.com / Demo123!

## Money Convention
All monetary values stored as cents (integers) in DB, divided by 100 for display.
