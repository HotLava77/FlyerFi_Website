import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy,
  Award,
  Target,
  Zap,
  Crown,
  Medal,
  TrendingUp,
  Users,
  ChevronUp,
  Sparkles,
  BarChart3,
  Flag,
} from "lucide-react";

const css = `
  @keyframes fadeInUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
  @keyframes shimmer { 0% { background-position:-200% 0; } 100% { background-position:200% 0; } }

  .glass-card {
    background: rgba(15,23,42,0.6);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 20px;
  }
  .glass-card-sm {
    background: rgba(15,23,42,0.6);
    backdrop-filter: blur(12px);
    border: 1px solid rgba(255,255,255,0.08);
    border-radius: 16px;
  }

  .animate-fade-in-up { animation: fadeInUp 0.5s ease-out forwards; }
  .delay-1 { animation-delay:0.06s; opacity:0; }
  .delay-2 { animation-delay:0.12s; opacity:0; }
  .delay-3 { animation-delay:0.18s; opacity:0; }
  .delay-4 { animation-delay:0.24s; opacity:0; }
  .delay-5 { animation-delay:0.30s; opacity:0; }
  .delay-6 { animation-delay:0.36s; opacity:0; }
  .delay-7 { animation-delay:0.42s; opacity:0; }

  .progress-shimmer {
    background: linear-gradient(90deg,#3b82f6,#8b5cf6,#2dd4bf,#3b82f6);
    background-size: 200% 100%;
    animation: shimmer 2s linear infinite;
  }

  .badge-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
  .badge-card:hover { transform: scale(1.03); }

  .leaderboard-row { transition: background 0.2s ease; }
  .leaderboard-row:hover { background: rgba(255,255,255,0.04) !important; }

  .tab-btn {
    padding: 8px 16px;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 500;
    cursor: pointer;
    border: none;
    background: transparent;
    color: rgba(254,254,253,0.6);
    font-family: inherit;
    transition: all 0.2s ease;
  }
  .tab-btn:hover { background: rgba(255,255,255,0.06); color: #fefefd; }
  .tab-btn.active { background: rgba(112,139,252,0.18); color: #fefefd; }
`;

interface ClientAchievement {
  id: string;
  type: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
  unlockedAt: string;
}

interface ClientLeaderboardEntry {
  rank: number;
  businessName: string;
  totalCampaigns: number;
  totalScans: number;
  totalLeads: number;
  avgRoi: number;
  isCurrentUser?: boolean;
}

interface ClientStats {
  totalCampaigns: number;
  totalHomesReached: number;
  totalScans: number;
  totalLeads: number;
  avgRoi: number;
  rank: number;
}

type LeaderboardPeriod = "all_time" | "monthly" | "weekly";

const ALL_BADGES = [
  {
    icon: "🎯",
    name: "First Campaign",
    description: "Create your first campaign",
    tier: "bronze",
  },
  {
    icon: "💯",
    name: "Century",
    description: "Reach 100 homes in a single campaign",
    tier: "silver",
  },
  {
    icon: "📊",
    name: "Viral",
    description: "Get 50+ QR scans on one campaign",
    tier: "silver",
  },
  {
    icon: "🌟",
    name: "5-Star Client",
    description: "Maintain 5.0 average contractor rating",
    tier: "gold",
  },
  {
    icon: "🔥",
    name: "Hot Streak",
    description: "3 successful campaigns in a row",
    tier: "gold",
  },
  {
    icon: "👑",
    name: "Top 10",
    description: "Reach top 10 on the leaderboard",
    tier: "platinum",
  },
];

function tierColor(tier: string) {
  switch (tier) {
    case "platinum":
      return "#E5E4E2";
    case "gold":
      return "#FFD700";
    case "silver":
      return "#C0C0C0";
    case "bronze":
      return "#CD7F32";
    default:
      return "#708bfc";
  }
}

function tierBorder(tier: string) {
  switch (tier) {
    case "platinum":
      return "rgba(229,228,226,0.19)";
    case "gold":
      return "rgba(255,215,0,0.19)";
    case "silver":
      return "rgba(192,192,192,0.19)";
    case "bronze":
      return "rgba(205,127,50,0.19)";
    default:
      return "rgba(112,139,252,0.19)";
  }
}

