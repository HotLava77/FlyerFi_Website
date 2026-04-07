import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy, Award, Target, Zap, Crown, Medal,
  TrendingUp, Users, ChevronUp, Sparkles, BarChart3, Flag,
} from "lucide-react";

interface ClientStats {
  totalCampaigns: number;
  totalHomesReached: number;
  totalScans: number;
  totalLeads: number;
  avgRoi: number;
  rank: number;
}

interface ClientLeaderboardEntry {
  rank: number;
  businessName: string;
  totalCampaigns: number;
  totalScans: number;
  totalLeads: number;
  avgRoi: number;
  isCurrentUser: boolean;
}

interface ClientAchievement {
  id: string;
  type: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
  unlockedAt: string;
}

type Period = "all_time" | "monthly" | "weekly";

const BADGE_CATALOG = [
  { key: "first-campaign", name: "First Campaign", tier: "bronze", icon: "🎯", description: "Create your first campaign" },
  { key: "century",        name: "Century",        tier: "silver", icon: "💯", description: "Reach 100 homes in one campaign" },
  { key: "viral",          name: "Viral",          tier: "silver", icon: "📊", description: "Get 50+ QR scans on one campaign" },
  { key: "five-star",      name: "5-Star Client",  tier: "gold",   icon: "🌟", description: "Maintain 5.0 avg contractor rating" },
  { key: "hot-streak",     name: "Hot Streak",     tier: "gold",   icon: "🔥", description: "3 successful campaigns in a row" },
  { key: "top-10",         name: "Top 10",         tier: "platinum", icon: "👑", description: "Reach top 10 on the leaderboard" },
];

const TIER_COLORS: Record<string, string> = {
  bronze:   "from-amber-700 to-amber-500",
  silver:   "from-slate-400 to-slate-200",
  gold:     "from-yellow-500 to-yellow-300",
  platinum: "from-cyan-400 to-purple-400",
};

const TIER_GLOW: Record<string, string> = {
  bronze:   "rgba(180,100,30,0.35)",
  silver:   "rgba(180,190,200,0.3)",
  gold:     "rgba(220,170,0,0.4)",
  platinum: "rgba(100,200,255,0.45)",
};

