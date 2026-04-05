import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/pages/admin/AdminLayout";

const css = `
  @keyframes gam-fadeInUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes gam-slideRight { from { width:0; } }
  @keyframes gam-dotPulse { 0%,100% { opacity:0.4; } 50% { opacity:1; } }

  .gam-fade-up { animation: gam-fadeInUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .gam-delay-1 { animation-delay:0.08s; }
  .gam-delay-2 { animation-delay:0.16s; }
  .gam-delay-3 { animation-delay:0.24s; }
  .gam-delay-4 { animation-delay:0.32s; }

  .gam-glass {
    background:rgba(15,23,42,0.6);
    border:0.5px solid rgba(255,255,255,0.08);
    border-radius:20px;
    backdrop-filter:blur(12px);
    -webkit-backdrop-filter:blur(12px);
  }

  .gam-stat-card {
    position:relative;
    overflow:hidden;
    transition:transform 0.25s cubic-bezier(0.22,1,0.36,1), box-shadow 0.25s ease;
  }
  .gam-stat-card:hover { transform:translateY(-2px); box-shadow:0 8px 32px rgba(0,0,0,0.3); }
  .gam-stat-card::before {
    content:'';
    position:absolute;
    top:0;left:0;right:0;
    height:1px;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,0.1),transparent);
  }

  .gam-tab-btn {
    position:relative;
    padding:10px 20px;
    font-size:13px;
    font-weight:700;
    letter-spacing:0.5px;
    color:rgba(255,255,255,0.4);
    background:transparent;
    border:0.5px solid transparent;
    border-radius:12px;
    cursor:pointer;
    transition:all 0.25s ease;
    white-space:nowrap;
    font-family:inherit;
  }
  .gam-tab-btn:hover { color:rgba(255,255,255,0.65); background:rgba(255,255,255,0.03); }
  .gam-tab-btn.gam-tab-active {
    color:#fff;
    background:rgba(59,130,246,0.12);
    border-color:rgba(59,130,246,0.3);
    box-shadow:0 0 20px rgba(59,130,246,0.1);
  }

  .gam-lb-row {
    border:0.5px solid rgba(255,255,255,0.04);
    border-radius:14px;
    padding:14px 18px;
    transition:all 0.2s ease;
    position:relative;
    overflow:hidden;
  }
  .gam-lb-row:hover {
    border-color:rgba(255,255,255,0.1) !important;
    background:rgba(255,255,255,0.03) !important;
    transform:translateX(4px);
  }
  .gam-lb-row::after {
    content:'';
    position:absolute;
    right:0;top:0;bottom:0;width:3px;
    border-radius:0 14px 14px 0;
    opacity:0;
    transition:opacity 0.2s;
  }
  .gam-lb-row:hover::after { opacity:1; }
  .gam-lb-row.gam-rank-1::after { background:#ffb800; }
  .gam-lb-row.gam-rank-2::after { background:#94a3b8; }
  .gam-lb-row.gam-rank-3::after { background:#cd7f32; }
  .gam-lb-row.gam-rank-other::after { background:#3b82f6; }

  .gam-progress-track {
    height:4px;
    border-radius:2px;
    background:rgba(255,255,255,0.06);
    overflow:hidden;
    margin-top:10px;
  }
  .gam-progress-fill {
    height:100%;
    border-radius:2px;
    animation:gam-slideRight 1s cubic-bezier(0.22,1,0.36,1) both;
  }

  .gam-tier-pill {
    display:inline-flex;
    align-items:center;
    gap:4px;
    padding:2px 8px;
    border-radius:20px;
    font-size:10px;
    font-weight:800;
    letter-spacing:0.5px;
    text-transform:uppercase;
    border:0.5px solid transparent;
  }
`;

interface GamStats {
  contractors: {
    totalActive: number;
    withAchievements: number;
    avgAchievementsPerContractor: number;
    longestStreak: number;
  };
  clients: {
    totalActive: number;
    withAchievements: number;
    avgCampaignsPerClient: number;
  };
  residents: {
    totalParticipants: number;
    totalScans: number;
    avgPointsPerParticipant: number;
    prizesRedeemed: number;
  };
}

interface LeaderboardEntry {
  rank: number;
  name: string;
  score: number;
  tier?: string;
}