function tierGlow(tier: string) {
  switch (tier) {
    case "platinum":
      return "0 0 24px rgba(229,228,226,0.12)";
    case "gold":
      return "0 0 24px rgba(255,215,0,0.12)";
    case "silver":
      return "0 0 24px rgba(192,192,192,0.12)";
    case "bronze":
      return "0 0 24px rgba(205,127,50,0.12)";
    default:
      return "0 0 24px rgba(112,139,252,0.12)";
  }
}

function tierIcon(tier: string) {
  switch (tier) {
    case "platinum":
      return <Crown className="h-3 w-3" />;
    case "gold":
      return <Trophy className="h-3 w-3" />;
    case "silver":
      return <Medal className="h-3 w-3" />;
    case "bronze":
      return <Award className="h-3 w-3" />;
    default:
      return <Target className="h-3 w-3" />;
  }
}

function StatCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  accent: string;
}) {
  return (
    <div className="glass-card-sm p-5">
      <div className="flex items-center gap-3">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{ background: `${accent}18`, border: `1px solid ${accent}22` }}
        >
          {icon}
        </div>
        <div>
          <p className="text-sm" style={{ color: "rgba(254,254,253,0.6)" }}>
            {label}
          </p>
          <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
            {value}
          </p>
        </div>
      </div>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  accent,
}: {
  label: string;
  value: ReactNode;
  accent: string;
}) {
  return (
    <div
      className="rounded-xl p-3"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <p className="text-xs mb-1" style={{ color: "rgba(254,254,253,0.48)" }}>
        {label}
      </p>
      <p className="font-bold" style={{ color: accent }}>
        {value}
      </p>
    </div>
  );
}

function Spinner() {
  return (
    <div className="flex items-center justify-center h-32">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
    </div>
  );
}

