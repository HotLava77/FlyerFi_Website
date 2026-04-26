import { Link } from "wouter";
import { useEffect, useState } from "react";

interface RouteEntry {
  path: string;
  name: string;
  desc: string;
  badge?: string;
  external?: boolean;
}

interface Section {
  key: string;
  title: string;
  subtitle: string;
  color: string;
  emoji: string;
  role?: string;
  loginAs?: { email: string; password: string };
  routes: RouteEntry[];
}

const SECTIONS: Section[] = [
  {
    key: "public",
    title: "Public Marketing Site",
    subtitle: "No login required",
    color: "#60a5fa",
    emoji: "🌐",
    routes: [
      { path: "/", name: "Landing Page", desc: "Main marketing homepage" },
      { path: "/how-it-works", name: "How It Works", desc: "Product explainer page" },
      { path: "/become-a-contractor", name: "Become a Contractor", desc: "Recruiting / signup info" },
      { path: "/hunt", name: "Scavenger Hunt", desc: "Public scavenger hunt promo" },
      { path: "/lp/summer-roll", name: "Demo Landing Page", desc: "Tampa Bay Sushi Co. — sample business LP", badge: "DEMO" },
    ],
  },
  {
    key: "auth",
    title: "Authentication",
    subtitle: "Login & registration",
    color: "#a78bfa",
    emoji: "🔐",
    routes: [
      { path: "/login", name: "Sign In", desc: "Login for clients, contractors, admins" },
      { path: "/register", name: "Sign Up", desc: "Create a new client account" },
    ],
  },
  {
    key: "resident",
    title: "Resident Scan PWA",
    subtitle: "GPS-verified flyer hunt — mobile PWA",
    color: "#10b981",
    emoji: "📍",
    routes: [
      { path: "/resident/3d", name: "3D Hunt Map", desc: "Main map experience with sets, events, badges", badge: "PWA" },
      { path: "/resident", name: "2D Hunt Map (Classic)", desc: "Leaflet 2D fallback map" },
      { path: "/resident/3d?env=qa", name: "3D Map — QA Mode", desc: "Demo data + skip geolocation prompt", badge: "QA" },
      { path: "/resident?demo=1", name: "2D Map — Demo Mode", desc: "Tampa demo data", badge: "DEMO" },
    ],
  },
  {
    key: "client",
    title: "Client Dashboard",
    subtitle: "Business owner portal",
    color: "#3b82f6",
    emoji: "💼",
    role: "client",
    loginAs: { email: "demo@tampabaysushi.com", password: "FlyerFi2026!" },
    routes: [
      { path: "/dashboard", name: "Dashboard Home", desc: "Campaign overview & metrics" },
      { path: "/dashboard/create", name: "Create Campaign", desc: "Launch new flyer campaign" },
      { path: "/dashboard/templates", name: "Campaign Templates", desc: "Pre-built campaign templates" },
      { path: "/dashboard/compete", name: "Compete", desc: "Leaderboard, badges, challenges" },
      { path: "/dashboard/campaigns/1/analytics", name: "Campaign Analytics (Sample)", desc: "Per-campaign analytics view", badge: "DEMO" },
    ],
  },
  {
    key: "contractor",
    title: "Contractor PWA",
    subtitle: "Mobile app for flyer distributors",
    color: "#f59e0b",
    emoji: "🚴",
    role: "contractor",
    loginAs: { email: "marcos@flyerfi.com", password: "Demo123!" },
    routes: [
      { path: "/app", name: "Home", desc: "Daily summary + quick actions", badge: "PWA" },
      { path: "/app/jobs", name: "Available Jobs", desc: "Browse open jobs" },
      { path: "/app/jobs/1", name: "Job Detail (Sample)", desc: "View a specific job", badge: "DEMO" },
      { path: "/app/jobs/1/active", name: "Active Job (Sample)", desc: "Start / pause / complete in-progress job", badge: "DEMO" },
      { path: "/app/wallet", name: "Wallet", desc: "Earnings & withdrawals" },
      { path: "/app/profile", name: "Profile", desc: "Achievements, streak, territory mastery" },
      { path: "/app/leaderboard", name: "Leaderboard", desc: "Top contractors ranked" },
      { path: "/app/onboarding", name: "Onboarding", desc: "New contractor setup flow" },
    ],
  },
  {
    key: "admin",
    title: "Admin Portal",
    subtitle: "Operations & moderation",
    color: "#ef4444",
    emoji: "🛡️",
    role: "admin",
    loginAs: { email: "admin@flyerfi.com", password: "Admin123!" },
    routes: [
      { path: "/admin", name: "Overview", desc: "Platform health snapshot" },
      { path: "/admin/campaigns", name: "Campaigns", desc: "All client campaigns" },
      { path: "/admin/campaigns/search", name: "Campaign Search", desc: "Advanced filters & search" },
      { path: "/admin/contractors", name: "Contractors", desc: "Manage contractor accounts" },
      { path: "/admin/proof-review", name: "Proof Review", desc: "Approve / reject delivery proofs" },
      { path: "/admin/withdrawals", name: "Withdrawals", desc: "Approve contractor cashouts" },
      { path: "/admin/analytics", name: "Analytics", desc: "Platform-wide metrics" },
      { path: "/admin/gamification", name: "Gamification", desc: "Game Health Dashboard, leaderboards, fraud alerts" },
    ],
  },
  {
    key: "scan-admin",
    title: "Scan Platform Admin",
    subtitle: "Manage GPS scan ecosystem (admin only)",
    color: "#ec4899",
    emoji: "📡",
    role: "admin",
    loginAs: { email: "admin@flyerfi.com", password: "Admin123!" },
    routes: [
      { path: "/admin/scan", name: "Scan Dashboard", desc: "Scan platform overview" },
      { path: "/admin/scan/businesses", name: "Locations & QR Codes", desc: "Manage businesses + generate QR" },
      { path: "/admin/scan/residents", name: "Residents", desc: "View resident scan accounts" },
      { path: "/admin/scan/rewards", name: "Rewards", desc: "Configure scan rewards" },
      { path: "/admin/scan/events", name: "Surprise Events", desc: "Schedule double-coin / drop events" },
    ],
  },
  {
    key: "dynamic",
    title: "Dynamic Route Templates",
    subtitle: "URL patterns that accept any ID or slug",
    color: "#94a3b8",
    emoji: "🔀",
    routes: [
      { path: "/app/jobs/:id", name: "Contractor Job Detail", desc: "Replace :id with any contractor job ID" },
      { path: "/app/jobs/:id/active", name: "Contractor Active Job", desc: "In-progress job view for any :id" },
      { path: "/dashboard/campaigns/:id/analytics", name: "Client Campaign Analytics", desc: "Per-campaign analytics for any :id" },
      { path: "/lp/:slug", name: "Public Landing Page", desc: "Any business landing page (e.g. summer-roll, demo-pizza)" },
    ],
  },
];

