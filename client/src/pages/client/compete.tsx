import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  { icon: "🎯", name: "First Campaign", description: "Create your first campaign", tier: "bronze" },
  { icon: "💯", name: "Century", description: "Reach 100 homes in a single campaign", tier: "silver" },
  { icon: "📊", name: "Viral", description: "Get 50+ QR scans on one campaign", tier: "silver" },
  { icon: "🌟", name: "5-Star Client", description: "Maintain 5.0 average contractor rating", tier: "gold" },
  { icon: "🔥", name: "Hot Streak", description: "3 successful campaigns in a row", tier: "gold" },
  { icon: "👑", name: "Top 10", description: "Reach top 10 on the leaderboard", tier: "platinum" },
];

const glassCardStyle: React.CSSProperties = {
  background: "rgba(15, 23, 42, 0.6)",
  backdropFilter: "blur(12px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "20px",
};

export default function ClientGamificationPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>("all_time");

  const { data: achievements, isLoading: achievementsLoading } = useQuery<ClientAchievement[]>({
    queryKey: ["client-achievements"],
    queryFn: async () => {
      const res = await fetch("/api/client/achievements", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<ClientLeaderboardEntry[]>({
    queryKey: ["client-leaderboard", period],
    queryFn: async () => {
      const res = await fetch(`/api/client/leaderboard?period=${period}`, { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: stats } = useQuery<ClientStats>({
    queryKey: ["client-gamification-stats"],
    queryFn: async () => {
      const res = await fetch("/api/client/gamification-stats", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "platinum": return "#E5E4E2";
      case "gold": return "#FFD700";
      case "silver": return "#C0C0C0";
      case "bronze": return "#CD7F32";
      default: return "#708bfc";
    }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case "platinum": return <Crown className="h-3 w-3" />;
      case "gold": return <Trophy className="h-3 w-3" />;
      case "silver": return <Medal className="h-3 w-3" />;
      case "bronze": return <Award className="h-3 w-3" />;
      default: return <Target className="h-3 w-3" />;
    }
  };

  const unlockedAchievementNames = useMemo(
    () => new Set((achievements ?? []).map((a) => a.name)),
    [achievements]
  );

  const currentUserEntry = useMemo(
    () => leaderboard?.find((entry) => entry.isCurrentUser),
    [leaderboard]
  );

  const rivalAbove = useMemo(() => {
    if (!leaderboard || !currentUserEntry) return null;
    const idx = leaderboard.findIndex((x) => x.isCurrentUser);
    if (idx <= 0) return null;
    return leaderboard[idx - 1];
  }, [leaderboard, currentUserEntry]);

  const rivalBelow = useMemo(() => {
    if (!leaderboard || !currentUserEntry) return null;
    const idx = leaderboard.findIndex((x) => x.isCurrentUser);
    if (idx < 0 || idx === leaderboard.length - 1) return null;
    return leaderboard[idx + 1];
  }, [leaderboard, currentUserEntry]);

  const unlockedCount = achievements?.length ?? 0;
  const totalBadgeCount = ALL_BADGES.length;
  const badgeProgressPct = Math.min((unlockedCount / totalBadgeCount) * 100, 100);

  const nextAchievement = useMemo(
    () => ALL_BADGES.find((badge) => !unlockedAchievementNames.has(badge.name)) ?? null,
    [unlockedAchievementNames]
  );

  const weeklyChallenge = useMemo(() => {
    if (!stats) return null;
    if (stats.totalCampaigns === 0) {
      return { title: "Launch Your First Campaign", description: "Start competing by creating your first campaign this week.", progressText: "0 / 1 campaigns", percent: 0 };
    }
    if (stats.totalScans < 50) {
      return { title: "Push for 50 Scans", description: "Your next visibility milestone is 50 total QR scans.", progressText: `${stats.totalScans} / 50 scans`, percent: Math.min((stats.totalScans / 50) * 100, 100) };
    }
    if (stats.avgRoi < 3) {
      return { title: "Boost ROI to 3.0x", description: "Optimize campaign targeting and creative to raise conversion efficiency.", progressText: `${stats.avgRoi.toFixed(1)} / 3.0x ROI`, percent: Math.min((stats.avgRoi / 3) * 100, 100) };
    }
    return { title: "Climb Into the Top 10", description: "You're in performance mode now. Push harder and move up the board.", progressText: `Current rank: #${stats.rank}`, percent: stats.rank <= 10 ? 100 : Math.max(10, 100 - stats.rank * 3) };
  }, [stats]);

  const nextBestMove = useMemo(() => {
    if (!stats) return "Launch or improve campaigns to increase scans, leads, and ROI.";
    if (stats.totalCampaigns === 0) return "Create your first campaign to unlock your first badge and enter the leaderboard.";
    if (stats.totalScans < 50) return "Your fastest win is more scans — improve flyer CTA and QR placement.";
    if (stats.avgRoi < 3) return "Your biggest opportunity is ROI. Refine targeting and offer quality.";
    if (stats.rank > 10) return "You're outside the Top 10. A stronger campaign run can push you into prestige territory.";
    return "Protect your rank and chase premium badges by keeping campaign quality high.";
  }, [stats]);

  return (
    <div className="min-h-screen p-4 md:p-8" style={{ background: "#0a0e1a" }}>
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 p-6 md:p-8 bg-white/[0.03]">
          <div
            className="absolute inset-0 opacity-20"
            style={{ background: "radial-gradient(circle at top right, rgba(112,139,252,0.35), transparent 35%), radial-gradient(circle at bottom left, rgba(16,185,129,0.18), transparent 35%)" }}
          />
          <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-4 bg-blue-500/10 border border-blue-500/20">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-blue-300 font-medium">Client Competition Mode</span>
              </div>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
                Compete & Achieve
              </h1>
              <p className="text-lg max-w-2xl" style={{ color: "rgba(254, 254, 253, 0.68)" }}>
                Measure your business momentum, unlock prestige badges, and compete against other FlyerFi businesses.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4 min-w-[260px]">
              <p className="text-xs uppercase tracking-wide mb-1 text-white/50">Next Best Move</p>
              <p className="text-sm leading-6 text-white/85">{nextBestMove}</p>
            </div>
          </div>
        </div>

        {/* Stat Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            <StatCard icon={<Trophy className="h-5 w-5" style={{ color: "#FFD700" }} />} label="Your Rank" value={`#${stats.rank}`} accent="#FFD700" />
            <StatCard icon={<Flag className="h-5 w-5" style={{ color: "#708bfc" }} />} label="Campaigns" value={stats.totalCampaigns} accent="#708bfc" />
            <StatCard icon={<Users className="h-5 w-5" style={{ color: "#10B981" }} />} label="Homes Reached" value={stats.totalHomesReached.toLocaleString()} accent="#10B981" />
            <StatCard icon={<Zap className="h-5 w-5" style={{ color: "#F59E0B" }} />} label="Total Scans" value={stats.totalScans} accent="#F59E0B" />
            <StatCard icon={<TrendingUp className="h-5 w-5" style={{ color: "#34D399" }} />} label="Avg ROI" value={`${stats.avgRoi.toFixed(1)}x`} accent="#34D399" />
          </div>
        )}

        {/* Strategy Row */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Rival Watch */}
          <Card style={glassCardStyle}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Rival Watch</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!currentUserEntry ? (
                <p style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Once you appear on the leaderboard, this panel will show who you need to catch and who is chasing you.
                </p>
              ) : (
                <>
                  <div className="rounded-xl p-4 bg-blue-500/10 border border-blue-500/20">
                    <p className="text-xs uppercase tracking-wide mb-1 text-blue-300">Your Position</p>
                    <p className="text-2xl font-bold text-white">#{currentUserEntry.rank}</p>
                    <p className="text-sm text-white/70 mt-1">
                      {currentUserEntry.totalCampaigns} campaigns · {currentUserEntry.totalScans} scans · {currentUserEntry.avgRoi.toFixed(1)}x ROI
                    </p>
                  </div>
                  <div className="space-y-3">
                    {rivalAbove ? (
                      <div className="rounded-xl p-4 bg-white/[0.03] border border-white/10">
                        <p className="text-xs uppercase tracking-wide mb-1 text-white/50">Above You</p>
                        <p className="font-bold text-white">{rivalAbove.businessName}</p>
                        <p className="text-sm text-white/65">Rank #{rivalAbove.rank} · {rivalAbove.totalScans} scans · {rivalAbove.avgRoi.toFixed(1)}x ROI</p>
                      </div>
                    ) : (
                      <div className="rounded-xl p-4 bg-yellow-500/10 border border-yellow-500/20">
                        <p className="font-semibold text-yellow-300">You're at the top.</p>
                        <p className="text-sm text-yellow-100/75 mt-1">Maintain campaign quality to protect your lead.</p>
                      </div>
                    )}
                    {rivalBelow && (
                      <div className="rounded-xl p-4 bg-white/[0.03] border border-white/10">
                        <p className="text-xs uppercase tracking-wide mb-1 text-white/50">Behind You</p>
                        <p className="font-bold text-white">{rivalBelow.businessName}</p>
                        <p className="text-sm text-white/65">Rank #{rivalBelow.rank} · {rivalBelow.totalScans} scans · {rivalBelow.avgRoi.toFixed(1)}x ROI</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Weekly Challenge */}
          <Card style={glassCardStyle}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Weekly Focus Challenge</CardTitle>
            </CardHeader>
            <CardContent>
              {!weeklyChallenge ? (
                <p style={{ color: "rgba(254, 254, 253, 0.6)" }}>Loading challenge...</p>
              ) : (
                <>
                  <div className="mb-4">
                    <p className="text-xl font-bold text-white">{weeklyChallenge.title}</p>
                    <p className="text-sm mt-2 text-white/65">{weeklyChallenge.description}</p>
                  </div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm text-white/65">Progress</span>
                    <span className="text-sm font-medium text-white">{weeklyChallenge.progressText}</span>
                  </div>
                  <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-teal-400 transition-all" style={{ width: `${weeklyChallenge.percent}%` }} />
                  </div>
                  <div className="mt-4 rounded-xl p-4 bg-emerald-500/10 border border-emerald-500/20">
                    <p className="text-sm font-medium text-emerald-300">Why it matters</p>
                    <p className="text-sm text-white/75 mt-1">
                      The faster you improve scans and ROI, the more likely you are to move up the leaderboard and unlock premium recognition badges.
                    </p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Badge Progress */}
          <Card style={glassCardStyle}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Badge Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-white/65">Unlocked</span>
                  <span className="text-sm font-medium text-white">{unlockedCount} / {totalBadgeCount}</span>
                </div>
                <div className="h-3 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-yellow-400 to-orange-400 transition-all" style={{ width: `${badgeProgressPct}%` }} />
                </div>
              </div>
              {nextAchievement ? (
                <div className="rounded-xl p-4 bg-white/[0.03] border border-white/10">
                  <p className="text-xs uppercase tracking-wide mb-2 text-white/50">Next Achievement</p>
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{nextAchievement.icon}</div>
                    <div>
                      <p className="font-semibold text-white">{nextAchievement.name}</p>
                      <p className="text-sm text-white/65">{nextAchievement.description}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl p-4 bg-yellow-500/10 border border-yellow-500/20">
                  <p className="font-semibold text-yellow-300">All core badges unlocked</p>
                  <p className="text-sm mt-1 text-white/75">You've cleared the current achievement set. Time to dominate the leaderboard.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Achievements + Badge Gallery */}
        <Card style={glassCardStyle}>
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Your Achievements</CardTitle>
          </CardHeader>
          <CardContent>
            {achievementsLoading ? (
              <CenteredSpinner />
            ) : !achievements || achievements.length === 0 ? (
              <div className="text-center py-12">
                <Trophy className="h-16 w-16 mx-auto mb-4" style={{ color: "rgba(254, 254, 253, 0.3)" }} />
                <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.7)" }}>No achievements yet</p>
                <p className="text-sm mt-2" style={{ color: "rgba(254, 254, 253, 0.45)" }}>
                  Create campaigns and improve performance to start unlocking prestige badges.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                {achievements.map((achievement) => (
                  <div
                    key={achievement.id}
                    className="p-4 rounded-2xl text-center transition-transform hover:scale-[1.03]"
                    data-testid={`card-achievement-${achievement.id}`}
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: `2px solid ${getTierColor(achievement.tier)}30`,
                      boxShadow: `0 0 24px ${getTierColor(achievement.tier)}20`,
                    }}
                  >
                    <div className="text-5xl mb-2" style={{ filter: `drop-shadow(0 0 10px ${getTierColor(achievement.tier)})` }}>
                      {achievement.icon}
                    </div>
                    <p className="font-bold text-sm mb-1" style={{ color: "#fefefd" }}>{achievement.name}</p>
                    <p className="text-xs mb-3" style={{ color: "rgba(254, 254, 253, 0.62)" }}>{achievement.description}</p>
                    <div
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                      style={{ background: `${getTierColor(achievement.tier)}20`, color: getTierColor(achievement.tier) }}
                    >
                      {getTierIcon(achievement.tier)}
                      {achievement.tier}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 pt-8 border-t" style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}>
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="h-5 w-5 text-blue-400" />
                <h3 className="text-lg font-bold" style={{ color: "#fefefd" }}>Badge Gallery</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {ALL_BADGES.map((badge, index) => {
                  const isUnlocked = unlockedAchievementNames.has(badge.name);
                  const tierColor = getTierColor(badge.tier);
                  return (
                    <div
                      key={index}
                      className="p-4 rounded-xl flex items-center gap-3 transition-all"
                      style={{
                        background: isUnlocked ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.025)",
                        border: `1px solid ${isUnlocked ? `${tierColor}35` : "rgba(255,255,255,0.08)"}`,
                        opacity: isUnlocked ? 1 : 0.72,
                      }}
                    >
                      <div className="text-3xl" style={{ filter: isUnlocked ? `drop-shadow(0 0 8px ${tierColor})` : "grayscale(100%) opacity(0.6)" }}>
                        {badge.icon}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-sm" style={{ color: "#fefefd" }}>{badge.name}</p>
                        <p className="text-xs" style={{ color: "rgba(254, 254, 253, 0.55)" }}>{badge.description}</p>
                      </div>
                      {isUnlocked
                        ? <span className="text-xs text-green-400 font-medium">✓ Unlocked</span>
                        : <span className="text-xs text-white/40">Locked</span>
                      }
                    </div>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Leaderboard */}
        <Card style={glassCardStyle}>
          <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <CardTitle style={{ color: "#fefefd" }}>Top Businesses</CardTitle>
            <div className="inline-flex rounded-xl p-1 bg-white/5 border border-white/10">
              {(["all_time", "monthly", "weekly"] as LeaderboardPeriod[]).map((value) => {
                const active = period === value;
                return (
                  <button
                    key={value}
                    onClick={() => setPeriod(value)}
                    data-testid={`button-leaderboard-${value}`}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                      background: active ? "rgba(112,139,252,0.18)" : "transparent",
                      color: active ? "#fefefd" : "rgba(254,254,253,0.6)",
                    }}
                  >
                    {value === "all_time" ? "All Time" : value === "monthly" ? "Monthly" : "Weekly"}
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent>
            {leaderboardLoading ? (
              <CenteredSpinner />
            ) : !leaderboard || leaderboard.length === 0 ? (
              <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>No leaderboard data yet</p>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((entry, index) => (
                  <div
                    key={`${entry.businessName}-${entry.rank}-${index}`}
                    data-testid={`row-leaderboard-${index}`}
                    className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-4 rounded-2xl transition-all"
                    style={{
                      background: entry.isCurrentUser ? "rgba(59, 130, 246, 0.12)" : index === 0 ? "rgba(251, 191, 36, 0.1)" : index === 1 ? "rgba(192, 192, 192, 0.1)" : index === 2 ? "rgba(205, 127, 50, 0.1)" : "rgba(255, 255, 255, 0.025)",
                      border: entry.isCurrentUser ? "1px solid rgba(59, 130, 246, 0.35)" : "1px solid rgba(255,255,255,0.06)",
                    }}
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className="flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg"
                        style={{
                          background: entry.rank === 1 ? "rgba(251, 191, 36, 0.2)" : entry.rank === 2 ? "rgba(192, 192, 192, 0.2)" : entry.rank === 3 ? "rgba(205, 127, 50, 0.2)" : "rgba(255,255,255,0.05)",
                          color: entry.rank === 1 ? "#FCD34D" : entry.rank === 2 ? "#E5E7EB" : entry.rank === 3 ? "#CD7F32" : "#fefefd",
                        }}
                      >
                        {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : entry.rank}
                      </div>
                      <div>
                        <div className="flex items-center flex-wrap gap-2">
                          <p className="font-bold" style={{ color: "#fefefd" }}>{entry.businessName}</p>
                          {entry.isCurrentUser && (
                            <span className="text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-400 border border-blue-500/20">You</span>
                          )}
                          {entry.rank <= 10 && !entry.isCurrentUser && (
                            <span className="text-xs px-2 py-1 rounded bg-yellow-500/15 text-yellow-300 border border-yellow-500/20">Top 10</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-sm mt-1" style={{ color: "rgba(254, 254, 253, 0.55)" }}>
                          <span>{entry.totalCampaigns} campaigns</span>
                          <span>{entry.totalScans} scans</span>
                          <span>{entry.totalLeads} leads</span>
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 lg:min-w-[320px]">
                      <MiniMetric label="ROI" value={`${entry.avgRoi.toFixed(1)}x`} accent="#10B981" />
                      <MiniMetric label="Scans" value={entry.totalScans} accent="#F59E0B" />
                      <MiniMetric label="Leads" value={entry.totalLeads} accent="#708bfc" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-2 mb-2">
                <ChevronUp className="h-4 w-4 text-emerald-400" />
                <p className="font-medium text-white">How to climb faster</p>
              </div>
              <p className="text-sm text-white/70">
                Businesses rise faster when campaigns generate stronger scans and stronger ROI — not just more volume. Better creative, better offers, and better targeting win.
              </p>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: React.ReactNode; accent: string }) {
  return (
    <Card style={glassCardStyle}>
      <CardContent className="pt-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: `${accent}18`, border: `1px solid ${accent}22` }}>
            {icon}
          </div>
          <div>
            <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>{label}</p>
            <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function MiniMetric({ label, value, accent }: { label: string; value: React.ReactNode; accent: string }) {
  return (
    <div className="rounded-xl p-3 bg-white/[0.03] border border-white/[0.08]">
      <p className="text-xs mb-1" style={{ color: "rgba(254,254,253,0.48)" }}>{label}</p>
      <p className="font-bold" style={{ color: accent }}>{value}</p>
    </div>
  );
}

function CenteredSpinner() {
  return (
    <div className="flex items-center justify-center h-32">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
    </div>
  );
}