export default function ClientGamificationPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all_time");

  useEffect(() => {
    const el = document.createElement("style");
    el.id = "compete-styles";
    el.textContent = css;
    if (!document.getElementById("compete-styles"))
      document.head.appendChild(el);
    return () => {
      try {
        document.head.removeChild(el);
      } catch {}
    };
  }, []);

  const { data: achievements, isLoading: achievementsLoading } = useQuery<
    ClientAchievement[]
  >({
    queryKey: ["client-achievements"],
    queryFn: async () => {
      const res = await fetch("/api/client/achievements", {
        credentials: "include",
      });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<
    ClientLeaderboardEntry[]
  >({
    queryKey: ["client-leaderboard", period],
    queryFn: async () => {
      const res = await fetch(`/api/client/leaderboard?period=${period}`, {
        credentials: "include",
      });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: stats } = useQuery<ClientStats>({
    queryKey: ["client-gamification-stats"],
    queryFn: async () => {
      const res = await fetch("/api/client/gamification-stats", {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const unlockedNames = useMemo(
    () => new Set((achievements ?? []).map((a) => a.name)),
    [achievements],
  );
  const currentUser = useMemo(
    () => leaderboard?.find((e) => e.isCurrentUser),
    [leaderboard],
  );

  const rivalAbove = useMemo(() => {
    if (!leaderboard || !currentUser) return null;
    const idx = leaderboard.findIndex((x) => x.isCurrentUser);
    return idx > 0 ? leaderboard[idx - 1] : null;
  }, [leaderboard, currentUser]);

  const rivalBelow = useMemo(() => {
    if (!leaderboard || !currentUser) return null;
    const idx = leaderboard.findIndex((x) => x.isCurrentUser);
    return idx >= 0 && idx < leaderboard.length - 1
      ? leaderboard[idx + 1]
      : null;
  }, [leaderboard, currentUser]);

  const unlockedCount = achievements?.length ?? 0;
  const badgePct = Math.min((unlockedCount / ALL_BADGES.length) * 100, 100);
  const nextBadge = useMemo(
    () => ALL_BADGES.find((b) => !unlockedNames.has(b.name)) ?? null,
    [unlockedNames],
  );

  const weeklyChallenge = useMemo(() => {
    if (!stats) return null;
    if (stats.totalCampaigns === 0)
      return {
        title: "Launch Your First Campaign",
        description:
          "Start competing by creating your first campaign this week.",
        progressText: "0 / 1 campaigns",
        percent: 0,
      };
    if (stats.totalScans < 50)
      return {
        title: "Push for 50 Scans",
        description: "Your next visibility milestone is 50 total QR scans.",
        progressText: `${stats.totalScans} / 50 scans`,
        percent: Math.min((stats.totalScans / 50) * 100, 100),
      };
    if (stats.avgRoi < 3)
      return {
        title: "Boost ROI to 3.0x",
        description:
          "Optimize campaign targeting and creative to raise conversion.",
        progressText: `${stats.avgRoi.toFixed(1)} / 3.0x ROI`,
        percent: Math.min((stats.avgRoi / 3) * 100, 100),
      };
    return {
      title: "Climb Into the Top 10",
      description:
        "You're in performance mode. Push harder and move up the board.",
      progressText: `Current rank: #${stats.rank}`,
      percent: stats.rank <= 10 ? 100 : Math.max(10, 100 - stats.rank * 3),
    };
  }, [stats]);

  const nextBestMove = useMemo(() => {
    if (!stats)
      return "Launch or improve campaigns to increase scans, leads, and ROI.";
    if (stats.totalCampaigns === 0)
      return "Create your first campaign to unlock your first badge and enter the leaderboard.";
    if (stats.totalScans < 50)
      return "Your fastest win is more scans — improve flyer CTA and QR placement.";
    if (stats.avgRoi < 3)
      return "Your biggest opportunity is ROI. Refine targeting and offer quality.";
    if (stats.rank > 10)
      return "You're outside the Top 10. A stronger campaign run can push you into prestige territory.";
    return "Protect your rank and chase premium badges by keeping campaign quality high.";
  }, [stats]);

  const rankBg = (rank: number, isMe?: boolean) => {
    if (isMe) return "rgba(59,130,246,0.12)";
    if (rank === 1) return "rgba(251,191,36,0.1)";
    if (rank === 2) return "rgba(192,192,192,0.1)";
    if (rank === 3) return "rgba(205,127,50,0.1)";
    return "rgba(255,255,255,0.025)";
  };

  const rankBadge = (rank: number) => {
    if (rank === 1) return { bg: "rgba(251,191,36,0.2)", color: "#FCD34D" };
    if (rank === 2) return { bg: "rgba(192,192,192,0.2)", color: "#E5E7EB" };
    if (rank === 3) return { bg: "rgba(205,127,50,0.2)", color: "#CD7F32" };
    return { bg: "rgba(255,255,255,0.05)", color: "#fefefd" };
  };

  const rankMedal = (rank: number) =>
    rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : String(rank);

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ background: "#0a0e1a" }}>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* ── HEADER ── */}
        <div
          className="animate-fade-in-up relative overflow-hidden rounded-3xl border border-white/10 p-6 md:p-8"
          style={{ background: "rgba(255,255,255,0.03)" }}
        >
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at top right,rgba(112,139,252,0.35),transparent 35%),radial-gradient(circle at bottom left,rgba(16,185,129,0.18),transparent 35%)",
            }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-4"
                style={{
                  background: "rgba(59,130,246,0.1)",
                  border: "1px solid rgba(59,130,246,0.2)",
                }}
              >
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-blue-300 font-medium">
                  Client Competition Mode
                </span>
              </div>
              <h1
                className="text-4xl md:text-5xl font-extrabold mb-2"
                style={{ color: "#fefefd" }}
              >
                Compete & Achieve
              </h1>
              <p
                className="text-lg max-w-2xl"
                style={{ color: "rgba(254,254,253,0.68)" }}
              >
                Measure your business momentum, unlock prestige badges, and
                compete against other FlyerFi businesses.
              </p>
            </div>
            <div
              className="rounded-2xl border border-white/10 px-5 py-4 min-w-[260px] flex-shrink-0"
              style={{ background: "rgba(255,255,255,0.03)" }}
            >
              <p
                className="text-xs uppercase tracking-widest mb-1"
                style={{ color: "rgba(255,255,255,0.5)" }}
              >
                Next Best Move
              </p>
              <p
                className="text-sm leading-6"
                style={{ color: "rgba(255,255,255,0.85)" }}
              >
                {nextBestMove}
              </p>
            </div>
          </div>
        </div>

        {/* ── STAT CARDS ── */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <div className="animate-fade-in-up delay-1">
              <StatCard
                icon={
                  <Trophy className="h-5 w-5" style={{ color: "#FFD700" }} />
                }
                label="Your Rank"
                value={`#${stats.rank}`}
                accent="#FFD700"
              />
            </div>
            <div className="animate-fade-in-up delay-2">
              <StatCard
                icon={<Flag className="h-5 w-5" style={{ color: "#708bfc" }} />}
                label="Campaigns"
                value={stats.totalCampaigns}
                accent="#708bfc"
              />
            </div>
            <div className="animate-fade-in-up delay-3">
              <StatCard
                icon={
                  <Users className="h-5 w-5" style={{ color: "#10B981" }} />
                }
                label="Homes Reached"
                value={stats.totalHomesReached.toLocaleString()}
                accent="#10B981"
              />
            </div>
            <div className="animate-fade-in-up delay-4">
              <StatCard
                icon={<Zap className="h-5 w-5" style={{ color: "#F59E0B" }} />}
                label="Total Scans"
                value={stats.totalScans}
                accent="#F59E0B"
              />
            </div>
            <div className="animate-fade-in-up delay-5">
              <StatCard
                icon={
                  <TrendingUp
                    className="h-5 w-5"
                    style={{ color: "#34D399" }}
                  />
                }
                label="Avg ROI"
                value={`${stats.avgRoi.toFixed(1)}x`}
                accent="#34D399"
              />
            </div>
          </div>
        )}

        {/* ── STRATEGY ROW ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Rival Watch */}
          <div className="glass-card animate-fade-in-up delay-3 p-6">
            <h2 className="text-lg font-bold mb-5" style={{ color: "#fefefd" }}>
              Rival Watch
            </h2>
            {!currentUser ? (
              <p style={{ color: "rgba(254,254,253,0.6)" }}>
                Once you appear on the leaderboard, this panel will show who you
                need to catch and who is chasing you.
              </p>
            ) : (
              <div className="space-y-4">
                <div
                  className="rounded-xl p-4"
                  style={{
                    background: "rgba(59,130,246,0.1)",
                    border: "1px solid rgba(59,130,246,0.2)",
                  }}
                >
                  <p className="text-xs uppercase tracking-widest mb-1 text-blue-300">
                    Your Position
                  </p>
                  <p className="text-2xl font-bold text-white">
                    #{currentUser.rank}
                  </p>
                  <p
                    className="text-sm mt-1"
                    style={{ color: "rgba(255,255,255,0.7)" }}
                  >
                    {currentUser.totalCampaigns} campaigns ·{" "}
                    {currentUser.totalScans} scans ·{" "}
                    {currentUser.avgRoi.toFixed(1)}x ROI
                  </p>
                </div>
                {rivalAbove ? (
                  <div
                    className="rounded-xl p-4"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <p
                      className="text-xs uppercase tracking-widest mb-1"
                      style={{ color: "rgba(255,255,255,0.5)" }}
                    >
                      Above You — Catch Them
                    </p>
                    <p className="font-bold text-white">
                      {rivalAbove.businessName}
                    </p>
                    <p
                      className="text-sm"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      Rank #{rivalAbove.rank} · {rivalAbove.totalScans} scans ·{" "}
                      {rivalAbove.avgRoi.toFixed(1)}x ROI
                    </p>
                    <div
                      className="mt-2 h-1.5 rounded-full overflow-hidden"
                      style={{ background: "rgba(255,255,255,0.08)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min((currentUser.totalScans / Math.max(rivalAbove.totalScans, 1)) * 100, 100)}%`,
                          background: "linear-gradient(90deg,#3b82f6,#8b5cf6)",
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div
                    className="rounded-xl p-4"
                    style={{
                      background: "rgba(234,179,8,0.1)",
                      border: "1px solid rgba(234,179,8,0.2)",
                    }}
                  >
                    <p className="font-semibold text-yellow-300">
                      You're at the top.
                    </p>
                    <p
                      className="text-sm mt-1"
                      style={{ color: "rgba(255,255,255,0.75)" }}
                    >
                      Maintain campaign quality to protect your lead.
                    </p>
                  </div>
                )}
                {rivalBelow && (
                  <div
                    className="rounded-xl p-4"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <p
                      className="text-xs uppercase tracking-widest mb-1"
                      style={{ color: "rgba(255,255,255,0.5)" }}
                    >
                      Behind You — Stay Ahead
                    </p>
                    <p className="font-bold text-white">
                      {rivalBelow.businessName}
                    </p>
                    <p
                      className="text-sm"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      Rank #{rivalBelow.rank} · {rivalBelow.totalScans} scans ·{" "}
                      {rivalBelow.avgRoi.toFixed(1)}x ROI
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Weekly Focus Challenge */}
          <div className="glass-card animate-fade-in-up delay-4 p-6">
            <h2 className="text-lg font-bold mb-5" style={{ color: "#fefefd" }}>
              Weekly Focus Challenge
            </h2>
            {!weeklyChallenge ? (
              <p style={{ color: "rgba(254,254,253,0.6)" }}>
                Loading challenge...
              </p>
            ) : (
              <>
                <div className="mb-4">
                  <p className="text-xl font-bold text-white">
                    {weeklyChallenge.title}
                  </p>
                  <p
                    className="text-sm mt-2"
                    style={{ color: "rgba(255,255,255,0.65)" }}
                  >
                    {weeklyChallenge.description}
                  </p>
                </div>
                <div className="mb-2 flex items-center justify-between">
                  <span
                    className="text-sm"
                    style={{ color: "rgba(255,255,255,0.65)" }}
                  >
                    Progress
                  </span>
                  <span className="text-sm font-medium text-white">
                    {weeklyChallenge.progressText}
                  </span>
                </div>
                <div
                  className="h-3 rounded-full overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.1)" }}
                >
                  <div
                    className="progress-shimmer h-full rounded-full"
                    style={{
                      width: `${weeklyChallenge.percent}%`,
                      background:
                        "linear-gradient(90deg,#3b82f6,#8b5cf6,#2dd4bf,#3b82f6)",
                      backgroundSize: "200% 100%",
                    }}
                  />
                </div>
                <div
                  className="mt-4 rounded-xl p-4"
                  style={{
                    background: "rgba(16,185,129,0.1)",
                    border: "1px solid rgba(16,185,129,0.2)",
                  }}
                >
                  <p className="text-sm font-medium text-emerald-300">
                    Why it matters
                  </p>
                  <p
                    className="text-sm mt-1"
                    style={{ color: "rgba(255,255,255,0.75)" }}
                  >
                    The faster you improve scans and ROI, the more likely you
                    are to move up the leaderboard and unlock premium
                    recognition badges.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Badge Progress */}
          <div className="glass-card animate-fade-in-up delay-5 p-6">
            <h2 className="text-lg font-bold mb-5" style={{ color: "#fefefd" }}>
              Badge Progress
            </h2>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-sm"
                  style={{ color: "rgba(255,255,255,0.65)" }}
                >
                  Unlocked
                </span>
                <span className="text-sm font-medium text-white">
                  {unlockedCount} / {ALL_BADGES.length}
                </span>
              </div>
              <div
                className="h-3 rounded-full overflow-hidden"
                style={{ background: "rgba(255,255,255,0.1)" }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${badgePct}%`,
                    background: "linear-gradient(90deg,#facc15,#fb923c)",
                  }}
                />
              </div>
            </div>
            {nextBadge ? (
              <div
                className="rounded-xl p-4"
                style={{
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <p
                  className="text-xs uppercase tracking-widest mb-2"
                  style={{ color: "rgba(255,255,255,0.5)" }}
                >
                  Next Achievement
                </p>
                <div className="flex items-center gap-3">
                  <div className="text-3xl">{nextBadge.icon}</div>
                  <div>
                    <p className="font-semibold text-white">{nextBadge.name}</p>
                    <p
                      className="text-sm"
                      style={{ color: "rgba(255,255,255,0.65)" }}
                    >
                      {nextBadge.description}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="rounded-xl p-4"
                style={{
                  background: "rgba(234,179,8,0.1)",
                  border: "1px solid rgba(234,179,8,0.2)",
                }}
              >
                <p className="font-semibold text-yellow-300">
                  All core badges unlocked
                </p>
                <p
                  className="text-sm mt-1"
                  style={{ color: "rgba(255,255,255,0.75)" }}
                >
                  You've cleared the achievement set. Time to dominate the
                  leaderboard.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ── ACHIEVEMENTS + BADGE GALLERY ── */}
        <div className="glass-card animate-fade-in-up delay-6 p-6">
          <h2 className="text-lg font-bold mb-6" style={{ color: "#fefefd" }}>
            Your Achievements
          </h2>

          {achievementsLoading ? (
            <Spinner />
          ) : !achievements || achievements.length === 0 ? (
            <div className="text-center py-12">
              <Trophy
                className="h-16 w-16 mx-auto mb-4"
                style={{ color: "rgba(254,254,253,0.3)" }}
              />
              <p className="text-lg" style={{ color: "rgba(254,254,253,0.7)" }}>
                No achievements yet
              </p>
              <p
                className="text-sm mt-2"
                style={{ color: "rgba(254,254,253,0.45)" }}
              >
                Create campaigns and improve performance to start unlocking
                prestige badges.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
              {achievements.map((a) => {
                const tc = tierColor(a.tier);
                return (
                  <div
                    key={a.id}
                    className="badge-card p-4 rounded-2xl text-center"
                    data-testid={`card-achievement-${a.id}`}
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      border: `2px solid ${tierBorder(a.tier)}`,
                      boxShadow: tierGlow(a.tier),
                    }}
                  >
                    <div
                      className="text-5xl mb-2"
                      style={{ filter: `drop-shadow(0 0 10px ${tc})` }}
                    >
                      {a.icon}
                    </div>
                    <p
                      className="font-bold text-sm mb-1"
                      style={{ color: "#fefefd" }}
                    >
                      {a.name}
                    </p>
                    <p
                      className="text-xs mb-3"
                      style={{ color: "rgba(254,254,253,0.62)" }}
                    >
                      {a.description}
                    </p>
                    <div
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                      style={{ background: `${tc}20`, color: tc }}
                    >
                      {tierIcon(a.tier)}
                      {a.tier}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Badge Gallery */}
          <div
            className="pt-8 border-t"
            style={{ borderColor: "rgba(255,255,255,0.1)" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-5 w-5 text-blue-400" />
              <h3 className="text-lg font-bold" style={{ color: "#fefefd" }}>
                Badge Gallery
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {ALL_BADGES.map((badge, idx) => {
                const unlocked = unlockedNames.has(badge.name);
                const tc = tierColor(badge.tier);
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-xl flex items-center gap-3 transition-all"
                    style={{
                      background: unlocked
                        ? "rgba(255,255,255,0.04)"
                        : "rgba(255,255,255,0.025)",
                      border: `1px solid ${unlocked ? `${tc}35` : "rgba(255,255,255,0.08)"}`,
                      opacity: unlocked ? 1 : 0.72,
                    }}
                  >
                    <div
                      className="text-3xl flex-shrink-0"
                      style={{
                        filter: unlocked
                          ? `drop-shadow(0 0 8px ${tc})`
                          : "grayscale(100%) opacity(0.6)",
                      }}
                    >
                      {badge.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p
                        className="font-medium text-sm"
                        style={{ color: "#fefefd" }}
                      >
                        {badge.name}
                      </p>
                      <p
                        className="text-xs"
                        style={{ color: "rgba(254,254,253,0.55)" }}
                      >
                        {badge.description}
                      </p>
                    </div>
                    {unlocked ? (
                      <span className="text-xs text-green-400 font-medium flex-shrink-0">
                        ✓ Unlocked
                      </span>
                    ) : (
                      <span
                        className="text-xs flex-shrink-0"
                        style={{ color: "rgba(255,255,255,0.4)" }}
                      >
                        Locked
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── LEADERBOARD ── */}
        <div className="glass-card animate-fade-in-up delay-7 p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <h2 className="text-lg font-bold" style={{ color: "#fefefd" }}>
              Top Businesses
            </h2>
            <div
              className="inline-flex rounded-xl p-1"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              {(["all_time", "monthly", "weekly"] as LeaderboardPeriod[]).map(
                (p) => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    data-testid={`button-leaderboard-${p}`}
                    className={`tab-btn${period === p ? " active" : ""}`}
                  >
                    {p === "all_time"
                      ? "All Time"
                      : p === "monthly"
                        ? "Monthly"
                        : "Weekly"}
                  </button>
                ),
              )}
            </div>
          </div>

          {leaderboardLoading ? (
            <Spinner />
          ) : !leaderboard || leaderboard.length === 0 ? (
            <p
              className="text-center py-8"
              style={{ color: "rgba(254,254,253,0.5)" }}
            >
              No leaderboard data yet
            </p>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry, idx) => {
                const badge = rankBadge(entry.rank);
                const medal = rankMedal(entry.rank);
                return (
                  <div
                    key={`${entry.businessName}-${entry.rank}-${idx}`}
                    data-testid={`row-leaderboard-${idx}`}
                    className="leaderboard-row flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 rounded-2xl"
                    style={{
                      background: rankBg(entry.rank, entry.isCurrentUser),
                      border: entry.isCurrentUser
                        ? "1px solid rgba(59,130,246,0.35)"
                        : "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg flex-shrink-0"
                        style={{ background: badge.bg, color: badge.color }}
                      >
                        {medal}
                      </div>
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <p className="font-bold" style={{ color: "#fefefd" }}>
                            {entry.businessName}
                          </p>
                          {entry.isCurrentUser && (
                            <span
                              className="text-xs px-2 py-1 rounded"
                              style={{
                                background: "rgba(59,130,246,0.2)",
                                color: "#60a5fa",
                                border: "1px solid rgba(59,130,246,0.2)",
                              }}
                            >
                              You
                            </span>
                          )}
                          {entry.rank <= 10 && (
                            <span
                              className="text-xs px-2 py-1 rounded"
                              style={{
                                background: "rgba(245,158,11,0.15)",
                                color: "#fcd34d",
                                border: "1px solid rgba(245,158,11,0.2)",
                              }}
                            >
                              Top 10
                            </span>
                          )}
                        </div>
                        <div
                          className="flex flex-wrap items-center gap-4 text-sm mt-1"
                          style={{ color: "rgba(254,254,253,0.55)" }}
                        >
                          <span>{entry.totalCampaigns} campaigns</span>
                          <span>{entry.totalScans} scans</span>
                          <span>{entry.totalLeads} leads</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 lg:min-w-[320px]">
                      <MiniMetric
                        label="ROI"
                        value={`${entry.avgRoi.toFixed(1)}x`}
                        accent="#10B981"
                      />
                      <MiniMetric
                        label="Scans"
                        value={entry.totalScans}
                        accent="#F59E0B"
                      />
                      <MiniMetric
                        label="Leads"
                        value={entry.totalLeads}
                        accent="#708bfc"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div
            className="mt-6 rounded-xl border border-white/10 p-4"
            style={{ background: "rgba(255,255,255,0.03)" }}
          >
            <div className="flex items-center gap-2 mb-2">
              <ChevronUp className="h-4 w-4 text-emerald-400" />
              <p className="font-medium text-white">How to climb faster</p>
            </div>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.7)" }}>
              Businesses rise faster when campaigns generate stronger scans and
              stronger ROI — not just more volume. Better creative, better
              offers, and better targeting win.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