export default function ClientGamificationPage() {
  const [period, setPeriod] = useState<Period>("all_time");

  useEffect(() => {
    if (document.getElementById("compete-styles")) return;
    const style = document.createElement("style");
    style.id = "compete-styles";
    style.textContent = `
      .glass-card {
        background: rgba(15,23,42,0.6);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border: 1px solid rgba(255,255,255,0.07);
        border-radius: 16px;
      }
      .glass-card-sm {
        background: rgba(15,23,42,0.55);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1px solid rgba(255,255,255,0.06);
        border-radius: 12px;
      }
      .animate-fade-in-up {
        animation: fadeInUp 0.55s ease both;
      }
      @keyframes fadeInUp {
        from { opacity:0; transform:translateY(18px); }
        to   { opacity:1; transform:translateY(0); }
      }
      .delay-1 { animation-delay: 0.05s; }
      .delay-2 { animation-delay: 0.10s; }
      .delay-3 { animation-delay: 0.15s; }
      .delay-4 { animation-delay: 0.20s; }
      .delay-5 { animation-delay: 0.25s; }
      .delay-6 { animation-delay: 0.30s; }
      .delay-7 { animation-delay: 0.35s; }
      @keyframes shimmer {
        0%   { background-position: -400px 0; }
        100% { background-position: 400px 0; }
      }
      .progress-shimmer {
        background: linear-gradient(
          90deg,
          rgba(56,189,248,0.15) 25%,
          rgba(56,189,248,0.4)  50%,
          rgba(56,189,248,0.15) 75%
        );
        background-size: 400px 100%;
        animation: shimmer 2s infinite linear;
      }
      .badge-card {
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        cursor: default;
      }
      .badge-card:hover {
        transform: scale(1.06);
      }
      .leaderboard-row {
        transition: background 0.15s ease;
        border-radius: 10px;
      }
      .leaderboard-row:hover {
        background: rgba(56,189,248,0.06);
      }
      .tab-btn {
        padding: 6px 18px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        color: rgba(148,163,184,0.85);
        background: transparent;
        border: 1px solid transparent;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .tab-btn:hover {
        color: #e2e8f0;
        background: rgba(255,255,255,0.04);
      }
      .tab-btn.active {
        color: #38bdf8;
        background: rgba(56,189,248,0.1);
        border-color: rgba(56,189,248,0.25);
      }
    `;
    document.head.appendChild(style);
  }, []);

  const { data: stats } = useQuery<ClientStats>({
    queryKey: ["client-gamification-stats"],
    queryFn: async () => {
      const res = await fetch("/api/client/gamification-stats", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const { data: leaderboard } = useQuery<ClientLeaderboardEntry[]>({
    queryKey: ["client-leaderboard", period],
    queryFn: async () => {
      const res = await fetch(`/api/client/leaderboard?period=${period}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch leaderboard");
      return res.json();
    },
  });

  const { data: achievements } = useQuery<ClientAchievement[]>({
    queryKey: ["client-achievements"],
    queryFn: async () => {
      const res = await fetch("/api/client/achievements", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch achievements");
      return res.json();
    },
  });

  const earnedIds = useMemo(() => new Set((achievements ?? []).map((a) => a.id.split("-").slice(0, -1).join("-"))), [achievements]);

  const weeklyChallenge = useMemo(() => {
    if (!stats || stats.totalCampaigns === 0)
      return { label: "Launch First Campaign", desc: "Create your first campaign to get on the board", pct: 0, target: 1, current: 0 };
    if (stats.totalScans < 50)
      return { label: "Push for 50 Scans", desc: "Drive QR scan engagement across your campaigns", pct: Math.min(100, Math.round((stats.totalScans / 50) * 100)), target: 50, current: stats.totalScans };
    if (stats.avgRoi < 3)
      return { label: "Boost ROI to 3×", desc: "Optimize your campaign targeting for better returns", pct: Math.min(100, Math.round((stats.avgRoi / 3) * 100)), target: 3, current: +stats.avgRoi.toFixed(1) };
    return { label: "Climb Top 10", desc: "You're close — push into the elite leaderboard tier", pct: Math.min(100, Math.max(0, Math.round(((50 - Math.min(stats.rank, 50)) / 40) * 100))), target: 10, current: stats.rank };
  }, [stats]);

  const myIdx = (leaderboard ?? []).findIndex((e) => e.isCurrentUser);
  const rivalAbove = myIdx > 0 ? leaderboard![myIdx - 1] : null;
  const rivalBelow = myIdx >= 0 && myIdx < (leaderboard?.length ?? 0) - 1 ? leaderboard![myIdx + 1] : null;
  const me = myIdx >= 0 ? leaderboard![myIdx] : null;

  const rivalPct = rivalAbove && me
    ? Math.min(99, Math.round((me.totalScans / Math.max(1, rivalAbove.totalScans)) * 100))
    : 0;

  const statCards = [
    { icon: <Trophy  className="w-5 h-5" />, label: "Leaderboard Rank",  value: stats ? `#${stats.rank}` : "—",        color: "#f59e0b", glow: "rgba(245,158,11,0.3)" },
    { icon: <Flag    className="w-5 h-5" />, label: "Campaigns Run",     value: stats?.totalCampaigns ?? "—",          color: "#38bdf8", glow: "rgba(56,189,248,0.3)" },
    { icon: <Users   className="w-5 h-5" />, label: "Homes Reached",     value: stats ? stats.totalHomesReached.toLocaleString() : "—", color: "#a78bfa", glow: "rgba(167,139,250,0.3)" },
    { icon: <Target  className="w-5 h-5" />, label: "QR Scans",          value: stats?.totalScans ?? "—",              color: "#34d399", glow: "rgba(52,211,153,0.3)" },
    { icon: <TrendingUp className="w-5 h-5"/>, label: "Avg ROI",         value: stats ? `${stats.avgRoi.toFixed(1)}×` : "—", color: "#fb7185", glow: "rgba(251,113,133,0.3)" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0a0e1a", padding: "32px 28px", fontFamily: "sans-serif", color: "#e2e8f0" }}>

      {/* ── Header ── */}
      <div className="animate-fade-in-up" style={{ marginBottom: 32, display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
            <Sparkles className="w-6 h-6" style={{ color: "#38bdf8" }} />
            <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, background: "linear-gradient(90deg,#e2e8f0,#38bdf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Compete
            </h1>
          </div>
          <p style={{ color: "#94a3b8", fontSize: 14, margin: 0 }}>Track your rank, unlock badges, and outpace the competition.</p>
        </div>

        {/* Next Best Move */}
        <div className="glass-card-sm animate-fade-in-up delay-1" style={{ padding: "14px 18px", minWidth: 260 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.08em", color: "#38bdf8", textTransform: "uppercase", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
            <Zap className="w-3 h-3" /> Next Best Move
          </div>
          <div style={{ fontWeight: 600, fontSize: 14, color: "#f1f5f9", marginBottom: 4 }}>{weeklyChallenge.label}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>{weeklyChallenge.desc}</div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 14, marginBottom: 28 }}>
        {statCards.map((s, i) => (
          <div key={s.label} className={`glass-card animate-fade-in-up delay-${i + 1}`} style={{ padding: "20px 18px", boxShadow: `0 0 20px ${s.glow}` }}>
            <div style={{ color: s.color, marginBottom: 10 }}>{s.icon}</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", lineHeight: 1 }}>{s.value}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 5 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Strategy Row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 28 }}>

        {/* Rival Watch */}
        <div className="glass-card animate-fade-in-up delay-3" style={{ padding: "22px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
            <ChevronUp className="w-4 h-4" style={{ color: "#f59e0b" }} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Rival Watch</span>
          </div>

          {rivalAbove && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>#{rivalAbove.rank} — Above you</div>
              <div style={{ fontWeight: 600, fontSize: 13, color: "#f8fafc", marginBottom: 6 }}>{rivalAbove.businessName}</div>
              <div style={{ marginBottom: 4 }}>
                <div style={{ height: 6, background: "rgba(255,255,255,0.07)", borderRadius: 99, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${rivalPct}%`, background: "linear-gradient(90deg,#38bdf8,#818cf8)", borderRadius: 99, transition: "width 0.6s ease" }} />
                </div>
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>You're at {rivalPct}% of their scan count ({me?.totalScans ?? 0} / {rivalAbove.totalScans})</div>
            </div>
          )}

          {me && (
            <div style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(56,189,248,0.08)", border: "1px solid rgba(56,189,248,0.2)", marginBottom: 10 }}>
              <div style={{ fontSize: 11, color: "#38bdf8", marginBottom: 2 }}>You — #{me.rank}</div>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{me.businessName}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{me.totalScans} scans · {me.totalCampaigns} campaigns</div>
            </div>
          )}

          {rivalBelow && (
            <div>
              <div style={{ fontSize: 11, color: "#64748b", marginBottom: 2 }}>#{rivalBelow.rank} — Behind you</div>
              <div style={{ fontWeight: 500, fontSize: 13, color: "#94a3b8" }}>{rivalBelow.businessName}</div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{rivalBelow.totalScans} scans</div>
            </div>
          )}

          {!me && (
            <div style={{ color: "#64748b", fontSize: 13 }}>Run a campaign to appear on the leaderboard.</div>
          )}
        </div>

        {/* Weekly Focus Challenge */}
        <div className="glass-card animate-fade-in-up delay-4" style={{ padding: "22px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18 }}>
            <BarChart3 className="w-4 h-4" style={{ color: "#a78bfa" }} />
            <span style={{ fontWeight: 600, fontSize: 14 }}>Weekly Focus Challenge</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 18, color: "#f1f5f9", marginBottom: 6 }}>{weeklyChallenge.label}</div>
          <div style={{ fontSize: 12, color: "#64748b", marginBottom: 18 }}>{weeklyChallenge.desc}</div>

          {/* Shimmer progress bar */}
          <div style={{ position: "relative", marginBottom: 10 }}>
            <div style={{ height: 10, background: "rgba(255,255,255,0.06)", borderRadius: 99, overflow: "hidden" }}>
              <div
                className="progress-shimmer"
                style={{
                  height: "100%",
                  width: `${weeklyChallenge.pct}%`,
                  borderRadius: 99,
                  transition: "width 0.8s ease",
                  position: "relative",
                }}
              />
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#94a3b8" }}>
            <span>{weeklyChallenge.current} / {weeklyChallenge.target}</span>
            <span style={{ color: "#38bdf8", fontWeight: 600 }}>{weeklyChallenge.pct}%</span>
          </div>

          {/* Badge Progress teaser */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>Badge Progress</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {BADGE_CATALOG.slice(0, 4).map((b) => {
                const unlocked = earnedIds.has(b.key);
                return (
                  <div key={b.key} title={b.description} style={{
                    padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600,
                    background: unlocked ? `rgba(56,189,248,0.12)` : "rgba(255,255,255,0.04)",
                    border: `1px solid ${unlocked ? "rgba(56,189,248,0.25)" : "rgba(255,255,255,0.06)"}`,
                    color: unlocked ? "#38bdf8" : "#475569",
                  }}>
                    {b.icon} {b.name}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Achievements + Badge Gallery ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <Award className="w-4 h-4" style={{ color: "#f59e0b" }} />
          <span style={{ fontWeight: 600, fontSize: 15 }}>Achievements & Badge Gallery</span>
          {achievements && achievements.length > 0 && (
            <span style={{ marginLeft: 8, padding: "2px 10px", borderRadius: 99, background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.25)", fontSize: 11, color: "#f59e0b", fontWeight: 700 }}>
              {achievements.length} Earned
            </span>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 14 }}>
          {BADGE_CATALOG.map((badge, i) => {
            const unlocked = earnedIds.has(badge.key);
            const achievement = (achievements ?? []).find((a) => a.id.startsWith(badge.key));
            return (
              <div
                key={badge.key}
                className={`badge-card glass-card animate-fade-in-up delay-${Math.min(i + 1, 7)}`}
                style={{
                  padding: "20px 16px",
                  textAlign: "center",
                  opacity: unlocked ? 1 : 0.45,
                  boxShadow: unlocked ? `0 0 22px ${TIER_GLOW[badge.tier]}` : "none",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {unlocked && (
                  <div style={{
                    position: "absolute", top: 8, right: 8,
                    background: "rgba(56,189,248,0.15)", borderRadius: 99, padding: "2px 6px",
                    fontSize: 9, color: "#38bdf8", fontWeight: 700, letterSpacing: "0.06em",
                  }}>✓ EARNED</div>
                )}
                <div style={{ fontSize: 34, marginBottom: 10 }}>{badge.icon}</div>
                <div style={{
                  fontSize: 11, fontWeight: 700, marginBottom: 4,
                  background: `linear-gradient(90deg,var(--from),var(--to))`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: unlocked ? "transparent" : "unset",
                  color: unlocked ? "unset" : "#475569",
                  backgroundImage: unlocked ? `linear-gradient(90deg,${TIER_COLORS[badge.tier].replace("from-","").split(" to-")[0]},${TIER_COLORS[badge.tier].replace("from-","").split(" to-")[1]})` : "none",
                  letterSpacing: "0.04em",
                }}>{badge.name}</div>
                <div style={{ fontSize: 10, color: "#64748b", lineHeight: 1.4 }}>{badge.description}</div>
                <div style={{
                  marginTop: 10, padding: "2px 8px", borderRadius: 99, display: "inline-block",
                  fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase",
                  background: unlocked ? `rgba(${badge.tier === "bronze" ? "180,100,30" : badge.tier === "silver" ? "180,190,200" : badge.tier === "gold" ? "220,170,0" : "100,200,255"},0.12)` : "rgba(255,255,255,0.04)",
                  color: unlocked ? (badge.tier === "bronze" ? "#cd7f32" : badge.tier === "silver" ? "#c0c0c0" : badge.tier === "gold" ? "#ffd700" : "#a0f0ff") : "#334155",
                }}>{badge.tier}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Leaderboard ── */}
      <div className="glass-card animate-fade-in-up delay-5" style={{ padding: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Crown className="w-4 h-4" style={{ color: "#f59e0b" }} />
            <span style={{ fontWeight: 600, fontSize: 15 }}>Leaderboard</span>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {(["all_time", "monthly", "weekly"] as Period[]).map((p) => (
              <button key={p} onClick={() => setPeriod(p)} className={`tab-btn${period === p ? " active" : ""}`}>
                {p === "all_time" ? "All Time" : p === "monthly" ? "Monthly" : "Weekly"}
              </button>
            ))}
          </div>
        </div>

        {/* Column headers */}
        <div style={{ display: "grid", gridTemplateColumns: "48px 1fr 80px 80px 80px", gap: 8, padding: "0 12px 10px", borderBottom: "1px solid rgba(255,255,255,0.06)", fontSize: 11, color: "#475569", letterSpacing: "0.06em", textTransform: "uppercase" }}>
          <span style={{ textAlign: "center" }}>#</span>
          <span>Business</span>
          <span style={{ textAlign: "right" }}>Scans</span>
          <span style={{ textAlign: "right" }}>Campaigns</span>
          <span style={{ textAlign: "right" }}>ROI</span>
        </div>

        {(leaderboard ?? []).length === 0 && (
          <div style={{ padding: "32px 0", textAlign: "center", color: "#475569", fontSize: 14 }}>No data yet — run a campaign to appear here.</div>
        )}

        {(leaderboard ?? []).slice(0, 25).map((entry) => {
          const rankIcon = entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : null;
          return (
            <div
              key={entry.rank}
              className="leaderboard-row"
              style={{
                display: "grid",
                gridTemplateColumns: "48px 1fr 80px 80px 80px",
                gap: 8,
                padding: "10px 12px",
                background: entry.isCurrentUser ? "rgba(56,189,248,0.06)" : "transparent",
                border: entry.isCurrentUser ? "1px solid rgba(56,189,248,0.15)" : "1px solid transparent",
                marginBottom: 2,
              }}
            >
              <span style={{ textAlign: "center", fontSize: entry.rank <= 3 ? 18 : 13, fontWeight: 700, color: entry.rank <= 3 ? "#f59e0b" : "#64748b", lineHeight: "24px" }}>
                {rankIcon ?? `#${entry.rank}`}
              </span>
              <span style={{ fontWeight: entry.isCurrentUser ? 700 : 500, color: entry.isCurrentUser ? "#38bdf8" : "#e2e8f0", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                {entry.businessName}
                {entry.isCurrentUser && <span style={{ fontSize: 9, padding: "1px 6px", borderRadius: 99, background: "rgba(56,189,248,0.15)", color: "#38bdf8", letterSpacing: "0.06em" }}>YOU</span>}
              </span>
              <span style={{ textAlign: "right", fontSize: 13, color: "#94a3b8" }}>{entry.totalScans.toLocaleString()}</span>
              <span style={{ textAlign: "right", fontSize: 13, color: "#94a3b8" }}>{entry.totalCampaigns}</span>
              <span style={{ textAlign: "right", fontSize: 13, color: entry.avgRoi >= 3 ? "#34d399" : "#94a3b8" }}>{entry.avgRoi.toFixed(1)}×</span>
            </div>
          );
        })}
      </div>

    </div>
  );
}