function getRankColors(rank: number) {
  if (rank === 1) return { bg: "rgba(255,184,0,0.08)", border: "rgba(255,184,0,0.15)", badge: "rgba(255,184,0,0.15)", badgeText: "#ffb800", scoreColor: "#ffb800", bar: "linear-gradient(90deg,#ffb800,#fde68a)" };
  if (rank === 2) return { bg: "rgba(148,163,184,0.06)", border: "rgba(148,163,184,0.12)", badge: "rgba(148,163,184,0.12)", badgeText: "#94a3b8", scoreColor: "#cbd5e1", bar: "linear-gradient(90deg,#64748b,#94a3b8)" };
  if (rank === 3) return { bg: "rgba(205,127,50,0.06)", border: "rgba(205,127,50,0.12)", badge: "rgba(205,127,50,0.12)", badgeText: "#cd7f32", scoreColor: "#cd7f32", bar: "linear-gradient(90deg,#92400e,#cd7f32)" };
  return { bg: "rgba(255,255,255,0.01)", border: "rgba(255,255,255,0.04)", badge: "rgba(255,255,255,0.05)", badgeText: "rgba(255,255,255,0.5)", scoreColor: "rgba(255,255,255,0.7)", bar: "linear-gradient(90deg,rgba(59,130,246,0.5),rgba(59,130,246,0.25))" };
}

function getTierStyle(tier?: string) {
  const t = (tier ?? "").toLowerCase();
  if (t === "diamond" || t === "legend") return { bg: "rgba(139,92,246,0.12)", color: "#a78bfa", border: "rgba(139,92,246,0.25)" };
  if (t === "platinum" || t === "elite" || t === "enterprise") return { bg: "rgba(59,130,246,0.12)", color: "#60a5fa", border: "rgba(59,130,246,0.25)" };
  if (t === "gold" || t === "pro") return { bg: "rgba(255,184,0,0.1)", color: "#ffb800", border: "rgba(255,184,0,0.2)" };
  if (t === "growth" || t === "rising") return { bg: "rgba(16,185,129,0.1)", color: "#34d399", border: "rgba(16,185,129,0.2)" };
  return { bg: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.45)", border: "rgba(255,255,255,0.08)" };
}

function getRankMedal(rank: number): string | number {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return rank;
}

function StatRow({ label, value, valueColor }: { label: string; value: ReactNode; valueColor?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", fontWeight: 500 }}>{label}</span>
      <span style={{ fontSize: 14, fontWeight: 800, color: valueColor ?? "#fff" }}>{value}</span>
    </div>
  );
}

function ProgressBar({ pct, gradient }: { pct: number; gradient: string }) {
  return (
    <div className="gam-progress-track" style={{ marginTop: 4 }}>
      <div className="gam-progress-fill" style={{ width: `${Math.min(100, Math.max(2, pct))}%`, background: gradient }} />
    </div>
  );
}

