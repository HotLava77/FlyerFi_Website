import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Award, Target, Zap, Crown, Medal } from "lucide-react";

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

export default function ClientGamificationPage() {
  const { data: achievements, isLoading: achievementsLoading } = useQuery<ClientAchievement[]>({
    queryKey: ["client-achievements"],
    queryFn: async () => {
      const res = await fetch("/api/client/achievements", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<ClientLeaderboardEntry[]>({
    queryKey: ["client-leaderboard", "all_time"],
    queryFn: async () => {
      const res = await fetch("/api/client/leaderboard?period=all_time", { credentials: "include" });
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

  return (
    <div className="min-h-screen p-8" style={{ background: "#0a0e1a" }}>
      <div className="mb-8">
        <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
          Compete & Achieve
        </h1>
        <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
          See how you rank against other businesses
        </p>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Trophy className="h-5 w-5" style={{ color: "#FFD700" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Your Rank</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="text-client-rank">
                    #{stats.rank}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Total Campaigns</p>
                <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="text-total-campaigns">
                  {stats.totalCampaigns}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Homes Reached</p>
                <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
                  {stats.totalHomesReached.toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Total Scans</p>
                <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
                  {stats.totalScans}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Avg ROI</p>
                <p className="text-2xl font-bold" style={{ color: "#10B981" }}>
                  {stats.avgRoi.toFixed(1)}x
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Achievements */}
      <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }} className="mb-8">
        <CardHeader>
          <CardTitle style={{ color: "#fefefd" }}>Your Achievements</CardTitle>
        </CardHeader>
        <CardContent>
          {achievementsLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : !achievements || achievements.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="h-16 w-16 mx-auto mb-4" style={{ color: "rgba(254, 254, 253, 0.3)" }} />
              <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>No achievements yet</p>
              <p className="text-sm mt-2" style={{ color: "rgba(254, 254, 253, 0.4)" }}>
                Create campaigns to start earning badges!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {achievements.map((achievement) => (
                <div
                  key={achievement.id}
                  className="p-4 rounded-lg text-center transition-transform hover:scale-105"
                  style={{
                    background: "rgba(255, 255, 255, 0.05)",
                    border: `2px solid ${getTierColor(achievement.tier)}30`
                  }}
                >
                  <div
                    className="text-5xl mb-2"
                    style={{ filter: `drop-shadow(0 0 8px ${getTierColor(achievement.tier)})` }}
                  >
                    {achievement.icon}
                  </div>
                  <p className="font-bold text-sm mb-1" style={{ color: "#fefefd" }}>
                    {achievement.name}
                  </p>
                  <p className="text-xs mb-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                    {achievement.description}
                  </p>
                  <div
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium"
                    style={{
                      background: `${getTierColor(achievement.tier)}20`,
                      color: getTierColor(achievement.tier)
                    }}
                  >
                    {getTierIcon(achievement.tier)}
                    {achievement.tier}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-8 pt-8 border-t" style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}>
            <h3 className="text-lg font-bold mb-4" style={{ color: "#fefefd" }}>
              Available Achievements
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { icon: "🎯", name: "First Campaign", description: "Create your first campaign", tier: "bronze" },
                { icon: "💯", name: "Century", description: "Reach 100 homes in a single campaign", tier: "silver" },
                { icon: "📊", name: "Viral", description: "Get 50+ QR scans on one campaign", tier: "silver" },
                { icon: "🌟", name: "5-Star Client", description: "Maintain 5.0 average contractor rating", tier: "gold" },
                { icon: "🔥", name: "Hot Streak", description: "3 successful campaigns in a row", tier: "gold" },
                { icon: "👑", name: "Top 10", description: "Reach top 10 on the leaderboard", tier: "platinum" },
              ].map((badge, index) => {
                const isUnlocked = achievements?.some(a => a.name === badge.name);
                return (
                  <div
                    key={index}
                    className={`p-4 rounded-lg flex items-center gap-3 ${isUnlocked ? 'opacity-50' : ''}`}
                    style={{ background: "rgba(255, 255, 255, 0.03)" }}
                  >
                    <div className="text-3xl">{badge.icon}</div>
                    <div className="flex-1">
                      <p className="font-medium text-sm" style={{ color: "#fefefd" }}>{badge.name}</p>
                      <p className="text-xs" style={{ color: "rgba(254, 254, 253, 0.5)" }}>{badge.description}</p>
                    </div>
                    {isUnlocked && <span className="text-xs text-green-500">✓ Unlocked</span>}
                  </div>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
        <CardHeader>
          <CardTitle style={{ color: "#fefefd" }}>Top Businesses</CardTitle>
        </CardHeader>
        <CardContent>
          {leaderboardLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : !leaderboard || leaderboard.length === 0 ? (
            <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              No leaderboard data yet
            </p>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((entry, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between p-4 rounded-lg transition-all ${entry.isCurrentUser ? 'ring-2 ring-blue-500' : ''}`}
                  style={{
                    background: entry.isCurrentUser
                      ? "rgba(59, 130, 246, 0.1)"
                      : index < 3
                      ? index === 0
                        ? "rgba(251, 191, 36, 0.1)"
                        : index === 1
                        ? "rgba(192, 192, 192, 0.1)"
                        : "rgba(205, 127, 50, 0.1)"
                      : "rgba(255, 255, 255, 0.02)",
                  }}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg"
                      style={{
                        background: entry.rank === 1
                          ? "rgba(251, 191, 36, 0.2)"
                          : entry.rank === 2
                          ? "rgba(192, 192, 192, 0.2)"
                          : entry.rank === 3
                          ? "rgba(205, 127, 50, 0.2)"
                          : "rgba(255, 255, 255, 0.05)",
                        color: entry.rank === 1
                          ? "#FCD34D"
                          : entry.rank === 2
                          ? "#E5E7EB"
                          : entry.rank === 3
                          ? "#CD7F32"
                          : "#fefefd",
                      }}
                    >
                      {entry.rank === 1 ? "🥇" : entry.rank === 2 ? "🥈" : entry.rank === 3 ? "🥉" : entry.rank}
                    </div>
                    <div>
                      <p className="font-bold" style={{ color: "#fefefd" }}>
                        {entry.businessName}
                        {entry.isCurrentUser && (
                          <span className="ml-2 text-xs px-2 py-1 rounded bg-blue-500/20 text-blue-400">You</span>
                        )}
                      </p>
                      <div className="flex items-center gap-4 text-sm mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                        <span>{entry.totalCampaigns} campaigns</span>
                        <span>{entry.totalScans} scans</span>
                        <span>{entry.totalLeads} leads</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold" style={{ color: "#10B981" }}>
                      {entry.avgRoi.toFixed(1)}x ROI
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
