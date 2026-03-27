# FlyerFi — Replit Implementation Handoff
## Complete specification for a developer to implement in Replit

---

## WHAT THIS IS

FlyerFi is a real-world engagement platform. Residents explore their city,
scan QR codes at local businesses, and earn rewards. Businesses pay for
verified local foot traffic. This document tells a developer EXACTLY what
to build.

---

## THE 4 SEPARATE APPS

| App | Who uses it | URL | Status |
|-----|------------|-----|--------|
| **Resident PWA** | Your wife, neighbors, residents | app.flyerfi.app | NEEDS BUILDING |
| **Admin Dashboard** | You (owner) | admin.flyerfi.app | HTML prototype ready |
| **Business Portal** | Parian Pool, Publix, etc. | biz.flyerfi.app | NEEDS BUILDING |
| **FlyerFi Marketing Site** | Public / signups | flyerfi.app | Exists on Replit |

> ⚠️ The Hunt game prototype (flyerfi-prod.html) is the Resident PWA logic.
> It must be rebuilt as a proper React PWA — NOT linked from the marketing site.
> Residents register via the marketing site, then get a link to app.flyerfi.app.

---

## TECH STACK (recommended for Replit)

```
Frontend:  React + Vite (Replit supports this natively)
Backend:   Node.js + Express  
Database:  Supabase (free tier, Postgres + Auth + Realtime)
Maps:      Leaflet.js (free, no API key needed)
QR Scan:   BarcodeDetector API + jsQR fallback
Hosting:   Replit Deployments (or Vercel for frontend)
```

---

## REPLIT PROJECT STRUCTURE

```
flyerfi/
├── client/                    ← React frontend (Vite)
│   ├── src/
│   │   ├── apps/
│   │   │   ├── resident/      ← Resident PWA (the map game)
│   │   │   ├── admin/         ← Admin dashboard
│   │   │   └── business/      ← Business client portal
│   │   ├── components/        ← Shared UI components
│   │   └── lib/
│   │       ├── supabase.js    ← DB client
│   │       ├── scanner.js     ← QR camera logic
│   │       └── gps.js         ← Location utilities
├── server/                    ← Node.js + Express API
│   ├── routes/
│   │   ├── scan.js            ← POST /api/scan/validate
│   │   ├── businesses.js      ← GET  /api/businesses
│   │   ├── rewards.js         ← POST /api/rewards/issue
│   │   └── admin.js           ← Admin-only endpoints
│   └── middleware/
│       ├── auth.js            ← JWT verification
│       └── rateLimit.js       ← Fraud prevention
├── supabase/
│   └── schema.sql             ← Database schema (below)
├── prototype/                 ← Your HTML files (reference only)
│   ├── flyerfi-prod.html      ← Resident PWA prototype
│   ├── flyerfi-admin.html     ← Admin dashboard prototype
│   └── flyerfi-qr-flyers.html ← Printable QR codes
└── README.md                  ← This file
```

---

## DATABASE SCHEMA (Supabase / Postgres)

```sql
-- BUSINESSES
CREATE TABLE businesses (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  icon        TEXT DEFAULT '🏪',
  address     TEXT NOT NULL,
  lat         DOUBLE PRECISION NOT NULL,
  lng         DOUBLE PRECISION NOT NULL,
  reward_text TEXT NOT NULL,
  hours       TEXT,
  category    TEXT DEFAULT 'any',   -- cafe, food, bar, any
  coins       INT DEFAULT 10,
  -- Admin-controlled campaign rules
  scans_per_day     INT DEFAULT 1,
  reward_type       TEXT DEFAULT 'first',  -- first, every, points
  require_proximity BOOLEAN DEFAULT true,
  prox_radius_m     INT DEFAULT 80,
  daily_budget_usd  DECIMAL(8,2) DEFAULT 50.00,
  is_active   BOOLEAN DEFAULT true,
  env         TEXT DEFAULT 'prod',  -- prod, qa, both
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- QR NONCES (rotating, server-generated)
CREATE TABLE qr_nonces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID REFERENCES businesses(id),
  nonce       TEXT NOT NULL UNIQUE,  -- random token
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  expires_at  TIMESTAMPTZ NOT NULL,  -- NOW() + 24 hours
  is_used     BOOLEAN DEFAULT false
);
CREATE INDEX ON qr_nonces(nonce);
CREATE INDEX ON qr_nonces(business_id);

-- RESIDENTS (registered users)
CREATE TABLE residents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id   TEXT NOT NULL UNIQUE,  -- generated on first app open
  email       TEXT,                  -- optional, for prize notifications
  coins       INT DEFAULT 0,
  streak      INT DEFAULT 0,
  last_active TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON residents(device_id);

-- SCANS (every scan attempt logged)
CREATE TABLE scans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID REFERENCES residents(id),
  business_id UUID REFERENCES businesses(id),
  nonce_id    UUID REFERENCES qr_nonces(id),
  device_id   TEXT NOT NULL,
  lat         DOUBLE PRECISION,  -- where they scanned from
  lng         DOUBLE PRECISION,
  distance_m  DOUBLE PRECISION,  -- distance from business at scan time
  earned_coins INT DEFAULT 0,
  reward_issued BOOLEAN DEFAULT false,
  fraud_blocked BOOLEAN DEFAULT false,
  fraud_reason  TEXT,             -- 'daily_limit', 'proximity', 'nonce_expired'
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON scans(resident_id, business_id, created_at);

-- REWARDS (issued promo codes)
CREATE TABLE rewards (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id     UUID REFERENCES scans(id),
  resident_id UUID REFERENCES residents(id),
  business_id UUID REFERENCES businesses(id),
  code        TEXT NOT NULL UNIQUE,  -- FLY-XXXXXXXX
  reward_text TEXT NOT NULL,
  is_redeemed BOOLEAN DEFAULT false,
  redeemed_at TIMESTAMPTZ,
  expires_at  TIMESTAMPTZ,           -- 24 hours from issue
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX ON rewards(code);

-- SET PROGRESS
CREATE TABLE set_progress (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resident_id UUID REFERENCES residents(id),
  set_id      TEXT NOT NULL,         -- morning, lunch, mainst, weekly
  count       INT DEFAULT 0,
  completed   BOOLEAN DEFAULT false,
  week_start  DATE,                  -- for weekly sets
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(resident_id, set_id, week_start)
);
```