const styles = `
.sm-page {
  min-height: 100vh;
  background: radial-gradient(circle at 20% 0%, rgba(59,130,246,0.08), transparent 50%),
              radial-gradient(circle at 80% 100%, rgba(139,92,246,0.08), transparent 50%),
              #07080e;
  color: #fff;
  font-family: 'Inter', system-ui, sans-serif;
  padding: 32px 16px 64px;
}
.sm-wrap { max-width: 1200px; margin: 0 auto; }
.sm-hero {
  text-align: center;
  padding: 32px 16px 40px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  margin-bottom: 32px;
}
.sm-hero-badge {
  display: inline-block;
  padding: 6px 14px;
  border-radius: 20px;
  background: rgba(59,130,246,0.15);
  border: 1px solid rgba(59,130,246,0.3);
  color: #60a5fa;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 1.5px;
  text-transform: uppercase;
  margin-bottom: 16px;
}
.sm-hero-title {
  font-size: 42px;
  font-weight: 900;
  letter-spacing: -1px;
  margin: 0 0 12px;
  background: linear-gradient(135deg, #fff 0%, #94a3b8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.sm-hero-sub {
  font-size: 15px;
  color: rgba(255,255,255,0.55);
  max-width: 600px;
  margin: 0 auto;
  line-height: 1.6;
}
.sm-stat-row {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 24px;
  flex-wrap: wrap;
}
.sm-stat {
  text-align: center;
}
.sm-stat-num {
  font-size: 28px;
  font-weight: 900;
  color: #fff;
  line-height: 1;
}
.sm-stat-lbl {
  font-size: 10px;
  color: rgba(255,255,255,0.4);
  text-transform: uppercase;
  letter-spacing: 1.5px;
  margin-top: 4px;
}
.sm-section {
  margin-bottom: 28px;
  border-radius: 16px;
  background: rgba(255,255,255,0.03);
  border: 1px solid rgba(255,255,255,0.06);
  overflow: hidden;
}
.sm-section-head {
  padding: 20px 24px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.sm-section-emoji {
  font-size: 32px;
  line-height: 1;
}
.sm-section-titles { flex: 1; min-width: 200px; }
.sm-section-title {
  font-size: 18px;
  font-weight: 800;
  color: #fff;
  margin: 0;
}
.sm-section-sub {
  font-size: 12px;
  color: rgba(255,255,255,0.5);
  margin-top: 2px;
}
.sm-creds {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(0,0,0,0.3);
  border: 1px solid rgba(255,255,255,0.08);
  border-radius: 8px;
  font-family: 'DM Mono', monospace;
  font-size: 11px;
}
.sm-creds-lbl {
  font-size: 9px;
  color: rgba(255,255,255,0.4);
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 700;
  font-family: Inter, sans-serif;
}
.sm-creds-val {
  color: #cbd5e1;
}
.sm-creds-copy {
  background: none;
  border: 1px solid rgba(255,255,255,0.1);
  color: rgba(255,255,255,0.6);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
  font-family: Inter, sans-serif;
}
.sm-creds-copy:hover {
  background: rgba(59,130,246,0.15);
  border-color: rgba(59,130,246,0.3);
  color: #60a5fa;
}
.sm-routes {
  padding: 16px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 8px;
}
.sm-route {
  display: block;
  padding: 14px 16px;
  border-radius: 10px;
  background: rgba(255,255,255,0.02);
  border: 1px solid rgba(255,255,255,0.06);
  text-decoration: none;
  color: #fff;
  transition: all 0.15s;
  position: relative;
}
.sm-route:hover {
  background: rgba(59,130,246,0.08);
  border-color: rgba(59,130,246,0.3);
  transform: translateY(-1px);
}
.sm-route-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}
.sm-route-name {
  font-size: 14px;
  font-weight: 700;
  color: #fff;
}
.sm-route-badge {
  font-size: 9px;
  font-weight: 800;
  padding: 2px 6px;
  border-radius: 4px;
  letter-spacing: 1px;
}
.sm-badge-pwa { background: rgba(16,185,129,0.15); color: #34d399; border: 1px solid rgba(16,185,129,0.3); }
.sm-badge-demo { background: rgba(245,158,11,0.15); color: #fbbf24; border: 1px solid rgba(245,158,11,0.3); }
.sm-badge-qa { background: rgba(168,85,247,0.15); color: #c084fc; border: 1px solid rgba(168,85,247,0.3); }
.sm-route-path {
  font-family: 'DM Mono', monospace;
  font-size: 11px;
  color: rgba(96,165,250,0.85);
  margin-bottom: 6px;
}
.sm-route-desc {
  font-size: 12px;
  color: rgba(255,255,255,0.5);
  line-height: 1.4;
}
.sm-foot {
  text-align: center;
  margin-top: 40px;
  padding: 24px;
  font-size: 11px;
  color: rgba(255,255,255,0.4);
  letter-spacing: 1px;
}
.sm-toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  padding: 10px 20px;
  background: rgba(16,185,129,0.95);
  color: #fff;
  border-radius: 10px;
  font-size: 13px;
  font-weight: 700;
  z-index: 1000;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  animation: smToast 0.3s ease;
}
@keyframes smToast {
  from { opacity: 0; transform: translate(-50%, 12px); }
  to   { opacity: 1; transform: translate(-50%, 0); }
}
@media (max-width: 600px) {
  .sm-hero-title { font-size: 30px; }
  .sm-section-head { padding: 16px; }
  .sm-routes { grid-template-columns: 1fr; padding: 12px; }
}
`;

