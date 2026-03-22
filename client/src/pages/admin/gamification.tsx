import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Users, Target } from "lucide-react";
import AdminLayout from "@/pages/admin/AdminLayout";

interface GamificationStats {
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
  achievements?: number;
}

export default function AdminGamificationPage() {
  const [activeTab, setActiveTab] = useState("contractors");

  const { data: stats } = useQuery<GamificationStats>({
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

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>
            Gamification Dashboard
          </h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Monitor achievements, leaderboards, and engagement across all user types
          </p>
        </div>

        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-card/50 backdrop-blur-sm border-white/5">
              <CardHeader>
                <CardTitle style={{ color: "#fefefd" }}>
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5" style={{ color: "#3B82F6" }} />
                    Contractors
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Active Contractors</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.contractors.totalActive}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>With Achievements</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.contractors.withAchievements}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Avg Achievements</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.contractors.avgAchievementsPerContractor.toFixed(1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Longest Streak</span>
                    <span className="font-bold" style={{ color: "#F59E0B" }}>{stats.contractors.longestStreak} days 🔥</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/50 backdrop-blur-sm border-white/5">
              <CardHeader>
                <CardTitle style={{ color: "#fefefd" }}>
                  <div className="flex items-center gap-2">
                    <Target className="h-5 w-5" style={{ color: "#10B981" }} />
                    Clients
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Active Clients</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.clients.totalActive}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>With Achievements</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.clients.withAchievements}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Avg Campaigns</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.clients.avgCampaignsPerClient.toFixed(1)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/50 backdrop-blur-sm border-white/5">
              <CardHeader>
                <CardTitle style={{ color: "#fefefd" }}>
                  <div className="flex items-center gap-2">
                    <Trophy className="h-5 w-5" style={{ color: "#F59E0B" }} />
                    Scavenger Hunt
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Participants</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.residents.totalParticipants}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Total Scans</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.residents.totalScans}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Avg Points</span>
                    <span className="font-bold" style={{ color: "#fefefd" }}>{stats.residents.avgPointsPerParticipant.toFixed(0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Prizes Redeemed</span>
                    <span className="font-bold" style={{ color: "#10B981" }}>{stats.residents.prizesRedeemed}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <Card className="bg-card/50 backdrop-blur-sm border-white/5">
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 mb-6">
                <TabsTrigger value="contractors">Contractor Leaderboard</TabsTrigger>
                <TabsTrigger value="clients">Client Leaderboard</TabsTrigger>
                <TabsTrigger value="residents">Scavenger Hunt</TabsTrigger>
              </TabsList>

              <TabsContent value="contractors">
                <LeaderboardTable data={contractorLeaderboard} title="Top Contractors" scoreLabel="Jobs Completed" />
              </TabsContent>

              <TabsContent value="clients">
                <LeaderboardTable data={clientLeaderboard} title="Top Clients" scoreLabel="Campaign Score" />
              </TabsContent>

              <TabsContent value="residents">
                <LeaderboardTable data={residentLeaderboard} title="Top Hunters" scoreLabel="Points" />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}

function LeaderboardTable({
  data,
  title,
  scoreLabel
}: {
  data?: LeaderboardEntry[];
  title: string;
  scoreLabel: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "rgba(254, 254, 253, 0.5)" }}>No data available</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-bold mb-4" style={{ color: "#fefefd" }}>{title}</h3>
      <div className="space-y-2">
        {data.map((entry) => (
          <div
            key={entry.rank}
            className="flex items-center justify-between p-4 rounded-lg"
            style={{
              background: entry.rank <= 3
                ? entry.rank === 1
                  ? "rgba(251, 191, 36, 0.1)"
                  : entry.rank === 2
                  ? "rgba(192, 192, 192, 0.1)"
                  : "rgba(205, 127, 50, 0.1)"
                : "rgba(255, 255, 255, 0.02)",
            }}
          >
            <div className="flex items-center gap-4">
              <div
                className="flex items-center justify-center w-10 h-10 rounded-full font-bold"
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
                <p className="font-bold" style={{ color: "#fefefd" }}>{entry.name}</p>
                {entry.tier && (
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>{entry.tier}</p>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="font-bold text-xl" style={{ color: "#fefefd" }}>{entry.score}</p>
              <p className="text-xs" style={{ color: "rgba(254, 254, 253, 0.5)" }}>{scoreLabel}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