---

## API ENDPOINTS

### POST /api/scan/validate
The most important endpoint. Called when resident scans a QR code.

```javascript
// REQUEST
{
  nonce:      "QA-TEST-HOME-2024",  // from QR code
  device_id:  "dev_abc123",
  lat:        27.7742,
  lng:        -82.3368,
  env:        "qa"                  // or "prod"
}

// RESPONSE — success
{
  success:      true,
  earned_coins: 25,
  reward: {
    code:       "FLY-A4B8C2D1",
    text:       "Free Coffee (any size)",
    business:   "Your House",
    expires_at: "2024-03-27T06:00:00Z"
  },
  set_progress: { morning: 2, weekly: 5 }
}

// RESPONSE — blocked
{
  success: false,
  reason:  "daily_limit",    // or "proximity", "nonce_expired", "fraud"
  message: "Already redeemed today. Resets at midnight."
}
```

### Server validation logic:
```javascript
// server/routes/scan.js
async function validateScan(req, res) {
  const { nonce, device_id, lat, lng, env } = req.body;

  // 1. Look up nonce
  const qr = await db.qr_nonces.findOne({ nonce, env });
  if (!qr || qr.expires_at < new Date()) {
    return res.json({ success: false, reason: 'nonce_expired' });
  }

  // 2. Get business
  const biz = await db.businesses.findOne({ id: qr.business_id });

  // 3. Check proximity
  const distance = getDistanceMeters([lat, lng], [biz.lat, biz.lng]);
  if (biz.require_proximity && distance > biz.prox_radius_m) {
    return res.json({ success: false, reason: 'proximity', distance_m: distance });
  }

  // 4. Check daily scan limit
  const today = new Date().toISOString().split('T')[0];
  const todayScans = await db.scans.count({
    device_id, business_id: biz.id,
    created_at: { gte: today + 'T00:00:00Z' }
  });
  if (todayScans >= biz.scans_per_day) {
    return res.json({ success: false, reason: 'daily_limit' });
  }

  // 5. Issue reward
  const canReward = biz.reward_type === 'every' || todayScans === 0;
  const code = canReward ? 'FLY-' + randomBytes(8).toString('hex').toUpperCase() : null;
  const coins = canReward ? biz.coins : Math.round(biz.coins * 0.2);

  // 6. Record scan
  await db.scans.create({ device_id, business_id: biz.id, nonce_id: qr.id,
    lat, lng, distance_m: distance, earned_coins: coins, reward_issued: canReward });

  // 7. Mark nonce used
  await db.qr_nonces.update({ id: qr.id }, { is_used: true });

  return res.json({
    success: true,
    earned_coins: coins,
    reward: canReward ? { code, text: biz.reward_text, business: biz.name } : null
  });
}
```

### GET /api/businesses
```javascript
// Returns businesses near the user's location
// ?lat=27.7742&lng=-82.3368&radius=500&env=qa
```

### POST /api/qr/generate
```javascript
// Admin only. Generates new rotating nonce for a business.
// Called by cron job every 24 hours.
```

### POST /api/rewards/redeem
```javascript
// Business staff scans reward code at register
// { code: "FLY-A4B8C2D1", business_id: "parian" }
```

---

## RESIDENT PWA — KEY REQUIREMENTS

The `flyerfi-prod.html` file contains the full game logic.
A developer should port it to React with these additions:

