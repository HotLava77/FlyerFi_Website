# FlyerFi PWA Architecture

**Document:** PWA-ARCHITECTURE.md  
**Version:** 1.0  
**Date:** 2026-04-08  
**Stack:** React 19 + TypeScript, Vite, Express v5, PostgreSQL

---

## Table of Contents

1. [URLs & Entry Points](#1-urls--entry-points)
2. [PWA Pages & Routes](#2-pwa-pages--routes)
3. [Onboarding Flow](#3-onboarding-flow)
4. [Service Worker](#4-service-worker)
5. [Manifest](#5-manifest)
6. [Location Tracking](#6-location-tracking)
7. [Push Notifications](#7-push-notifications)
8. [Haptics & Sound](#8-haptics--sound)
9. [Offline Support](#9-offline-support)
10. [PWA Install Prompt](#10-pwa-install-prompt)
11. [Connection to Main App](#11-connection-to-main-app)
12. [What's Built vs What Needs Building](#12-whats-built-vs-what-needs-building)

---

## 1. URLs & Entry Points

| URL | Description | Auth Required |
|-----|-------------|---------------|
| `/hunt` | Public marketing/info page, links to map | None |
| `/resident` | Basic 2D map (Leaflet/Google Maps) | None |
| `/resident/3d` | **Main PWA — 3D Google Maps hunt experience** | None |

The **primary PWA entry point is `/resident/3d`**.

### How to Access

- Direct URL: `https://<domain>/resident/3d`
- Via PWA shortcuts → "Hunt Map" → `/hunt` → redirects to `/resident/3d`
- When installed as PWA, `start_url` is `/` (opens landing page, not the hunt)

> ⚠️ **Gap:** `start_url` in manifest.json is `/` instead of `/resident/3d`. A resident who installs the PWA opens the landing page, not the hunt. Should be `/resident/3d` for the resident PWA.

---

## 2. PWA Pages & Routes

### Resident-Specific Pages

| Page | File | Purpose |
|------|------|---------|
| `/resident` | `ResidentMap.tsx` | 2D fallback map — basic marker display, no game engine |
| `/resident/3d` | `ResidentMap3D.tsx` | Full 3D hunt PWA — Google Maps 3D, game engine, QR scan, rewards |

### Resident Onboarding

| Page | File | Purpose |
|------|------|---------|
| Inline overlay | `ResidentOnboarding.tsx` | First-launch intro card, shown inside `/resident/3d` |

> Note: The Onboarding is **not** a separate route. It renders as a full-screen overlay on top of `/resident/3d` and is controlled by localStorage.

### Other App Pages Accessible via PWA

Residents using the PWA can also navigate to:
- `/hunt` — scavenger hunt marketing page
- `/login`, `/register` — if they create an account

---

## 3. Onboarding Flow

### Architecture

The onboarding is a **single-screen inline overlay** component — not a multi-step wizard, not a separate route.

**File:** `client/src/pages/resident/ResidentOnboarding.tsx`

### Trigger Logic

```
localStorage key: ff_onboarding_complete
```

- If `ff_onboarding_complete === "1"` → **skip** onboarding, go straight to map
- If key is missing → **show** onboarding overlay on first launch

> ⚠️ **Gap:** The onboarding check is NOT currently wired into `ResidentMap3D.tsx`. `ResidentOnboarding.tsx` exists and accepts an `onComplete` callback, but there's no `import` or usage of it inside `ResidentMap3D.tsx`. It needs to be integrated.

### Onboarding Screen Contents

```
┌─────────────────────────────────┐
│ FLYERFI — "Your neighborhood.   │
│           Playable."            │
│                                 │
│ [Nearest Mission Card]          │
│   +30 🪙  Tampa Bay Sushi       │
│   🎁 Free Miso Soup with entree │
│   📍 240m away                  │
│                                 │
│ Step 1: Pick a mission          │
│ Step 2: Walk there              │
│ Step 3: Scan the flyer          │
│                                 │
│ [🗺️ Start Hunting]  ← CTA      │
│ [Skip intro]                    │
└─────────────────────────────────┘
```

### Dynamic Nearest Business Card

If GPS is available before onboarding is dismissed, the component receives `nearestBusiness` prop showing:
- Business name
- Coin reward
- Reward text (e.g. "Free Miso Soup")
- Dollar value (optional badge)
- Distance in meters/km

If no GPS data yet → shows generic "How it works" explanation card instead.

### Completion Flow

```
User taps "Start Hunting" or "Skip intro"
    → localStorage.setItem("ff_onboarding_complete", "1")
    → overlay fades out (300ms)
    → onComplete() callback fires
    → map becomes visible/interactive
```

### Props Interface

```typescript
interface Props {
  nearestBusiness?: {
    name: string;
    distanceM: number;
    rewardText: string;
    dollarValue?: string;
    coins: number;
  };
  onComplete: () => void;
}
```

---

## 4. Service Worker

**File:** `client/public/sw.js`  
**Registration:** `client/src/main.tsx` — registered globally on `window load` event

### Registration Code

```javascript
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered:', registration.scope);
        setInterval(() => registration.update(), 60 * 60 * 1000); // auto-update hourly
      });
  });
}
```

### Cache Strategy

| Cache Name | Contents | Strategy |
|------------|----------|----------|
| `flyify-v1.0.0-static` | `/`, `/index.html`, `/manifest.json`, `/favicon.png` | Cache-first |
| `flyify-v1.0.0-dynamic` | API responses, navigation, assets | Network-first, cache fallback |
| `flyify-v1.0.0-images` | All image assets | Cache-first, SVG fallback offline |

### Offline-Supported API Routes (Stale Cache Fallback)

```javascript
const OFFLINE_API_ROUTES = [
  '/api/contractor/profile',
  '/api/contractor/jobs',
  '/api/contractor/wallet',
  '/api/client/dashboard-stats',
  '/api/client/campaigns',
];
```

> ⚠️ **Gap:** `/api/businesses` is NOT in `OFFLINE_API_ROUTES`. Residents visiting `/resident/3d` offline will see no businesses on the map.

### Background Sync

GPS pings that fail while offline are stored in **IndexedDB** (`flyify-sync` database, `sync-queue` store) and replayed when connectivity returns via the `sync` event with tag `sync-gps-pings`.

### Push Notification Handler

```javascript
self.addEventListener('push', (event) => {
  const data = event.data?.json() || {};
  const options = {
    body: data.body || 'New notification',
    icon: '/favicon.png',
    badge: '/favicon.png',
    vibrate: [200, 100, 200],
    data: { url: data.url || '/' },
    actions: data.actions || [],
  };
  self.registration.showNotification(data.title || 'Flyify', options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  clients.openWindow(event.notification.data.url || '/');
});
```

### Version Management

Cache version: `flyify-v1.0.0` — old caches are deleted on `activate` if prefix matches `flyify-` but doesn't match current version strings.

---

## 5. Manifest

**File:** `client/public/manifest.json`  
**Linked in:** `client/index.html` via `<link rel="manifest" href="/manifest.json" />`

### Current Configuration

```json
{
  "name": "FlyerFi - GPS-Verified Flyer Distribution",
  "short_name": "FlyerFi",
  "start_url": "/",          ← ⚠️ Should be /resident/3d for residents
  "display": "standalone",
  "background_color": "#0a0e1a",
  "theme_color": "#0a0e1a",
  "orientation": "portrait-primary",
  "scope": "/",
  "icons": [
    { "src": "/favicon.png", "sizes": "192x192", "purpose": "any maskable" },
    { "src": "/favicon.png", "sizes": "512x512", "purpose": "any maskable" }
  ]
}
```

### App Shortcuts (Home Screen Long-Press)

| Shortcut | URL | Purpose |
|----------|-----|---------|
| Active Jobs | `/app/jobs` | Contractor jobs |
| Wallet | `/app/wallet` | Contractor earnings |
| Dashboard | `/dashboard` | Client dashboard |
| Hunt Map | `/hunt` | Resident hunt |

### Gaps in Manifest

| Issue | Impact | Fix |
|-------|--------|-----|
| `start_url: "/"` | Residents who install PWA land on marketing page | Change to `/resident/3d` or use role-based redirect |
| Icons are `favicon.png` for all sizes | Poor quality on high-DPI screens | Add proper 192×192 and 512×512 PNG icons |
| Single icon used for `192x192` AND `512x512` | Manifest spec violation (sizes must match actual file) | Create properly sized icons |
| Missing `screenshots` field | Reduced install prompt quality on Android | Add 2-3 app screenshots |
| Missing `lang` field | Browser may not know app language | Add `"lang": "en-US"` |

---

## 6. Location Tracking

### Architecture

Two separate systems run in parallel inside `ResidentMap3D.tsx`:

**System 1: One-time position on load**
```javascript
navigator.geolocation.getCurrentPosition(
  async ({ coords: { latitude: lat, longitude: lng } }) => {
    setUserPos({ lat, lng });
    await loadBiz(lat, lng);  // fetch businesses near this point
  },
  async () => {
    // GPS denied fallback → Tampa Bay default (27.9506, -82.4572)
    // or QA coordinates (27.854, -82.317) if env=qa
    setUserPos({ lat: 27.9506, lng: -82.4572 });
    await loadBiz();
  },
  { enableHighAccuracy: true, timeout: 8000 }
);
```

**System 2: Continuous position watch**

**File:** `client/src/hooks/useGeolocationWatch.ts`

```typescript
export function useGeolocationWatch({
  onPosition,
  minDistanceM = 8,  // ← only fires if moved ≥ 8m (battery optimization)
}: UseGeolocationWatchParams): void {
  // Uses navigator.geolocation.watchPosition
  // Haversine distance check between ticks
  // Only calls onPosition if device moved ≥ minDistanceM
}
```

### What the Watch Does in ResidentMap3D

```typescript
useGeolocationWatch({
  minDistanceM: 8,
  onPosition: useCallback(({ lat, lng }) => {
    setUserPos({ lat, lng });
    // recalculate distanceM for all businesses
    // update game model position → gameModel.dispatch(SET_USER_POSITION)
    // check proximity to chosen business → canScan calculation
    // update 3D map camera
  }, [...deps])
});
```

### Position Accuracy

- `enableHighAccuracy: true` — requests GPS (not WiFi triangulation)
- `maximumAge: 3000` — accepts cached GPS positions up to 3 seconds old
- `timeout: 8000` — gives up after 8 seconds
- Minimum 8m movement threshold prevents re-renders while standing still

### GPS Fallback Behavior

| Scenario | Behavior |
|----------|----------|
| GPS granted, found | Uses real coordinates |
| GPS denied | Falls back to Tampa Bay default (27.9506, -82.4572) |
| env=qa param | Falls back to QA coordinates (27.854, -82.317) |
| demo=1 param | QA coordinates + "Simulate Scan" button shown instead of QR scanner |

### Business Distance Calculation

```javascript
function haversineMeters(lat1, lng1, lat2, lng2): number {
  // Standard Haversine formula
  // Returns distance in meters between two GPS coordinates
}
```

Businesses are sorted by `distanceM` ascending. Nearest is auto-selected as the default mission card.

---

## 7. Push Notifications

### Status: **Partially Implemented — Not Fully Active**

Infrastructure is built but VAPID keys must be configured to activate.

### Hook

**File:** `client/src/hooks/usePushNotifications.ts`

```typescript
interface UsePushNotificationsReturn {
  subscribe: (deviceType: string) => Promise<boolean>;
  unsubscribe: () => Promise<boolean>;
  isSubscribed: boolean;
  isSupported: boolean;
}
```

### Subscribe Flow

```
1. Check browser support (serviceWorker + PushManager + Notification APIs)
2. Request Notification.requestPermission()
3. GET /api/push/vapid-public-key → get server's VAPID public key
4. navigator.serviceWorker.ready → get SW registration
5. registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })
6. POST /api/push/subscribe → send subscription object to server
7. Server stores in push_subscriptions table
```

### Server Routes

| Route | Auth | Purpose |
|-------|------|---------|
| `GET /api/push/vapid-public-key` | None | Returns VAPID public key for client subscription |
| `POST /api/push/subscribe` | None (optional auth) | Stores push subscription in DB |
| `POST /api/push/send` | Admin only | Sends push notification to all/specific subscribers |

### Database Table

```sql
push_subscriptions:
  id          serial PRIMARY KEY
  user_id     text (nullable — residents may not be logged in)
  device_type text ('contractor' | 'resident' | 'client')
  subscription jsonb (full WebPush subscription object)
  created_at  timestamp
```

### Send Notification (Admin)

```javascript
POST /api/push/send
{
  "title": "🎯 New Hunt Event!",
  "body": "Double coins at Tampa Bay Sushi for 2 hours!",
  "url": "/resident/3d",
  "device_type": "resident"  // optional filter
}
```

### Environment Variables Required

```
VAPID_PUBLIC_KEY=<your VAPID public key>
VAPID_PRIVATE_KEY=<your VAPID private key>
VAPID_EMAIL=mailto:admin@flyerfi.com
```

> ⚠️ **Gap:** `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` are NOT set in environment secrets. Push notifications will silently fail — `GET /api/push/vapid-public-key` returns `{ publicKey: "" }`. Generate keys with `npx web-push generate-vapid-keys` and add to secrets.

> ⚠️ **Gap:** `usePushNotifications` hook is implemented but NOT called from `ResidentMap3D.tsx` — residents are never prompted to subscribe to push notifications from inside the hunt.

---

## 8. Haptics & Sound

Both systems are implemented as hooks and actively used in `ResidentMap3D.tsx`.

### Haptics — `useHaptics.ts`

Wraps the browser's `navigator.vibrate()` API:

```typescript
haptics.success()      // scan success: [100, 30, 100]
haptics.error()        // scan error:   [300]
haptics.setComplete()  // set finished: [100, 50, 200, 50, 300]
haptics.tap()          // UI tap:       [20]
```

iOS Note: iOS Safari does not support `navigator.vibrate()` — calls are no-ops on iPhone.

### Sounds — `useRewardSounds.ts`

```typescript
sounds.play("reward")       // QR scan success chime
sounds.play("setComplete")  // Collected all businesses in set
sounds.play("coinBurst")    // Coin animation sound
```

Browser audio policy: sounds only play after a user gesture (tap). First scan tap triggers audio context unlock.

---

## 9. Offline Support

### Offline Indicator

**File:** `client/src/components/offline-indicator.tsx`

```
When offline:
┌──────────────────────────────┐
│  📡 You're offline           │  ← Fixed top center, pulsing red banner
└──────────────────────────────┘
```

Mounted globally in `App.tsx` — shows on ALL pages when internet drops.

### Offline Behavior by Feature

| Feature | Online | Offline |
|---------|--------|---------|
| View businesses on map | ✅ Loads fresh data | ❌ No cache — map shows empty |
| QR scan | ✅ Full flow | ❌ Network error returned |
| View rewards earned | ✅ | ❌ |
| Contractor jobs | ✅ | ✅ (cached in SW) |
| Client dashboard | ✅ | ✅ (cached in SW) |
| GPS tracking | ✅ | ✅ (GPS is local, not network) |
| GPS pings | ✅ Sent immediately | ✅ Queued in IndexedDB, synced on reconnect |

---

## 10. PWA Install Prompt

**File:** `client/src/components/pwa-install-prompt.tsx`  
**Mounted in:** `client/src/App.tsx` — global, shows on all pages

### Behavior

- Waits 5 seconds after page load before showing
- Respects 7-day dismissal cooldown (localStorage `pwa-prompt-dismissed`)
- Does NOT show if already installed (`display-mode: standalone` detected)
- Android/Chrome: triggers `beforeinstallprompt` → shows native install dialog
- iOS: shows manual instructions ("Tap Share → Add to Home Screen")

### Install Card UI

```
┌──────────────────────────────────┐
│ 📱 Install FlyerFi App      [✕] │
│                                  │
│ Add FlyerFi to your home screen  │
│ for quick access and offline      │
│ features.                         │
│                                  │
│ [Not Now]           [Install]    │
└──────────────────────────────────┘
```

---

## 11. Connection to Main App

### Shared Infrastructure

The resident PWA is **NOT** a separate app — it's routes inside the same React/Express monorepo:

```
Main App (React SPA)
├── / → Landing page
├── /dashboard → Client portal  
├── /app → Contractor portal
├── /admin → Admin portal
└── /resident/3d → Resident PWA ← Same bundle, same server
```

### Shared Services

| Service | Used by Resident PWA |
|---------|---------------------|
| PostgreSQL DB | ✅ `ff_businesses`, `ff_scans`, `ff_residents`, `ff_rewards`, `ff_sets`, `ff_events` |
| Push subscriptions | ✅ Stored in `push_subscriptions` with `device_type: 'resident'` |
| QR nonce validation | ✅ `/api/ff/scan` validates nonce, checks fraud |
| GPS sessions | ✅ `/api/gps-ping` stores GPS tracks |
| Service Worker | ✅ Same `sw.js` covers entire app |

### Data Flow

```
Resident opens /resident/3d
       ↓
GPS permission requested
       ↓
GET /api/businesses?lat=...&lng=...&radius=50000
  → returns businesses with setId, rarity, reward
       ↓
GET /api/ff/sets  → returns 4 active sets
GET /api/public/ff/events → returns active events
       ↓
useFlyerFiGameModel bootstrapped with live data
       ↓
Google Maps 3D renders with business markers
       ↓
User walks to business, QR scan triggered
       ↓
POST /api/ff/scan { nonce, device_id, lat, lng }
  → validates nonce
  → checks GPS proximity (if require_proximity = true)
  → fraud detection (duplicate scan, daily limit)
  → records ff_scan row
  → issues ff_reward with unique code
  → updates ff_resident coins + streak
  → returns { success, earned_coins, total_coins, reward }
       ↓
gameModel.dispatch(SCAN_SUCCESS)
       ↓
Reward animation → set progress → mission update
```

---

## 12. What's Built vs What Needs Building

### ✅ Fully Built

| Feature | Status | Notes |
|---------|--------|-------|
| Service Worker | ✅ | Caching, offline fallback, background sync |
| SW Registration | ✅ | Auto-registers on load, auto-updates hourly |
| Push notification infrastructure | ✅ | Routes, DB storage, SW handler all wired |
| Install prompt | ✅ | iOS + Android, 7-day cooldown, standalone detection |
| Offline indicator | ✅ | Global banner, real-time online/offline events |
| GPS one-time position | ✅ | On load with `getCurrentPosition` |
| GPS continuous watch | ✅ | `useGeolocationWatch` with 8m threshold |
| Haptic feedback | ✅ | Success, error, setComplete, tap patterns |
| Audio feedback | ✅ | Reward sounds, set complete sounds |
| QR scan engine | ✅ | `jsQR` library, camera access, frame processing |
| Fraud detection | ✅ | GPS proximity check, nonce expiry, daily limits |
| Background sync (GPS pings) | ✅ | IndexedDB queue, sync event handler |
| Game engine (Phase 1-4) | ✅ | State machine, mission panel, reward UI |
| Set system DB (Phase 5) | ✅ | `ff_sets` table, set_id/rarity columns, view |
| Live events DB (Phase 6) | ✅ | `ff_events` table, time-windowed API |
| `useFlyerFiGameModel` wired | ✅ | Bootstrapped in ResidentMap3D, SCAN_SUCCESS dispatched |

### ❌ Not Yet Built / Gaps

| Feature | Priority | What's Needed |
|---------|----------|---------------|
| **Onboarding not wired** | 🔴 High | `ResidentOnboarding` exists but is not imported/shown in `ResidentMap3D.tsx` |
| **VAPID keys not configured** | 🔴 High | Generate keys with `npx web-push generate-vapid-keys`, add `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` + `VAPID_EMAIL` to environment secrets |
| **Push subscription not triggered** | 🔴 High | `usePushNotifications` hook never called from resident UI — residents can't opt into notifications |
| **Manifest `start_url` wrong** | 🟡 Medium | Should be `/resident/3d`, currently `/` |
| **Manifest icons are placeholders** | 🟡 Medium | Single `favicon.png` used for all sizes — need proper 192px and 512px icons |
| **Businesses not cached offline** | 🟡 Medium | Add `/api/businesses` to `OFFLINE_API_ROUTES` in `sw.js` |
| **Resident auth / account system** | 🟡 Medium | Currently device-ID only — no login/profile for residents. Can't sync across devices |
| **Resident leaderboard page** | 🟡 Medium | No `/resident/leaderboard` route or UI — only admin-side view |
| **Set completion banner uses fake data** | 🟡 Medium | `setSize = Math.min(3, businesses.length)` — hardcoded, doesn't use real set sizes from DB |
| **Events seed data** | 🟢 Low | `ff_events` table is empty — no live events to display |
| **Mission card uses game model partially** | 🟢 Low | `missionPanel`, `rewardUI` from `useFlyerFiGameModel` not yet replacing the existing mission card UI |
| **App shortcuts should include resident hunt** | 🟢 Low | PWA shortcut says `url: "/hunt"` but should go to `/resident/3d` |
| **No wake lock** | 🟢 Low | Screen can sleep during active hunt — use `navigator.wakeLock.request('screen')` |
| **No account linking** | 🟢 Low | Residents scanned as `device_id` — coins/rewards lost if they clear storage |

---

## File Reference

| File | Purpose |
|------|---------|
| `client/public/manifest.json` | PWA manifest — name, icons, start_url, shortcuts |
| `client/public/sw.js` | Service worker — caching, offline, push, background sync |
| `client/src/main.tsx` | SW registration on app load |
| `client/src/pages/resident/ResidentMap3D.tsx` | Main resident PWA page (56 KB, 1504 lines) |
| `client/src/pages/resident/ResidentMap.tsx` | Fallback 2D map |
| `client/src/pages/resident/ResidentOnboarding.tsx` | First-launch onboarding overlay |
| `client/src/hooks/useGeolocationWatch.ts` | Continuous GPS with 8m threshold |
| `client/src/hooks/usePushNotifications.ts` | Subscribe/unsubscribe push notifications |
| `client/src/hooks/useHaptics.ts` | Vibration patterns |
| `client/src/hooks/useRewardSounds.ts` | Audio feedback |
| `client/src/hooks/useVisibilityState.ts` | Page visibility (pause on background) |
| `client/src/hooks/useReturnToApp.ts` | Callback when user returns to app |
| `client/src/components/pwa-install-prompt.tsx` | "Add to Home Screen" prompt (iOS + Android) |
| `client/src/components/offline-indicator.tsx` | Red offline banner |
| `client/src/game/useFlyerFiGameModel.ts` | Game engine hook (Phase 6) |
| `client/src/game/gameState.ts` | Game state reducer |
| `client/src/game/gameUtils.ts` | Mission/set/reward calculation logic |
| `client/src/game/types.ts` | TypeScript types for game engine |
| `client/src/services/runtimeApi.ts` | Fetch businesses/sets/events with retry+fallback |
| `client/src/hooks/useRuntimeGameData.ts` | React hook wrapping runtimeApi |

---

*End of PWA-ARCHITECTURE.md — FlyerFi v1.0*
