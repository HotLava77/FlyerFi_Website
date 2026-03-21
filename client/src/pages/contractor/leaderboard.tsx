import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, Flame, Trophy } from "lucide-react";

interface LeaderboardEntry {
  id: string;
  contractorId: string;
  contractorName: string;
  rank: number;
  score: number;
  earningsCents: number;
  completionRate: number;
}

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
  unlockedAt: string;
}

interface Streak {
  currentStreak: number;
  longestStreak: number;
  bonusMultiplier: number;
}

type Period = "daily" | "weekly" | "monthly" | "all_time";

export default function ContractorLeaderboard() {
  const [period, setPeriod] = useState<Period>("all_time");

  const { data: entries = [], isLoading } = useQuery<LeaderboardEntry[]>({
    queryKey: ["leaderboard", period],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/leaderboard?period=${period}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: achievements = [] } = useQuery<Achievement[]>({
    queryKey: ["achievements"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/achievements", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: streak } = useQuery<Streak>({
    queryKey: ["streak"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/streak", { credentials: "include" });
      if (!res.ok) return null;
      return res.json();
    },
  });

  const periodLabels: Record<Period, string> = {
    daily: "Today",
    weekly: "This Week",
    monthly: "This Month",
    all_time: "All Time",
  };

  const tierColors: Record<string, string> = {
    bronze: "#CD7F32",
    silver: "#C0C0C0",
    gold: "#FFD700",
    platinum: "#E5E4E2",
  };

  return (
    <ContractorLayout>
      <div className="space-y-5 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold" style={{ color: "#fefefd" }}>Leaderboard</h1>
          <p className="text-sm mt-1" style={{ color: "rgba(254,254,253,0.5)" }}>Compete with top contractors</p>
        </div>

        {streak && (
          <Card className="border-0" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-full" style={{ background: "rgba(245,158,11,0.15)" }}>
                    <Flame className="h-6 w-6" style={{ color: "#F59E0B" }} />
                  </div>
                  <div>
                    <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>Current Streak</p>
                    <p className="text-2xl font-extrabold" style={{ color: "#fefefd" }}>
                      {streak.currentStreak} <span className="text-base font-medium">days</span>
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>Best Streak</p>
                  <p className="text-lg font-bold" style={{ color: "#708bfc" }}>{streak.longestStreak} days</p>
                  {streak.bonusMultiplier > 1 && (
                    <p className="text-xs" style={{ color: "#eeabf9" }}>{streak.bonusMultiplier}x bonus</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(Object.keys(periodLabels) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              data-testid={`button-period-${p}`}
              className="px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all"
              style={{
                background: period === p ? "#3B82F6" : "rgba(255,255,255,0.05)",
                color: period === p ? "#fff" : "rgba(254,254,253,0.7)",
              }}
            >
              {periodLabels[p]}
            </button>
          ))}
        </div>

        <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base" style={{ color: "#fefefd" }}>
              <Trophy className="h-4 w-4" style={{ color: "#FCD34D" }} />
              Top Contractors — {periodLabels[period]}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-10">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : entries.length === 0 ? (
              <p className="text-center py-8 text-sm" style={{ color: "rgba(254,254,253,0.4)" }}>
                No data yet — complete jobs to appear here
              </p>
            ) : (
              <div className="space-y-2">
                {entries.map((entry, i) => (
                  <div
                    key={entry.id}
                    data-testid={`row-leaderboard-${entry.id}`}
                    className="flex items-center justify-between p-3 rounded-lg"
                    style={{
                      background: i === 0 ? "rgba(251,191,36,0.08)" : i === 1 ? "rgba(192,192,192,0.08)" : i === 2 ? "rgba(205,127,50,0.08)" : "rgba(255,255,255,0.02)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full font-bold text-base flex-shrink-0"
                        style={{
                          background: i === 0 ? "rgba(251,191,36,0.2)" : i === 1 ? "rgba(192,192,192,0.15)" : i === 2 ? "rgba(205,127,50,0.2)" : "rgba(255,255,255,0.04)",
                          color: i === 0 ? "#FCD34D" : i === 1 ? "#E5E7EB" : i === 2 ? "#CD7F32" : "#fefefd",
                        }}
                      >
                        {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : entry.rank}
                      </div>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: "#fefefd" }}>{entry.contractorName}</p>
                        <p className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>
                          {entry.score.toLocaleString()} flyers · {(entry.completionRate * 100).toFixed(0)}% complete
                        </p>
                      </div>
                    </div>
                    <p className="font-bold text-sm" style={{ color: "#eeabf9" }}>
                      ${(entry.earningsCents / 100).toFixed(0)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {achievements.length > 0 && (
          <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base" style={{ color: "#fefefd" }}>Your Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                {achievements.map((a) => (
                  <div
                    key={a.id}
                    data-testid={`card-achievement-${a.id}`}
                    className="p-3 rounded-lg text-center"
                    style={{ background: "rgba(255,255,255,0.04)", border: `1px solid ${tierColors[a.tier] || "rgba(255,255,255,0.08)"}30` }}
                  >
                    <div className="text-3xl mb-1">{a.icon}</div>
                    <p className="font-bold text-xs" style={{ color: "#fefefd" }}>{a.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: tierColors[a.tier] || "rgba(254,254,253,0.5)" }}>{a.tier}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {achievements.length === 0 && (
          <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardContent className="py-8 text-center">
              <div className="text-4xl mb-3">🏆</div>
              <p className="font-semibold text-sm" style={{ color: "#fefefd" }}>No achievements yet</p>
              <p className="text-xs mt-1" style={{ color: "rgba(254,254,253,0.4)" }}>Complete jobs to unlock badges</p>
            </CardContent>
          </Card>
        )}
      </div>
    </ContractorLayout>
  );
}
