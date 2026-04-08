# FlyerFi QA Test Plan

**Document:** QA-TEST-PLAN.md  
**Version:** 1.0  
**Date:** 2026-04-08  
**Platform:** FlyerFi — GPS-verified flyer marketing platform  
**Stack:** React 19 + TypeScript + Tailwind v4, Express v5, PostgreSQL/Drizzle ORM

---

## Table of Contents

1. [Admin Portal Tests](#1-admin-portal-tests)
   - 1.1 [Admin Dashboard (`/admin`)](#11-admin-dashboard-admin)
   - 1.2 [Admin Campaigns (`/admin/campaigns`)](#12-admin-campaigns-admincampaigns)
   - 1.3 [Admin Campaigns Advanced Search (`/admin/campaigns/search`)](#13-admin-campaigns-advanced-search-admincampaignssearch)
   - 1.4 [Admin Contractors (`/admin/contractors`)](#14-admin-contractors-admincontractors)
   - 1.5 [Admin Proof Review (`/admin/proof-review`)](#15-admin-proof-review-adminproof-review)
   - 1.6 [Admin Withdrawals (`/admin/withdrawals`)](#16-admin-withdrawals-adminwithdrawals)
   - 1.7 [Admin Analytics (`/admin/analytics`)](#17-admin-analytics-adminanalytics)
   - 1.8 [Admin Gamification (`/admin/gamification`)](#18-admin-gamification-admingamification)
   - 1.9 [Admin Scan Dashboard (`/admin/scan`)](#19-admin-scan-dashboard-adminscan)
   - 1.10 [Admin Scan Businesses (`/admin/scan/businesses`)](#110-admin-scan-businesses-adminscan-businesses)
   - 1.11 [Admin Scan Residents (`/admin/scan/residents`)](#111-admin-scan-residents-adminscandresidents)
   - 1.12 [Admin Scan Rewards (`/admin/scan/rewards`)](#112-admin-scan-rewards-adminscanrewards)
   - 1.13 [Admin Scan Events (`/admin/scan/events`)](#113-admin-scan-events-adminscanevenets)
2. [Client Dashboard Tests](#2-client-dashboard-tests)
   - 2.1 [Client Dashboard (`/dashboard`)](#21-client-dashboard-dashboard)
   - 2.2 [Create Campaign (`/dashboard/create`)](#22-create-campaign-dashboardcreate)
   - 2.3 [Campaign Analytics (`/dashboard/campaigns/:id/analytics`)](#23-campaign-analytics-dashboardcampaignsidanalytics)
   - 2.4 [Campaign Templates (`/dashboard/templates`)](#24-campaign-templates-dashboardtemplates)
   - 2.5 [Client Compete (`/dashboard/compete`)](#25-client-compete-dashboardcompete)
3. [Contractor App Tests](#3-contractor-app-tests)
   - 3.1 [Contractor Home (`/app`)](#31-contractor-home-app)
   - 3.2 [Contractor Jobs (`/app/jobs`)](#32-contractor-jobs-appjobs)
   - 3.3 [Contractor Job Detail (`/app/jobs/:id`)](#33-contractor-job-detail-appjobsid)
   - 3.4 [Contractor Active Job (`/app/jobs/:id/active`)](#34-contractor-active-job-appjobsidactive)
   - 3.5 [Contractor Wallet (`/app/wallet`)](#35-contractor-wallet-appwallet)
   - 3.6 [Contractor Profile (`/app/profile`)](#36-contractor-profile-appprofile)
   - 3.7 [Contractor Onboarding (`/app/onboarding`)](#37-contractor-onboarding-apponboarding)
   - 3.8 [Contractor Leaderboard (`/app/leaderboard`)](#38-contractor-leaderboard-appleaderboard)
4. [Resident Map Tests](#4-resident-map-tests)
   - 4.1 [Resident Map (`/resident`)](#41-resident-map-resident)
   - 4.2 [Resident Map 3D (`/resident/3d`)](#42-resident-map-3d-resident3d)
5. [Public & Gamification Tests](#5-public--gamification-tests)
   - 5.1 [Landing Page (`/`)](#51-landing-page-)
   - 5.2 [Scavenger Hunt (`/hunt`)](#52-scavenger-hunt-hunt)
   - 5.3 [Become a Contractor (`/become-a-contractor`)](#53-become-a-contractor-become-a-contractor)
   - 5.4 [How It Works (`/how-it-works`)](#54-how-it-works-how-it-works)
   - 5.5 [Landing Page Views (`/lp/:slug`)](#55-landing-page-views-lpslug)
6. [Authentication Tests](#6-authentication-tests)
   - 6.1 [Login (`/login`)](#61-login-login)
   - 6.2 [Register (`/register`)](#62-register-register)
7. [Cross-Cutting Concerns](#7-cross-cutting-concerns)
8. [Database Table Map](#8-database-table-map)
9. [Known Issues & Regression Tests](#9-known-issues--regression-tests)
10. [Performance Benchmarks](#10-performance-benchmarks)
11. [Cross-Browser Requirements](#11-cross-browser-requirements)

---

## Version & Test Tracking

| Field | Value |
|-------|-------|
| Tested By | |
| Test Date | |
| Build / Commit | |
| Environment | `development` / `staging` / `production` |
| Browser | |
| Device | |

---

## Test Accounts

| Role | Email | Password | Notes |
|------|-------|----------|-------|
| Admin | *(set in DB)* | *(admin password)* | role = `admin` |
| Client | `demo@tampabaysushi.com` | `FlyerFi2026!` | Tampa Bay Sushi Co. |
| Client | `bill_lew@yahoo.com` | *(original)* | Test1 LLC |
| Contractor | *(create via /register)* | | role = `contractor` |
| Resident | *(create via /resident)* | | PWA user |

---

## 1. Admin Portal Tests

> **Access requirement:** Must be logged in as `role = 'admin'`. All /admin/* routes return 403 for other roles.

### 1.1 Admin Dashboard (`/admin`)

**Purpose:** Central metrics hub — active campaigns, contractor counts, revenue, system health.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Total Campaigns stat | Display | Shows live count from DB | Load page, verify number matches DB | [ ] |
| Active Contractors stat | Display | Shows contractors with active campaigns | Cross-check with /admin/contractors | [ ] |
| Revenue metric | Display | Money displayed in dollars (value stored as cents) | Verify cents÷100 conversion | [ ] |
| Sidebar nav links | Links | Each nav item routes to correct page | Click each link, verify URL + content | [ ] |
| Notification Bell | Icon/Badge | Shows unread count, click opens list | Trigger a notification, check badge | [ ] |
| Sign Out button | Button | Logs out and redirects to `/login` | Click, verify session cleared | [ ] |

**Functionality Tests:**
- [ ] Dashboard stats load without errors
- [ ] Metrics update on page refresh
- [ ] Empty state shows if no data exists
- [ ] Loading skeleton shown during data fetch

**Routing Tests:**
- [ ] Loads at `/admin`
- [ ] Sidebar links route correctly to all sub-pages
- [ ] Back button returns to previous page

**Security Tests:**
- [ ] Unauthenticated → redirected to `/login`
- [ ] Client role → 403 response
- [ ] Contractor role → 403 response
- [ ] API `/api/admin/dashboard-stats` returns 403 for non-admins

**Database Mapping:**
- Tables: `users`, `campaigns`, `contractors`, `qr_scans`, `leads`
- Read: campaign counts by status, contractor active count, scan totals
- Write: none

**Device-Specific Tests:**

Desktop (1920×1080, 1366×768):
- [ ] Sidebar fixed left, content scrolls right
- [ ] Stat cards in grid layout
- [ ] All metrics visible without scroll

Tablet (1024×768):
- [ ] Sidebar collapses or scrolls
- [ ] Stat cards stack or 2-column
- [ ] Touch targets ≥ 44px

Mobile (375×667):
- [ ] Full-width layout
- [ ] Sidebar accessible via hamburger or bottom nav
- [ ] Cards stack vertically

---

### 1.2 Admin Campaigns (`/admin/campaigns`)

**Purpose:** View and manage all campaigns across all clients — approve, reject, assign contractors.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Campaigns table | Table | Lists all campaigns paginated | Load page, verify rows match DB | [ ] |
| Status filter | Dropdown | Filters table by status | Select each status, check results | [ ] |
| Search input | Input | Filters by campaign name/client | Type name, verify filtered results | [ ] |
| Approve button | Button | Changes status to `approved` | Click approve on pending campaign | [ ] |
| Reject button | Button | Changes status to `rejected` | Click reject, check status change | [ ] |
| Assign Contractor | Select/Button | Links contractor to campaign | Select contractor and save | [ ] |
| Campaign detail link | Link | Opens campaign detail view | Click row/link, verify navigation | [ ] |

**Functionality Tests:**
- [ ] Pagination works (next/prev page)
- [ ] Status changes reflect immediately
- [ ] Contractor assignment persists on refresh
- [ ] Empty state shows "No campaigns found"
- [ ] Loading state shown during fetch

**Security Tests:**
- [ ] Only `admin` role can approve/reject
- [ ] Client cannot access `/admin/campaigns`
- [ ] `PUT /api/admin/campaigns/:id` requires admin role

**Database Mapping:**
- Tables: `campaigns`, `clients`, `contractors`, `users`
- Read: all campaigns with client + contractor joins
- Write: status updates, contractor assignments

**Device-Specific Tests:**

Desktop:
- [ ] Table horizontal scroll for many columns
- [ ] Hover states on rows

Tablet:
- [ ] Table scrolls horizontally
- [ ] Buttons accessible

Mobile:
- [ ] Cards view instead of table (if implemented)
- [ ] Action buttons tap-friendly

---

### 1.3 Admin Campaigns Advanced Search (`/admin/campaigns/search`)

**Purpose:** Advanced filtering and search across campaigns with multiple parameters.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Multi-filter form | Form | Filters by date range, status, client, contractor | Set filters, verify results | [ ] |
| Search results | Table/List | Shows filtered campaigns | Verify matching campaigns shown | [ ] |
| Clear filters | Button | Resets all filters | Click clear, verify all results return | [ ] |
| Export results | Button | Downloads CSV (if implemented) | Click export, verify download | [ ] |

**Routing Tests:**
- [ ] Loads at `/admin/campaigns/search`
- [ ] Filter params sync to URL query string
- [ ] Back button preserves filter state

**Database Mapping:**
- Tables: `campaigns`, `clients`, `contractors`
- Read: filtered queries with dynamic WHERE clauses

---

### 1.4 Admin Contractors (`/admin/contractors`)

**Purpose:** Manage all contractors — view stats, reliability scores, active status, payout history.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Contractors table | Table | Lists all contractors with stats | Load page, verify count | [ ] |
| Reliability score | Display | Shows % per contractor | Verify 0–100 range | [ ] |
| Active status toggle | Toggle | Shows is_available state | Check matches DB value | [ ] |
| Contractor detail | Link | Opens contractor profile detail | Click, verify info loads | [ ] |
| Approve contractor | Button | Changes verified status | Click, verify DB update | [ ] |
| Suspend contractor | Button | Prevents contractor from taking jobs | Click, verify status change | [ ] |

**Functionality Tests:**
- [ ] Sorting by name, score, jobs completed works
- [ ] Filter by active/inactive status works
- [ ] Contractor stats are accurate vs DB

**Security Tests:**
- [ ] Only admin can view contractor PII
- [ ] `GET /api/admin/contractors` requires admin role

**Database Mapping:**
- Tables: `contractors`, `users`, `campaigns`, `qr_scans`
- Read: contractor list with job counts, scan counts, reliability scores
- Write: status updates, verification

---

### 1.5 Admin Proof Review (`/admin/proof-review`)

**Purpose:** Review photo proof submissions from contractors completing delivery jobs.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Proof queue | List | Shows pending proof submissions | Load page, verify count | [ ] |
| Proof photo | Image | Displays uploaded proof image | Verify image loads from storage | [ ] |
| Approve proof | Button | Marks job complete, triggers payout | Click approve, check campaign status | [ ] |
| Reject proof | Button | Sends back for resubmission | Click reject, check notification sent | [ ] |
| GPS coordinates | Display | Shows lat/lng where photo was taken | Verify within campaign area | [ ] |
| Campaign info | Display | Shows related campaign details | Verify campaign name/client match | [ ] |

**Functionality Tests:**
- [ ] Proof photos load correctly
- [ ] Approval triggers contractor wallet update
- [ ] Rejection sends notification to contractor
- [ ] Queue updates after action (no stale entries)

**Database Mapping:**
- Tables: `campaigns`, `contractors`, `payments`
- Read: campaigns with status = proof_submitted
- Write: status update to completed/rejected, payment creation

---

### 1.6 Admin Withdrawals (`/admin/withdrawals`)

**Purpose:** Process and review contractor withdrawal requests.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Withdrawal queue | Table | Lists pending withdrawal requests | Load page, verify pending items | [ ] |
| Contractor info | Display | Shows requesting contractor details | Verify name, email, amount | [ ] |
| Approve withdrawal | Button | Processes payment and updates balance | Click approve, check balance deducted | [ ] |
| Reject withdrawal | Button | Returns funds, notifies contractor | Click reject, verify balance unchanged | [ ] |
| Amount display | Display | Shows amount in dollars (cents in DB) | Verify cents/100 conversion correct | [ ] |

**Security Tests:**
- [ ] Only admin can approve withdrawals
- [ ] `POST /api/admin/withdrawals/:id/approve` requires admin role

**Database Mapping:**
- Tables: `payments`, `contractors`, `users`
- Read: pending withdrawals
- Write: status updates, balance adjustments

---

### 1.7 Admin Analytics (`/admin/analytics`)

**Purpose:** Platform-wide analytics — campaign performance, scan heatmaps, ROI data.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Scan volume chart | Chart | Shows QR scans over time | Load and verify chart renders | [ ] |
| Campaign ROI | Metric | Shows avg ROI across campaigns | Verify calculation | [ ] |
| Top campaigns | Table | Lists best-performing campaigns | Verify sorted by metric | [ ] |
| Date range picker | Filter | Filters analytics by date | Select range, verify data changes | [ ] |
| Export data | Button | Downloads analytics CSV | Click, verify file downloads | [ ] |

**Database Mapping:**
- Tables: `campaigns`, `qr_scans`, `leads`
- Read: aggregated scan counts, lead counts, date-grouped queries

---

### 1.8 Admin Gamification (`/admin/gamification`)

**Purpose:** Monitor and manage gamification — contractor/client/resident leaderboards, badge system, engagement stats.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Contractors stat card | Card | Active count, achievements, avg, streak | Verify numbers from DB | [ ] |
| Clients stat card | Card | Active clients, engagement rate | Verify calculated engagement % | [ ] |
| Scavenger Hunt card | Card | Participants, scans, prizes | Verify from hunt tables | [ ] |
| Progress bars | Visual | Reflect % rates accurately | Check % matches stat calculations | [ ] |
| Contractor Leaderboard tab | Tab | Shows top contractors by jobs | Click tab, verify list renders | [ ] |
| Client Leaderboard tab | Tab | Shows top clients by score | Click tab, verify list renders | [ ] |
| Scavenger Hunt tab | Tab | Shows top residents by points | Click tab, verify list renders | [ ] |
| Achievements tab | Tab | Shows badge system overview | Click tab, verify badge grid | [ ] |
| Leaderboard rows | List items | Medal icons, tier pills, progress bars | Verify rank 1-3 get gold/silver/bronze | [ ] |
| Sidebar nav links | Links | Dashboard/Users/Campaigns/Gamification/Settings | Click each, verify correct route | [ ] |
| System Status indicator | Badge | Shows pulsing green dot | Verify animation runs | [ ] |
| Mockup fallback data | Display | Shows mock data when API empty | Verify 8 contractors when no real data | [ ] |

**Functionality Tests:**
- [ ] All 4 tabs switch content correctly
- [ ] Tab active state highlights correctly
- [ ] Progress bars animate on load
- [ ] Hover states on leaderboard rows work (slide right + colored accent)
- [ ] Fallback mock data loads when API returns empty
- [ ] Medal emoji shows for ranks 1/2/3 (🥇🥈🥉), number for rank 4+

**Routing Tests (Sidebar):**
- [ ] Dashboard → `/admin`
- [ ] Users → `/admin/contractors`
- [ ] Campaigns → `/admin/campaigns`
- [ ] Gamification → `/admin/gamification` (active state highlighted)
- [ ] Settings → `/admin`

**Security Tests:**
- [ ] `GET /api/admin/gamification/stats` requires admin role
- [ ] `GET /api/admin/gamification/contractor-leaderboard` requires admin role
- [ ] `GET /api/admin/gamification/client-leaderboard` requires admin role
- [ ] `GET /api/admin/gamification/resident-leaderboard` requires admin role
- [ ] Non-admin → fallback mock data displayed (not a blank 403 screen)

**Database Mapping:**
- Tables: `users`, `contractors`, `clients`, `campaigns`, `qr_scans`, `leads`, `hunt_participants`, `hunt_scans`
- Read: aggregated stats, leaderboard ordered by score DESC
- Write: none (read-only admin view)

**Device-Specific Tests:**

Desktop (1920×1080):
- [ ] Sidebar fixed at 240px, main content fills remaining width
- [ ] 3-column stat card grid
- [ ] Leaderboard full-width, progress bars visible
- [ ] Ambient orb effects render
- [ ] Tab bar all tabs visible in one row

Tablet (1024×768):
- [ ] Stat cards wrap to single column if needed
- [ ] Sidebar scrollable
- [ ] Tab buttons horizontally scrollable if overflow

Mobile (375×667):
- [ ] Sidebar collapses (page is desktop-oriented, note if not mobile-optimized)
- [ ] Stat cards stack vertically
- [ ] Tab buttons wrap or scroll

---

### 1.9 Admin Scan Dashboard (`/admin/scan`)

**Purpose:** FlyerFi resident scan platform overview — total scans, active QR locations, reward redemptions.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Total scans metric | Display | Shows all-time scan count | Verify against `hunt_scans` table | [ ] |
| Active locations | Display | Count of QR code locations | Verify against businesses table | [ ] |
| Recent scans feed | List | Latest scan events | Verify recency ordering | [ ] |
| Navigation to sub-sections | Links | Businesses/Residents/Rewards/Events | Click each, verify route | [ ] |

**Database Mapping:**
- Tables: `hunt_scans`, `hunt_participants`, `hunt_stamp_boards`

---

### 1.10 Admin Scan Businesses (`/admin/scan/businesses`)

**Purpose:** Manage QR code business locations — add, edit, deactivate scan points.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Business list | Table | All registered scan locations | Verify count and names | [ ] |
| Add business | Button/Form | Creates new scan location | Fill form, submit, verify in list | [ ] |
| Edit business | Button/Form | Updates location details | Edit name/coords, save, verify | [ ] |
| Deactivate | Toggle | Removes from active hunt | Toggle, verify resident map updates | [ ] |
| QR code display | Display | Shows QR for each location | Verify QR generates and displays | [ ] |
| GPS coordinates | Input | Lat/lng for scan location | Enter coords, verify map pin | [ ] |

---

### 1.11 Admin Scan Residents (`/admin/scan/residents`)

**Purpose:** View resident hunt participants — points, stamps, activity history.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Residents table | Table | All hunt participants | Verify total count | [ ] |
| Point totals | Display | Shows each resident's points | Verify matches hunt_scans data | [ ] |
| Stamp count | Display | Number of stamps collected | Verify board completion | [ ] |
| Activity history | List | Recent scans per resident | Verify ordering by date | [ ] |

---

### 1.12 Admin Scan Rewards (`/admin/scan/rewards`)

**Purpose:** Manage prizes and rewards available in the scavenger hunt.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Rewards list | Table | All available rewards | Verify list populates | [ ] |
| Add reward | Form | Creates new prize | Fill form, verify appears in hunt | [ ] |
| Edit reward | Form | Updates prize details | Change value, save, verify | [ ] |
| Redeem count | Display | How many times redeemed | Verify against hunt data | [ ] |
| Active toggle | Toggle | Enables/disables reward | Toggle, verify hunt page reflects | [ ] |

---

### 1.13 Admin Scan Events (`/admin/scan/events`)

**Purpose:** Create and manage surprise hunt events — limited-time bonus scan opportunities.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Events list | Table | All scheduled/past events | Verify list loads | [ ] |
| Create event | Form | New bonus event with time window | Create event, check hunt page | [ ] |
| Active event indicator | Badge | Shows if event currently live | Verify time-based activation | [ ] |
| Event details | Display | Name, location, bonus points, duration | Verify all fields display | [ ] |

---

## 2. Client Dashboard Tests

> **Access requirement:** Must be logged in as `role = 'client'`. All client data scoped to authenticated client's ID.

### 2.1 Client Dashboard (`/dashboard`)

**Purpose:** Client's home — overview of their campaigns, scan stats, ROI, quick actions.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Active campaigns list | List/Cards | Shows client's own campaigns only | Verify no other client data leaks | [ ] |
| Total scans metric | Display | Sum of QR scans across their campaigns | Cross-check with campaign analytics | [ ] |
| Leads count | Display | Number of leads generated | Verify from `leads` table | [ ] |
| Create Campaign button | Button | Navigates to `/dashboard/create` | Click, verify route | [ ] |
| Campaign status badges | Badge | Shows pending/active/completed | Verify matches DB status | [ ] |
| View Analytics link | Link | Opens campaign analytics | Click, verify analytics loads | [ ] |
| Notification Bell | Icon | Shows client-specific notifications | Trigger notification, verify | [ ] |

**Functionality Tests:**
- [ ] Only shows campaigns belonging to authenticated client
- [ ] Stats recalculate correctly
- [ ] Empty state shown if no campaigns exist
- [ ] Links to campaign detail work

**Security Tests:**
- [ ] Unauthenticated → redirect to `/login`
- [ ] Contractor role → 403 or redirect
- [ ] Admin role → can access (admin can see all dashboards)
- [ ] Client A cannot see Client B's data

**Database Mapping:**
- Tables: `campaigns`, `clients`, `qr_scans`, `leads`
- Read: campaigns WHERE client_id = current_user's client_id

---

### 2.2 Create Campaign (`/dashboard/create`)

**Purpose:** Multi-step form for clients to create a new flyer distribution campaign.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Campaign name input | Input | Required, min length validated | Submit empty, verify error | [ ] |
| Budget input | Input | Must be positive number (stored as cents) | Enter negative, verify rejection | [ ] |
| Target area | Map/Input | GPS area selection | Set area, verify coordinates saved | [ ] |
| Flyer upload | File Input | Accepts PDF/JPG/PNG | Upload valid file, verify preview | [ ] |
| Submit button | Button | Creates campaign, shows confirmation | Fill form, submit, verify DB entry | [ ] |
| Auth guard | Redirect | Unauthenticated → `/login` | Visit without login, verify redirect | [ ] |
| Error display | Alert | Shows 401/validation errors visibly | Submit with bad data, verify message | [ ] |

**Functionality Tests:**
- [ ] Form validation blocks empty required fields
- [ ] Budget converted to cents before saving
- [ ] Campaign created with status `pending_assignment`
- [ ] Success redirects to dashboard with new campaign visible
- [ ] Duplicate campaign name handled gracefully

**Security Tests:**
- [ ] Unauthenticated users redirected to `/login`
- [ ] `POST /api/campaigns` requires client role
- [ ] XSS prevention on name/description fields
- [ ] File upload validates file type and size

**Database Mapping:**
- Tables: `campaigns`, `clients`
- Read: current client's ID from session
- Write: INSERT into campaigns with pending_assignment status

---

### 2.3 Campaign Analytics (`/dashboard/campaigns/:id/analytics`)

**Purpose:** Deep analytics for a single campaign — scan heatmap, lead funnel, ROI breakdown.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Campaign header | Display | Shows campaign name and status | Verify matches campaign in DB | [ ] |
| Scan count | Metric | Total QR scans for this campaign | Cross-check `qr_scans` table | [ ] |
| Lead count | Metric | Leads attributed to campaign | Cross-check `leads` table | [ ] |
| ROI display | Metric | Calculated from spend and leads | Verify formula: leads×value/budget | [ ] |
| Scan timeline | Chart | Scans plotted over time | Verify date ordering | [ ] |
| Back to dashboard | Link | Returns to `/dashboard` | Click, verify navigation | [ ] |

**Security Tests:**
- [ ] Client can only view their own campaign analytics
- [ ] `GET /api/campaigns/:id/analytics` scoped to client
- [ ] Other client's campaign ID returns 403

**Database Mapping:**
- Tables: `campaigns`, `qr_scans`, `leads`
- Read: scans/leads WHERE campaign_id = :id AND client matches session

---

### 2.4 Campaign Templates (`/dashboard/templates`)

**Purpose:** Pre-built campaign templates clients can use to quickly create campaigns.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Template gallery | Grid | Shows available templates | Verify templates load | [ ] |
| Template preview | Modal/Card | Shows template details | Click template, verify preview | [ ] |
| Use template | Button | Pre-fills create campaign form | Click, verify form populated | [ ] |
| Template categories | Filter | Filter by industry/type | Select category, verify filter | [ ] |

---

### 2.5 Client Compete (`/dashboard/compete`)

**Purpose:** Gamification hub for clients — leaderboard ranking, badge system, rivals, weekly challenges.

**Valid Status:** ✅ Active (requires `role = 'client'`)

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Auth / Role guard | Gate | Non-client sees "Client Access Only" screen | Login as contractor, visit page | [ ] |
| Stats cards | Cards | Shows rank, scans, campaigns, ROI | Verify data from gamification API | [ ] |
| Rival Watch | Card | Shows competitor above/below in ranking | Verify rank relationships | [ ] |
| Weekly Focus Challenge | Card | Shows progress bar + percentage | Verify shimmer animation | [ ] |
| Badge Gallery | Grid | 6 badges with tier glow effects | Verify unlocked/locked states | [ ] |
| Leaderboard | Table | Rankings with All Time/Monthly/Weekly tabs | Switch tabs, verify data changes | [ ] |
| "Client Access Only" screen | Gate | Shows for non-clients with correct message | Login as contractor, verify gate | [ ] |
| Sign In link on gate | Link | Routes to `/login` for unauthenticated | Logout, visit page, click link | [ ] |
| Switch Account link on gate | Link | Routes to `/logout` for wrong role | Login as contractor, verify button | [ ] |
| Create Client Account link | Link | Routes to `/register` | Verify link destination | [ ] |

**Functionality Tests:**
- [ ] Stats load from `/api/client/gamification-stats`
- [ ] Leaderboard loads from `/api/client/leaderboard?period=all_time`
- [ ] Achievements load from `/api/client/achievements`
- [ ] Period tabs (All Time / Monthly / Weekly) switch leaderboard data
- [ ] Queries disabled (`enabled: false`) until `role === 'client'` confirmed
- [ ] Loading spinner shown while auth check in progress

**Security Tests:**
- [ ] `GET /api/client/gamification-stats` → 403 for non-client
- [ ] `GET /api/client/leaderboard` → 403 for non-client
- [ ] `GET /api/client/achievements` → 403 for non-client
- [ ] Hooks all called before early returns (no React rules-of-hooks violation)

**Database Mapping:**
- Tables: `clients`, `campaigns`, `qr_scans`, `leads`, `client_achievements`
- Read: gamification stats aggregated per client, leaderboard ordered by composite score

---

## 3. Contractor App Tests

> **Access requirement:** Must be logged in as `role = 'contractor'`. Mobile-first PWA design (max-width 430px).

### 3.1 Contractor Home (`/app`)

**Purpose:** Contractor's home screen — available jobs nearby, earnings summary, active status.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Available jobs list | Cards | Shows jobs matching contractor's transport | Verify jobs shown match transport type | [ ] |
| Earnings summary | Display | Shows current balance | Cross-check with wallet | [ ] |
| Active status toggle | Toggle | Shows contractor availability | Toggle on/off, verify map updates | [ ] |
| FLYERFI logo | Link | Routes to `/app` | Click, verify stays on home | [ ] |
| Bottom nav — Home | Nav item | Active state on `/app` | Verify highlighted | [ ] |
| Bottom nav — Jobs | Nav item | Routes to `/app/jobs` | Click, verify route | [ ] |
| Bottom nav — Ranks | Nav item | Routes to `/app/leaderboard` | Click, verify route | [ ] |
| Bottom nav — Wallet | Nav item | Routes to `/app/wallet` | Click, verify route | [ ] |
| Bottom nav — Profile | Nav item | Routes to `/app/profile` | Click, verify route | [ ] |

**Functionality Tests:**
- [ ] Jobs filtered to contractor's transport types
- [ ] Earnings update after job completion
- [ ] Geolocation used for nearby job sorting

**Database Mapping:**
- Tables: `contractors`, `campaigns`, `users`
- Read: campaigns WHERE status = in_progress or pending_assignment, filtered by location

---

### 3.2 Contractor Jobs (`/app/jobs`)

**Purpose:** Browse and filter all available and accepted jobs.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Jobs list | Cards | Available and accepted jobs | Verify list loads | [ ] |
| Job status filter | Tabs/Filter | Filter by available/accepted/completed | Switch filter, verify results | [ ] |
| Job card | Card | Shows campaign name, pay, distance | Verify all fields present | [ ] |
| Accept job button | Button | Assigns job to contractor | Click, verify status changes | [ ] |
| Search / sort | Input/Select | Find jobs by criteria | Use search, verify results | [ ] |

**Database Mapping:**
- Tables: `campaigns`, `contractors`
- Read: campaigns by status filtered for contractor
- Write: contractor_id assignment on accept

---

### 3.3 Contractor Job Detail (`/app/jobs/:id`)

**Purpose:** Full details for a specific job — route map, instructions, QR info, pay breakdown.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Job title / campaign info | Display | Shows campaign name, client business | Verify matches DB | [ ] |
| Pay breakdown | Display | Shows payment amount in dollars | Verify cents÷100 | [ ] |
| Route map | Map | Shows delivery area | Verify map loads with correct coords | [ ] |
| Start job button | Button | Changes status to in_progress | Click, verify status update | [ ] |
| Back button | Link | Returns to `/app/jobs` | Click, verify navigation | [ ] |
| Campaign instructions | Display | Shows delivery instructions | Verify content from DB | [ ] |

**Routing Tests:**
- [ ] Loads at `/app/jobs/:id` with valid ID
- [ ] Invalid ID shows 404 or error state
- [ ] Back navigation works correctly

---

### 3.4 Contractor Active Job (`/app/jobs/:id/active`)

**Purpose:** Active job tracking — real-time GPS, QR scan confirmation, proof photo upload.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Live map | Map | Shows contractor's GPS position | Verify GPS updates in real-time | [ ] |
| Scan counter | Display | Count of QR scans for this job | Scan QR, verify count increments | [ ] |
| Upload proof | Camera/File | Takes/uploads photo as proof | Upload photo, verify submission | [ ] |
| Complete job button | Button | Triggers proof review workflow | Click after upload, verify status | [ ] |
| GPS tracking | Background | Records path during delivery | Verify coordinates logged | [ ] |
| Timer | Display | Shows elapsed time on job | Verify timer increments | [ ] |

**Functionality Tests:**
- [ ] GPS geolocation permission requested
- [ ] Proof photo required before job completion
- [ ] Job status changes to `proof_submitted` after completion
- [ ] Cannot submit proof without GPS verification

**Database Mapping:**
- Tables: `campaigns`, `qr_scans`, `contractors`
- Read: campaign details, existing scans
- Write: new qr_scans records, campaign status update, proof photo URL

---

### 3.5 Contractor Wallet (`/app/wallet`)

**Purpose:** Contractor earnings dashboard — balance, transaction history, withdrawal requests.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Current balance | Display | Shows available balance in dollars | Verify cents÷100 conversion | [ ] |
| Transaction history | List | All earnings and withdrawals | Verify ordering newest-first | [ ] |
| Request withdrawal | Button/Form | Creates withdrawal request | Enter amount, submit, verify pending | [ ] |
| Minimum withdrawal | Validation | Enforces minimum amount | Enter below minimum, verify rejection | [ ] |
| Pending withdrawals | List | Shows submitted requests | Verify pending status shown | [ ] |

**Security Tests:**
- [ ] Contractor sees only their own balance
- [ ] `POST /api/contractor/withdraw` requires contractor role
- [ ] Balance cannot go negative via withdrawal

**Database Mapping:**
- Tables: `contractors`, `payments`
- Read: balance, transaction history for current contractor
- Write: withdrawal request creation

---

### 3.6 Contractor Profile (`/app/profile`)

**Purpose:** Contractor's account settings and achievements — reliability score, transport, availability, badges.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Avatar initials ring | Display | Shows initials with gradient ring | Verify initials from first/last name | [ ] |
| Online badge | Badge | Pulsing green dot | Verify animation runs | [ ] |
| Reliability score | Progress | Shows % with animated progress bar | Verify score from DB | [ ] |
| Full Name (readonly) | Input | Displays name, cannot edit | Verify field not editable | [ ] |
| City input | Input | Editable, saves on submit | Change value, save, verify persists | [ ] |
| State input | Input | Editable | Edit and save | [ ] |
| Zip Code input | Input | Editable | Edit and save | [ ] |
| Transport chips | Toggle group | Multi-select: Walking/Bicycle/E-Bike/Scooter/Car | Toggle each, verify active state | [ ] |
| Car chip (full-width) | Toggle | Spans both columns | Verify grid layout | [ ] |
| Active Status toggle | Switch | On/off availability switch | Toggle, verify visual state | [ ] |
| Save Changes button | Button | Calls PUT /api/contractor/profile | Click, verify toast appears | [ ] |
| Success toast | Toast | "✅ Profile saved successfully" slides in | Save valid data, verify toast | [ ] |
| Sign Out button | Button | Logs out via useAuth().logout | Click, verify redirect to login | [ ] |
| Bottom nav — Profile | Tab | Active (highlighted) on profile tab | Verify blue indicator bar | [ ] |
| Bottom nav — Achievements | Tab | Switches to achievements view | Click, verify content changes | [ ] |
| Bottom nav — Home | Button | Routes to `/app` | Click, verify navigation | [ ] |
| Bottom nav — Jobs | Button | Routes to `/app/jobs` | Click, verify navigation | [ ] |
| Bottom nav — Ranks | Button | Routes to `/app/leaderboard` | Click, verify navigation | [ ] |

**Achievements Tab:**
| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Platinum Tier card | Card | Shows tier, level, XP progress bar | Verify XP bar width matches xp/xpTarget | [ ] |
| Streak card | Card | Shows N-day streak, fire emoji, bonus % | Verify streak count from DB | [ ] |
| PLATINUM watermark | Text | Italic background text | Verify visible behind card content | [ ] |
| Badges grid (3 cols) | Grid | 6 badges: 3 unlocked, 3 locked | Verify unlocked badges colored, locked dimmed | [ ] |
| Early Adopter badge | Badge | Blue color, unlocked | Verify 🚀 emoji, blue ring | [ ] |
| Speed Demon badge | Badge | Purple, unlocked | Verify ⚡ emoji, purple ring | [ ] |
| Perfect Week badge | Badge | Gold, unlocked | Verify 💎 emoji, gold ring | [ ] |
| Locked badges | Badge | 40% opacity with lock icon 🔒 | Verify 3 locked badges dimmed | [ ] |

**Functionality Tests:**
- [ ] Profile tab and Achievements tab switch without page reload
- [ ] Active tab has blue indicator bar in bottom nav
- [ ] Tab state is NOT persisted across navigations (resets to "profile")
- [ ] Save button disabled during `updateMutation.isPending`
- [ ] Toast auto-dismisses after 2500ms

**Security Tests:**
- [ ] `PUT /api/contractor/profile` requires contractor role
- [ ] Contractor cannot update other contractors' profiles

**Database Mapping:**
- Tables: `contractors`, `users`
- Read: current contractor profile data
- Write: city, state, zipCode, transportTypes, isAvailable

---

### 3.7 Contractor Onboarding (`/app/onboarding`)

**Purpose:** First-time setup flow for new contractors — transport, location, terms acceptance.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Step 1 — Transport | Form | Select transport methods | Select options, advance step | [ ] |
| Step 2 — Location | Form | Enter city/state/zip | Fill location, advance step | [ ] |
| Step 3 — Terms | Checkbox | Accept terms before completing | Uncheck and submit, verify blocked | [ ] |
| Progress indicator | Visual | Shows current step | Verify step number increments | [ ] |
| Back button | Button | Returns to previous step | Click, verify step decrements | [ ] |
| Complete onboarding | Button | Saves data, redirects to `/app` | Submit final step, verify redirect | [ ] |

---

### 3.8 Contractor Leaderboard (`/app/leaderboard`)

**Purpose:** Ranking table of contractors by jobs completed, streaks, and scores.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Leaderboard list | Table/List | Ranked contractors | Verify ordered by score DESC | [ ] |
| Current user highlight | Row | User's own row highlighted differently | Login as ranked contractor, verify | [ ] |
| Rank medals | Display | 🥇🥈🥉 for top 3 | Verify medal emoji for ranks 1-3 | [ ] |
| Score display | Display | Shows job count or score | Verify value from DB | [ ] |
| Period filter | Tabs | All Time / Monthly / Weekly | Switch tabs, verify data changes | [ ] |

**Database Mapping:**
- Tables: `contractors`, `campaigns`, `qr_scans`
- Read: ranked contractors by composite score

---

## 4. Resident Map Tests

> **Access requirement:** Public access (no auth required). GPS permission required for full functionality.

### 4.1 Resident Map (`/resident`)

**Purpose:** Basic 2D map showing QR code hunt locations for residents to scan.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Map renders | Map | Shows map centered on Tampa Bay | Load page, verify map loads | [ ] |
| QR location pins | Markers | Pins for each active business | Verify pins match DB active businesses | [ ] |
| Current location | Marker | Shows user's GPS position | Grant GPS permission, verify dot | [ ] |
| Pin tap/click | Interaction | Opens business/reward info | Tap pin, verify popup shows | [ ] |
| GPS permission prompt | Browser dialog | Requests geolocation access | Load on first visit | [ ] |

---

### 4.2 Resident Map 3D (`/resident/3d`)

**Purpose:** Advanced 3D WebGL map with animated QR hunt, haptics, reward sounds, stamp boards, missions.

**Valid Status:** ✅ Active  
⚠️ **DO NOT MODIFY:** `sw.js`, `useGeolocationWatch`, `useHaptics`, `useRewardSounds`, `effectPrevCatRef` guard

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| 3D map renders | WebGL/Map | Loads without WebGL errors | Open page, check browser console | [ ] |
| GPS tracking | Background | Updates position in real-time | Move device, verify map follows | [ ] |
| QR code scan | Camera | Scans QR, logs to DB | Scan valid QR code at location | [ ] |
| Stamp board | UI | Shows collected stamps visually | Collect stamps, verify board fills | [ ] |
| Missions panel | UI | Lists available missions | Open missions, verify list | [ ] |
| Mission progress | Progress | Tracks completion toward goal | Complete mission step, verify | [ ] |
| Streaks | Counter | Tracks consecutive daily visits | Visit multiple days, verify streak | [ ] |
| Reward animation | Animation | Plays on reward unlock | Trigger reward, verify animation | [ ] |
| Haptic feedback | Vibration | Vibrates on scan (mobile) | Scan on mobile, feel vibration | [ ] |
| Reward sounds | Audio | Plays sound on reward (if enabled) | Enable sounds, trigger reward | [ ] |
| PWA install prompt | Banner | Prompts to install as app | First visit on mobile, check prompt | [ ] |
| Offline indicator | Banner | Shows when internet lost | Disconnect WiFi, verify banner | [ ] |
| Service worker | Background | Caches assets for offline | Install as PWA, verify offline cache | [ ] |

**Functionality Tests:**
- [ ] WebGL context loads without errors
- [ ] `useGeolocationWatch` hook updates position smoothly
- [ ] QR scan records to `hunt_scans` table
- [ ] Stamp board updates on scan
- [ ] Mission progress increments correctly
- [ ] Streak resets if day is missed
- [ ] `effectPrevCatRef` guard prevents duplicate category effects

**Security Tests:**
- [ ] QR codes validated server-side (not spoofable)
- [ ] GPS coordinates verified to be near location (not replay attack)

**Database Mapping:**
- Tables: `hunt_participants`, `hunt_scans`, `hunt_stamp_boards`, `hunt_missions`, `hunt_mission_progress`
- Read: participant data, stamp state, mission progress
- Write: new scan records, stamp completions, mission progress updates

**Mobile-Specific (Primary Use Case):**
- [ ] GPS permission granted and active
- [ ] Camera access for QR scanning
- [ ] Haptic feedback works on iOS/Android
- [ ] Audio plays after user gesture (browser audio policy)
- [ ] Touch interactions smooth (60fps)
- [ ] Map pan/zoom with pinch gesture works
- [ ] Screen does not sleep during active hunt (wake lock)

---

## 5. Public & Gamification Tests

### 5.1 Landing Page (`/`)

**Purpose:** Marketing homepage — explains FlyerFi, CTAs for businesses and contractors.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Hero section | Display | Headline, subheadline, CTA buttons | Verify text renders, no layout breaks | [ ] |
| "Advertise My Business" button | Button | Routes to `/register` or `/login` | Click, verify destination | [ ] |
| "Become a Contractor" button | Button | Routes to `/become-a-contractor` | Click, verify route | [ ] |
| How It Works link | Link | Routes to `/how-it-works` | Click, verify route | [ ] |
| Navigation bar | Nav | Logo + nav links | Verify all links route correctly | [ ] |
| Footer links | Links | Privacy, terms, social | Click each, verify routes/new tabs | [ ] |

**Device-Specific Tests:**

Desktop:
- [ ] Hero image/video displays
- [ ] Navigation bar horizontal
- [ ] CTA buttons large and centered

Mobile:
- [ ] Navigation collapses to hamburger
- [ ] Hero responsive
- [ ] CTAs full-width, tap-friendly

---

### 5.2 Scavenger Hunt (`/hunt`)

**Purpose:** Public-facing hunt entry page — hunt rules, prize info, leaderboard preview, start hunt CTA.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Hunt intro / hero | Display | Explains hunt mechanics | Verify text and imagery | [ ] |
| Prize showcase | Display | Shows available prizes | Verify prizes from DB | [ ] |
| Leaderboard preview | Table | Top hunters with points | Verify data loads | [ ] |
| Start Hunt CTA | Button | Routes to `/resident/3d` | Click, verify route | [ ] |
| How to play | Section | Step-by-step instructions | Verify steps are clear | [ ] |

**Routing Tests:**
- [ ] Page loads at `/hunt` without auth
- [ ] Start Hunt → `/resident/3d`

---

### 5.3 Become a Contractor (`/become-a-contractor`)

**Purpose:** Recruitment page for new contractors — benefits, requirements, sign-up CTA.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Benefits section | Display | Lists contractor benefits | Verify content present | [ ] |
| Requirements | Display | Lists requirements | Verify accurate info | [ ] |
| Apply/Sign Up CTA | Button | Routes to `/register` | Click, verify route | [ ] |
| FAQ section | Accordion | Expands/collapses questions | Click each question | [ ] |

---

### 5.4 How It Works (`/how-it-works`)

**Purpose:** Educational page explaining the FlyerFi platform flow for businesses and contractors.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Step-by-step flow | Visual | Numbered process steps | Verify all steps display | [ ] |
| Business flow | Section | Campaign creation to results | Verify flow accuracy | [ ] |
| Contractor flow | Section | Accept job to payout | Verify flow accuracy | [ ] |
| CTA buttons | Buttons | Sign up / Learn more links | Click each, verify routes | [ ] |

---

### 5.5 Landing Page Views (`/lp/:slug`)

**Purpose:** Dynamic custom landing pages for specific campaigns or ad targets.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Dynamic content | Display | Loads content for given slug | Visit valid slug, verify content | [ ] |
| 404 for invalid slug | Error | Shows not-found state | Visit `/lp/fake-slug`, verify 404 | [ ] |
| CTA on landing page | Button | Tracks click and routes | Click CTA, verify tracking | [ ] |

---

## 6. Authentication Tests

### 6.1 Login (`/login`)

**Purpose:** Authentication form for all user types.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| Email input | Input | Required, validates email format | Submit blank, verify error | [ ] |
| Password input | Input | Required, type=password | Submit blank, verify error | [ ] |
| Submit button | Button | POSTs to `/api/auth/login` | Valid credentials, verify redirect | [ ] |
| Error message | Alert | Shows "Invalid email or password" on failure | Wrong password, verify message | [ ] |
| Role-based redirect | Redirect | Admin → `/admin`, Client → `/dashboard`, Contractor → `/app` | Login each role, verify destination | [ ] |
| Remember session | Cookie | Session persists on refresh | Login, refresh, verify still logged in | [ ] |

**Functionality Tests:**
- [ ] Valid admin credentials → redirect to `/admin`
- [ ] Valid client credentials → redirect to `/dashboard`
- [ ] Valid contractor credentials → redirect to `/app`
- [ ] Invalid credentials → error message shown
- [ ] Already logged in → redirect to role's home

**Security Tests:**
- [ ] Password not shown in network request as plaintext (HTTPS)
- [ ] Rate limiting on login attempts (if implemented)
- [ ] Session cookie is HttpOnly and Secure
- [ ] SQL injection in email field fails safely

**Database Mapping:**
- Tables: `users`
- Read: user WHERE email = :email
- Write: session creation

---

### 6.2 Register (`/register`)

**Purpose:** New account creation for clients and contractors.

**Valid Status:** ✅ Active

**Elements to Test:**

| Element | Type | Expected Behavior | Test Steps | Pass/Fail |
|---------|------|-------------------|------------|-----------|
| First name input | Input | Required | Submit empty, verify error | [ ] |
| Last name input | Input | Required | Submit empty, verify error | [ ] |
| Email input | Input | Required, unique, valid format | Submit duplicate email, verify error | [ ] |
| Password input | Input | Required, min 6 characters | Submit 5-char password, verify error | [ ] |
| Password char counter | Counter | Live character count display | Type password, verify counter updates | [ ] |
| Role selector | Select | Client or Contractor | Select each, verify correct role saved | [ ] |
| Submit button | Button | Creates account + logs in | Fill valid data, submit | [ ] |
| Field-level error messages | Alert | Shows specific validation errors | Submit invalid data, verify per-field errors | [ ] |
| Success redirect | Redirect | Client → `/dashboard`, Contractor → `/app/onboarding` | Register each role, verify destination | [ ] |

**Functionality Tests:**
- [ ] Duplicate email shows specific error message
- [ ] Password less than 6 chars shows counter + inline error
- [ ] Password counter updates live as user types
- [ ] Form disables submit while request in flight
- [ ] Successful registration auto-logs in user

**Security Tests:**
- [ ] Password hashed with bcrypt (not stored plaintext)
- [ ] XSS prevention on name fields
- [ ] Email uniqueness enforced at DB level
- [ ] Rate limiting on registration (if implemented)

**Database Mapping:**
- Tables: `users`, `clients` or `contractors`
- Read: check email uniqueness
- Write: INSERT user + INSERT client or contractor record

---

## 7. Cross-Cutting Concerns

### 7.1 Navigation & Routing

| Test | Expected | Pass/Fail |
|------|----------|-----------|
| 404 page loads for unknown routes | Not-found component renders | [ ] |
| Direct URL access to protected routes redirects to `/login` | Session check on load | [ ] |
| Browser back/forward navigation works | History API functions correctly | [ ] |
| Wouter routing matches all defined paths | All routes in App.tsx reachable | [ ] |
| PWA install prompt appears on mobile | `PWAInstallPrompt` component shows | [ ] |
| Offline indicator shows when disconnected | `OfflineIndicator` component shows | [ ] |

### 7.2 Notification System

| Test | Expected | Pass/Fail |
|------|----------|-----------|
| `GET /api/notifications` returns user's notifications | Scoped to session user | [ ] |
| Unread count badge shows on bell icon | Increments with new notifications | [ ] |
| Mark as read updates DB | Badge count decrements | [ ] |
| Notifications scoped by user ID | User A cannot see User B's notifications | [ ] |

### 7.3 Data Consistency

| Test | Expected | Pass/Fail |
|------|----------|-----------|
| Campaign status shown consistently across admin + client views | Same status in both portals | [ ] |
| Scan counts match between contractor job view and admin analytics | Both read from same `qr_scans` table | [ ] |
| Money values always stored as cents, displayed as dollars | No rounding errors in display | [ ] |
| Leaderboard scores consistent between admin gamification + contractor leaderboard | Same composite formula used | [ ] |

### 7.4 Real-Time / Polling

| Test | Expected | Pass/Fail |
|------|----------|-----------|
| Dashboard stats refresh on navigation | React Query re-fetches on focus | [ ] |
| Scan count on active job updates | Polling or websocket active | [ ] |
| Notifications auto-refresh | `GET /api/notifications` polled | [ ] |

---

## 8. Database Table Map

| Page / Feature | Tables Read | Tables Written |
|----------------|-------------|----------------|
| Admin Dashboard | `users`, `campaigns`, `contractors`, `qr_scans`, `leads` | — |
| Admin Campaigns | `campaigns`, `clients`, `contractors` | `campaigns` (status, contractor_id) |
| Admin Contractors | `contractors`, `users`, `campaigns` | `contractors` (verified, suspended) |
| Admin Proof Review | `campaigns`, `contractors` | `campaigns` (status), `payments` |
| Admin Withdrawals | `payments`, `contractors` | `payments` (status), `contractors` (balance) |
| Admin Gamification | `users`, `contractors`, `clients`, `campaigns`, `qr_scans`, `leads`, `hunt_scans`, `hunt_participants` | — |
| Admin Scan | `hunt_scans`, `hunt_participants`, `hunt_stamp_boards` | — |
| Admin Scan Businesses | `businesses` (hunt locations) | `businesses` |
| Admin Scan Rewards | `hunt_missions` (rewards) | `hunt_missions` |
| Admin Scan Events | hunt events table | hunt events table |
| Client Dashboard | `campaigns`, `qr_scans`, `leads` | — |
| Create Campaign | `clients` | `campaigns` |
| Campaign Analytics | `campaigns`, `qr_scans`, `leads` | — |
| Client Compete | `clients`, `campaigns`, `qr_scans`, `leads`, `client_achievements` | — |
| Contractor Home | `contractors`, `campaigns` | — |
| Contractor Jobs | `campaigns`, `contractors` | `campaigns` (contractor_id) |
| Contractor Active Job | `campaigns`, `qr_scans` | `qr_scans`, `campaigns` (status) |
| Contractor Wallet | `contractors`, `payments` | `payments` (withdrawal request) |
| Contractor Profile | `contractors`, `users` | `contractors` |
| Contractor Leaderboard | `contractors`, `campaigns`, `qr_scans` | — |
| Resident Map 3D | `hunt_participants`, `hunt_scans`, `hunt_stamp_boards`, `hunt_missions`, `hunt_mission_progress` | `hunt_scans`, `hunt_mission_progress`, `hunt_stamp_boards` |
| Login | `users` | sessions |
| Register | `users`, `clients`/`contractors` | `users`, `clients`/`contractors` |

---

## 9. Known Issues & Regression Tests

### Fixed Bugs — Verify Still Fixed

| Bug | Fix Applied | Regression Test | Pass/Fail |
|-----|-------------|-----------------|-----------|
| **Compete page shows 403 for non-client roles** | Role guard + `enabled` flag on queries | Login as contractor → visit `/dashboard/compete` → verify "Client Access Only" screen | [ ] |
| **React rules-of-hooks violation** on compete page | Moved all hooks before early returns | No console warning "rendered more hooks than previous render" | [ ] |
| **Registration validation shows generic error** | `auth.ts` extracts field-level errors from Zod | Register with 5-char password → verify "String must contain at least 6 character(s)" shown | [ ] |
| **Password length counter missing** | Added live counter to register.tsx | Type in password field, verify counter shows `5/6` then turns green at `6+` | [ ] |
| **Create Campaign 401 not shown to user** | Added `submitError` state, shows visible alert | Submit campaign while logged out, verify error alert visible | [ ] |
| **Create Campaign auth guard missing** | Added `useAuth` guard + redirect | Visit `/dashboard/create` without login → verify redirect to `/login` | [ ] |
| **Contractor profile queries after early return** | Moved queries before guards with `enabled` | No React hook order warnings | [ ] |

### Known Limitations

| Issue | Status | Notes |
|-------|--------|-------|
| HMR via Replit proxy | Working but requires hard refresh (Ctrl+Shift+R) | Known Replit proxy limitation |
| Vite service worker cache | Hard refresh needed for HMR changes | Clear `node_modules/.vite` if stale |
| STRIPE_SECRET_KEY not set | Stripe disabled, non-blocking | Payment flows not active |
| Twilio credentials not set | SMS notifications disabled | Non-blocking for core flows |
| SMTP not configured | Email notifications disabled | Non-blocking for core flows |
| Resident 3D map WebGL | Requires WebGL-capable device | Flag if testing on older hardware |

---

## 10. Performance Benchmarks

For each page, verify:

| Page | Load < 3s | TTI < 5s | CLS < 0.1 | API < 1s | Pass/Fail |
|------|-----------|----------|-----------|----------|-----------|
| `/` | [ ] | [ ] | [ ] | N/A | [ ] |
| `/login` | [ ] | [ ] | [ ] | N/A | [ ] |
| `/dashboard` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/dashboard/create` | [ ] | [ ] | [ ] | N/A | [ ] |
| `/dashboard/compete` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/app` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/app/profile` | [ ] | [ ] | [ ] | N/A | [ ] |
| `/admin` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/admin/gamification` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/hunt` | [ ] | [ ] | [ ] | [ ] | [ ] |
| `/resident/3d` | [ ] | [ ] | [ ] | [ ] | [ ] |

**Performance Testing Method:**
1. Open Chrome DevTools → Lighthouse
2. Set to mobile throttling for mobile tests
3. Run audit for Performance, Accessibility, Best Practices
4. Record Time to Interactive and CLS scores

---

## 11. Cross-Browser Requirements

Test all critical paths on:

| Browser | Version | Login | Dashboard | Contractor App | Hunt/Resident | Admin | Pass/Fail |
|---------|---------|-------|-----------|----------------|---------------|-------|-----------|
| Chrome | Latest | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Safari | Latest | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Firefox | Latest | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Edge | Latest | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Mobile Safari | iOS 14+ | [ ] | [ ] | [ ] | [ ] | N/A | [ ] |
| Chrome Mobile | Android 10+ | [ ] | [ ] | [ ] | [ ] | N/A | [ ] |

**WebGL-specific (Resident 3D Map):**
- [ ] Chrome — WebGL 2.0 supported
- [ ] Safari — WebGL 1.0 fallback works
- [ ] Firefox — WebGL supported
- [ ] iOS Safari — WebGL on mobile
- [ ] Android Chrome — WebGL on mobile

---

## Security Test Checklist (All Authenticated Pages)

- [ ] Unauthenticated users redirected to `/login` (not shown error page)
- [ ] Wrong role returns 403 — not a data leak
- [ ] Session cookie: HttpOnly ✓, Secure ✓ (in production)
- [ ] Session timeout after inactivity (verify if implemented)
- [ ] XSS: All user inputs sanitized before rendering
- [ ] SQL injection: All queries parameterized (Drizzle ORM — ✅ by default)
- [ ] CSRF: State-changing requests require valid session
- [ ] API rate limiting on `/api/auth/login` and `/api/auth/register`
- [ ] Sensitive data (passwords, tokens) never in URL params
- [ ] Admin endpoints verify `role = 'admin'` server-side (not just client-side)
- [ ] Client data scoped by `client_id` (not just hidden in UI)
- [ ] Contractor data scoped by `contractor_id`

---

*End of QA-TEST-PLAN.md — FlyerFi v1.0*