function badgeClass(badge?: string) {
  if (badge === "PWA") return "sm-badge-pwa";
  if (badge === "DEMO") return "sm-badge-demo";
  if (badge === "QA") return "sm-badge-qa";
  return "";
}

export default function SitemapPage() {
  const [toast, setToast] = useState<string>("");

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = styles;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  const totalRoutes = SECTIONS.reduce((sum, s) => sum + s.routes.length, 0);
  const totalPortals = SECTIONS.length;

  function copy(text: string, label: string) {
    navigator.clipboard.writeText(text).then(() => {
      setToast(`Copied ${label}`);
      setTimeout(() => setToast(""), 1500);
    }).catch(() => {});
  }

  return (
    <div className="sm-page" data-testid="page-sitemap">
      <div className="sm-wrap">
        <div className="sm-hero">
          <div className="sm-hero-badge">FlyerFi · Demo Sitemap</div>
          <h1 className="sm-hero-title" data-testid="text-sitemap-title">Project Navigation Map</h1>
          <p className="sm-hero-sub">
            Every active page across all four portals. Use this map to walk through a demo —
            click any card to jump to that screen.
          </p>
          <div className="sm-stat-row">
            <div className="sm-stat">
              <div className="sm-stat-num" data-testid="stat-portals">{totalPortals}</div>
              <div className="sm-stat-lbl">Portals</div>
            </div>
            <div className="sm-stat">
              <div className="sm-stat-num" data-testid="stat-routes">{totalRoutes}</div>
              <div className="sm-stat-lbl">Active Pages</div>
            </div>
            <div className="sm-stat">
              <div className="sm-stat-num">2</div>
              <div className="sm-stat-lbl">PWAs</div>
            </div>
          </div>
        </div>

        {SECTIONS.map((section) => (
          <div className="sm-section" key={section.key} data-testid={`section-${section.key}`}>
            <div className="sm-section-head" style={{ borderLeft: `4px solid ${section.color}` }}>
              <div className="sm-section-emoji">{section.emoji}</div>
              <div className="sm-section-titles">
                <h2 className="sm-section-title" style={{ color: section.color }}>{section.title}</h2>
                <div className="sm-section-sub">{section.subtitle}</div>
              </div>
              {section.loginAs && (
                <div className="sm-creds" data-testid={`creds-${section.key}`}>
                  <div>
                    <div className="sm-creds-lbl">Email</div>
                    <div className="sm-creds-val">{section.loginAs.email}</div>
                  </div>
                  <button
                    className="sm-creds-copy"
                    onClick={() => copy(section.loginAs!.email, "email")}
                    data-testid={`button-copy-email-${section.key}`}
                  >Copy</button>
                  <div style={{ width: 1, height: 28, background: "rgba(255,255,255,0.08)" }} />
                  <div>
                    <div className="sm-creds-lbl">Password</div>
                    <div className="sm-creds-val">{section.loginAs.password}</div>
                  </div>
                  <button
                    className="sm-creds-copy"
                    onClick={() => copy(section.loginAs!.password, "password")}
                    data-testid={`button-copy-pass-${section.key}`}
                  >Copy</button>
                </div>
              )}
            </div>
            <div className="sm-routes">
              {section.routes.map((route) => {
                const card = (
                  <>
                    <div className="sm-route-row">
                      <div className="sm-route-name">{route.name}</div>
                      {route.badge && (
                        <span className={`sm-route-badge ${badgeClass(route.badge)}`}>{route.badge}</span>
                      )}
                    </div>
                    <div className="sm-route-path">{route.path}</div>
                    <div className="sm-route-desc">{route.desc}</div>
                  </>
                );
                return (
                  <Link
                    key={route.path}
                    href={route.path}
                    className="sm-route"
                    data-testid={`link-route-${section.key}-${route.path.replace(/[^a-z0-9]+/gi, '-')}`}
                  >
                    {card}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        <div className="sm-foot">
          FlyerFi Demo Map · Tip: Open this page in a separate tab during demos for quick portal switching.
        </div>
      </div>
      {toast && <div className="sm-toast" data-testid="toast-copy">{toast}</div>}
    </div>
  );
}