function LeaderboardRows({ data, scoreLabel }: { data?: LeaderboardEntry[]; scoreLabel: string }) {
  if (!data || data.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "48px 0" }}>
        <div style={{ fontSize: 32, marginBottom: 12, opacity: 0.3 }}>🏆</div>
        <p style={{ color: "rgba(255,255,255,0.3)", fontSize: 13, fontWeight: 500 }}>No data available</p>
      </div>
    );
  }

  const maxScore = data[0]?.score || 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {data.map((entry, idx) => {
        const rc = getRankColors(entry.rank);
        const ts = getTierStyle(entry.tier);
        const barWidth = Math.max(8, (entry.score / maxScore) * 100);
        const rankClass = entry.rank <= 3 ? `gam-rank-${entry.rank}` : "gam-rank-other";
        const medal = getRankMedal(entry.rank);

        return (
          <div
            key={entry.rank}
            className={`gam-lb-row gam-fade-up ${rankClass}`}
            style={{
              background: rc.bg,
              borderColor: rc.border,
              animationDelay: `${idx * 0.05}s`,
            }}
            data-testid={`lb-row-${entry.rank}`}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{
                  width: 38, height: 38, borderRadius: 12,
                  background: rc.badge,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: entry.rank <= 3 ? 18 : 14,
                  fontWeight: 800,
                  color: rc.badgeText,
                  flexShrink: 0,
                }}>
                  {medal}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", lineHeight: 1.2 }}>{entry.name}</div>
                  {entry.tier && (
                    <span
                      className="gam-tier-pill"
                      style={{ background: ts.bg, color: ts.color, borderColor: ts.border, marginTop: 4 }}
                    >
                      {entry.tier}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: 20, fontWeight: 900, color: rc.scoreColor, lineHeight: 1 }}>
                  {entry.score.toLocaleString()}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", fontWeight: 600, marginTop: 2 }}>
                  {scoreLabel}
                </div>
              </div>
            </div>
            <div className="gam-progress-track">
              <div
                className="gam-progress-fill"
                style={{ width: `${barWidth}%`, background: rc.bar, animationDelay: `${idx * 0.08 + 0.2}s` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const TABS = [
  { id: "contractors", label: "👷 Contractor Leaderboard" },
  { id: "clients", label: "🏢 Client Leaderboard" },
  { id: "residents", label: "🎯 Scavenger Hunt" },
] as const;

type TabId = typeof TABS[number]["id"];

export default function AdminGamificationPage() {
  const [activeTab, setActiveTab] = useState<TabId>("contractors");

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = css;
    document.head.appendChild(el);
    return () => { try { document.head.removeChild(el); } catch {} };
  }, []);

  const { data: stats } = useQuery<GamStats>({
    queryKey: ["admin-gamification-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/gamification/stats", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const { data: contractorLeaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["admin-contractor-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/gamification/contractor-leaderboard", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: clientLeaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["admin-client-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/gamification/client-leaderboard", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: residentLeaderboard } = useQuery<LeaderboardEntry[]>({
    queryKey: ["admin-resident-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/admin/gamification/resident-leaderboard", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const contractorAchRate = stats
    ? Math.round((stats.contractors.withAchievements / Math.max(1, stats.contractors.totalActive)) * 100)
    : 0;
  const clientEngRate = stats
    ? Math.round((stats.clients.withAchievements / Math.max(1, stats.clients.totalActive)) * 100)
    : 0;
  const prizeRate = stats
    ? Math.round((stats.residents.prizesRedeemed / Math.max(1, stats.residents.totalParticipants)) * 100)
    : 0;

  return (
    <AdminLayout>
      {/* ── Page header ── */}
      <div className="gam-fade-up" style={{ marginBottom: 32, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{
          width: 44, height: 44, borderRadius: 14,
          background: "linear-gradient(135deg,rgba(255,184,0,0.15),rgba(245,158,11,0.08))",
          border: "0.5px solid rgba(255,184,0,0.2)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 22,
        }}>🏆</div>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 900, letterSpacing: -0.5, color: "#fff", lineHeight: 1.1 }}>
            Gamification Dashboard
          </h1>
          <p style={{ fontSize: 13, color: "rgba(255,255,255,0.38)", fontWeight: 500, marginTop: 4 }}>
            Monitor achievements, leaderboards, and engagement across all user types
          </p>
        </div>
      </div>

      {/* ── Stats cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 18, marginBottom: 28 }}>

        {/* Contractors */}
        <div className="gam-glass gam-stat-card gam-fade-up gam-delay-1" style={{ padding: 0 }}>
          <div style={{ padding: "18px 20px 14px", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(59,130,246,0.12)", border: "0.5px solid rgba(59,130,246,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: -0.2 }}>Contractors</span>
              <span className="gam-tier-pill" style={{ marginLeft: "auto", background: "rgba(59,130,246,0.1)", color: "#60a5fa", borderColor: "rgba(59,130,246,0.25)" }}>Active</span>
            </div>
          </div>
          <div style={{ padding: "16px 20px 20px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <StatRow label="Active Contractors" value={stats?.contractors.totalActive ?? "—"} />
              <StatRow label="With Achievements" value={stats?.contractors.withAchievements ?? "—"} />
              <StatRow label="Avg Achievements" value={stats ? stats.contractors.avgAchievementsPerContractor.toFixed(1) : "—"} />
              <StatRow label="Longest Streak" value={stats ? `${stats.contractors.longestStreak} days 🔥` : "—"} valueColor="#ffb800" />
              <ProgressBar pct={contractorAchRate} gradient="linear-gradient(90deg,#3b82f6,#60a5fa)" />
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", fontWeight: 600 }}>{contractorAchRate}% achievement rate</div>
            </div>
          </div>
        </div>

        {/* Clients */}
        <div className="gam-glass gam-stat-card gam-fade-up gam-delay-2" style={{ padding: 0 }}>
          <div style={{ padding: "18px 20px 14px", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(16,185,129,0.12)", border: "0.5px solid rgba(16,185,129,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
              </div>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: -0.2 }}>Clients</span>
              <span className="gam-tier-pill" style={{ marginLeft: "auto", background: "rgba(16,185,129,0.1)", color: "#34d399", borderColor: "rgba(16,185,129,0.25)" }}>Growing</span>
            </div>
          </div>
          <div style={{ padding: "16px 20px 20px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <StatRow label="Active Clients" value={stats?.clients.totalActive ?? "—"} />
              <StatRow label="With Achievements" value={stats?.clients.withAchievements ?? "—"} />
              <StatRow label="Avg Campaigns" value={stats ? stats.clients.avgCampaignsPerClient.toFixed(1) : "—"} />
              <StatRow label="Engagement Rate" value={stats ? `${clientEngRate}%` : "—"} valueColor="#10b981" />
              <ProgressBar pct={clientEngRate} gradient="linear-gradient(90deg,#10b981,#34d399)" />
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", fontWeight: 600 }}>{clientEngRate}% engagement rate</div>
            </div>
          </div>
        </div>

        {/* Scavenger Hunt */}
        <div className="gam-glass gam-stat-card gam-fade-up gam-delay-3" style={{ padding: 0 }}>
          <div style={{ padding: "18px 20px 14px", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(255,184,0,0.12)", border: "0.5px solid rgba(255,184,0,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffb800" strokeWidth="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5C6 4 6 7 6 7"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5C18 4 18 7 18 7"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
              </div>
              <span style={{ fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: -0.2 }}>Scavenger Hunt</span>
              <span className="gam-tier-pill" style={{ marginLeft: "auto", background: "rgba(255,184,0,0.1)", color: "#ffb800", borderColor: "rgba(255,184,0,0.25)" }}>Live</span>
            </div>
          </div>
          <div style={{ padding: "16px 20px 20px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <StatRow label="Participants" value={stats?.residents.totalParticipants ?? "—"} />
              <StatRow label="Total Scans" value={stats?.residents.totalScans.toLocaleString() ?? "—"} />
              <StatRow label="Avg Points" value={stats ? Math.round(stats.residents.avgPointsPerParticipant) : "—"} />
              <StatRow label="Prizes Redeemed" value={stats?.residents.prizesRedeemed ?? "—"} valueColor="#10b981" />
              <ProgressBar pct={prizeRate} gradient="linear-gradient(90deg,#ffb800,#fde68a)" />
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.25)", fontWeight: 600 }}>{prizeRate}% prize redemption rate</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Leaderboard ── */}
      <div className="gam-glass gam-fade-up gam-delay-4" style={{ padding: 0, overflow: "hidden" }}>
        {/* Tab bar */}
        <div style={{ padding: "20px 24px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, paddingBottom: 16 }}>
            {TABS.map((tab) => (
              <button
                key={tab.id}
                className={`gam-tab-btn${activeTab === tab.id ? " gam-tab-active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                data-testid={`tab-${tab.id}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content */}
        <div style={{ padding: 24 }}>
          {activeTab === "contractors" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: -0.3 }}>Top Contractors</h3>
                <span className="gam-tier-pill" style={{ background: "rgba(59,130,246,0.1)", color: "#60a5fa", borderColor: "rgba(59,130,246,0.2)", fontSize: 11, padding: "4px 12px" }}>🏅 Jobs Completed</span>
              </div>
              <LeaderboardRows data={contractorLeaderboard} scoreLabel="jobs" />
            </div>
          )}
          {activeTab === "clients" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: -0.3 }}>Top Clients</h3>
                <span className="gam-tier-pill" style={{ background: "rgba(16,185,129,0.1)", color: "#34d399", borderColor: "rgba(16,185,129,0.2)", fontSize: 11, padding: "4px 12px" }}>📊 Campaign Score</span>
              </div>
              <LeaderboardRows data={clientLeaderboard} scoreLabel="score" />
            </div>
          )}
          {activeTab === "residents" && (
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: -0.3 }}>Top Hunters</h3>
                <span className="gam-tier-pill" style={{ background: "rgba(255,184,0,0.1)", color: "#ffb800", borderColor: "rgba(255,184,0,0.2)", fontSize: 11, padding: "4px 12px" }}>🪙 Points</span>
              </div>
              <LeaderboardRows data={residentLeaderboard} scoreLabel="pts" />
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