### 1. Registration flow (NEW — not in prototype)
```
Landing page (flyerfi.app)
  ↓ "Get Started" button
Register screen
  → Enter email (optional, for prizes)
  → Allow location
  → Allow camera
  → Device ID generated + stored
  ↓
Map loads (app.flyerfi.app)
```

### 2. QR Scanner (replace simulate button)
```javascript
// Already built in flyerfi-prod.html as startScanner()
// Uses BarcodeDetector + jsQR fallback
// On detection → POST /api/scan/validate
```

### 3. Environment config
```javascript
// .env.production
VITE_API_URL=https://api.flyerfi.app/v1
VITE_ENV=prod

// .env.qa
VITE_API_URL=https://qa-api.flyerfi.app/v1
VITE_ENV=qa
```

### 4. PWA manifest (installable on phone)
```json
{
  "name": "FlyerFi",
  "short_name": "FlyerFi",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#07080e",
  "theme_color": "#3b82f6",
  "icons": [{ "src": "/icon-192.png", "sizes": "192x192" }]
}
```

---

## ADMIN DASHBOARD — KEY REQUIREMENTS

The `flyerfi-admin.html` file is the complete UI prototype.
Port to React with real Supabase queries.

### Features needed:
- [x] Dashboard with live scan stats
- [x] Business management (add/edit/toggle)
- [x] Campaign rules per business (scansPerDay, rewardType, proxRequired)
- [x] QR code management + rotation
- [x] Live activity feed (use Supabase Realtime)
- [x] Resident list
- [x] Reward tracking
- [x] QA / Production environment switcher
- [x] Global fraud settings

### Supabase Realtime for live feed:
```javascript
supabase
  .channel('scans')
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'scans' },
    payload => updateLiveFeed(payload.new))
  .subscribe()
```

---

## BUSINESS PORTAL (future)

Each business gets login at biz.flyerfi.app
They can see:
- Today's scans at their location
- Rewards issued + redeemed
- Campaign settings (limited — no fraud bypass)
- Redeem reward codes (staff scans at register)

---

## QR CODE SYSTEM

### QA Testing (right now)
Fixed URLs in the printed flyers:
```
https://flyerfi.app/scan/home/QA-TEST-HOME-2024
https://flyerfi.app/scan/parian/QA-TEST-PARIAN-2024
```

### Production
Server generates rotating nonces every 24h:
```javascript
// Cron job — runs at midnight
async function rotateNonces() {
  const businesses = await db.businesses.findAll({ is_active: true });
  for (const biz of businesses) {
    const nonce = crypto.randomBytes(16).toString('hex');
    await db.qr_nonces.create({
      business_id: biz.id,
      nonce,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000)
    });
    // Generate QR SVG and store in Supabase Storage
  }
}
```

Physical flyers get replaced when nonces rotate.
Alternative: digital displays (iPad at counter) that update automatically.

---

## IMPORTANT: WHAT NOT TO DO

❌ Do NOT link the resident PWA from the FlyerFi marketing homepage
❌ Do NOT put admin controls in the resident app UI
❌ Do NOT use static QR codes in production
❌ Do NOT store device_id without user consent disclosure
❌ Do NOT show "Simulate Scan" button in production builds
❌ Do NOT allow proximity bypass in production builds

✅ DO use environment variables for all API URLs
✅ DO validate every scan server-side (never trust the client)
✅ DO rotate QR nonces daily
✅ DO log every scan attempt (even failed/fraudulent)
✅ DO keep QA and prod databases completely separate

---

## QA TEST PLAN (for wife to run)

1. Open app.flyerfi.app on phone
2. Allow location + camera
3. Walk to front door of 10456 Apollo Manor Cir
4. Open FlyerFi app → tap "Your House" pin
5. Scan the QR code posted on the door
6. ✅ Expect: flash → confetti → coin number → reward code slides up
7. Check admin dashboard → should see scan appear in Live Activity
8. Try scanning again same day → ✅ Expect: "Already redeemed today" message
9. Walk to The Parian Pool → scan QR there
10. ✅ Expect: second scan works, different reward

---

## FILES TO GIVE REPLIT DEVELOPER

1. `flyerfi-prod.html`     — Resident PWA prototype (source of truth for game logic)
2. `flyerfi-admin.html`    — Admin dashboard prototype (source of truth for admin UI)
3. `flyerfi-qr-flyers.html`— Printable QR codes for QA testing
4. This document           — Full architecture spec

---

## ESTIMATED BUILD TIME

| Task | Hours |
|------|-------|
| Supabase schema + seed data | 2h |
| Node.js API (scan validate, businesses, rewards) | 4h |
| Resident PWA (port prototype to React + real API) | 6h |
| Admin dashboard (port to React + Supabase Realtime) | 4h |
| QR nonce rotation cron job | 1h |
| PWA manifest + install prompt | 1h |
| QA environment setup | 1h |
| **Total** | **~19h** |

---

*FlyerFi · Built for Riverview FL · Version 1.0 QA*
*Contact: [your email] for questions*
