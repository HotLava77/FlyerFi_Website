import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Trophy, Gift, MapPin, Scan, Crown, Medal, Award, Zap } from "lucide-react";
import { HeroButton } from "@/components/hero-button";
import { StatusStrip } from "@/components/hunt/StatusStrip";
import { StampBoard } from "@/components/hunt/StampBoard";
import { DailyMissionsCard } from "@/components/hunt/DailyMissionsCard";
import { ScanRewardModal } from "@/components/hunt/ScanRewardModal";

interface HuntParticipant {
  name: string;
  totalPoints: number;
  totalScans: number;
  uniqueBusinesses: number;
  tier: string;
  rank?: number;
}

interface HuntPrize {
  id: string;
  name: string;
  description: string;
  tier: string;
  pointsRequired: number;
  prizeValue: string;
  totalAvailable?: number;
  totalClaimed: number;
}

interface UserProgress {
  name: string;
  email: string;
  totalPoints: number;
  totalScans: number;
  uniqueBusinesses: number;
  tier: string;
  nextTierPoints: number;
  rank: number;
  xpTotal: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  stampBoard: {
    filled: number;
    total: number;
    completedCount: number;
    boardNumber: number;
  };
  dailyMissions: Array<{
    code: string;
    title: string;
    description: string;
    progress: number;
    goal: number;
    completed: boolean;
    rewardPoints: number;
    rewardXp: number;
  }>;
}

export default function ScavengerHuntPage() {
  const queryClient = useQueryClient();
  const [isJoined, setIsJoined] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const [scanReward, setScanReward] = useState<any>(null);

  const storedEmail = typeof window !== "undefined" ? localStorage.getItem("hunt_email") : null;

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<HuntParticipant[]>({
    queryKey: ["hunt-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/public/hunt/leaderboard");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: prizes } = useQuery<HuntPrize[]>({
    queryKey: ["hunt-prizes"],
    queryFn: async () => {
      const res = await fetch("/api/public/hunt/prizes");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: userProgress } = useQuery<UserProgress>({
    queryKey: ["hunt-progress", storedEmail],
    queryFn: async () => {
      const res = await fetch(`/api/public/hunt/progress?email=${storedEmail}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!storedEmail,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/public/hunt/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      if (!res.ok) throw new Error("Failed to join");
      return res.json();
    },
    onSuccess: () => {
      if (typeof window !== "undefined") {
        localStorage.setItem("hunt_email", email);
      }
      setIsJoined(true);
      queryClient.invalidateQueries({ queryKey: ["hunt-progress"] });
      queryClient.invalidateQueries({ queryKey: ["hunt-leaderboard"] });
    },
  });

  const scanMutation = useMutation({
    mutationFn: async (payload: { email: string; campaignId: string }) => {
      const res = await fetch("/api/public/hunt/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Scan failed");
      return data;
    },
    onSuccess: (data) => {
      setScanReward(data.reward);
      setRewardModalOpen(true);
      queryClient.invalidateQueries({ queryKey: ["hunt-progress"] });
      queryClient.invalidateQueries({ queryKey: ["hunt-leaderboard"] });
    },
  });

  const getTierInfo = (tier: string) => {
    switch (tier) {
      case "platinum":
        return { name: "Platinum Explorer", color: "#E5E4E2", points: 1000 };
      case "gold":
        return { name: "Gold Explorer", color: "#FFD700", points: 500 };
      case "silver":
        return { name: "Silver Explorer", color: "#C0C0C0", points: 250 };
      case "bronze":
        return { name: "Bronze Explorer", color: "#CD7F32", points: 0 };
      default:
        return { name: "Explorer", color: "#708bfc", points: 0 };
    }
  };

  const hasJoined = isJoined || !!storedEmail;

  return (
    <div className="min-h-screen" style={{ background: "#0a0e1a" }}>
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: "url(/assets/images/hero-map-bg.png)",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 py-20 text-center">
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4" style={{ color: "#fefefd" }}>
            🎯 The Great Business Hunt
          </h1>
          <p className="text-xl md:text-2xl mb-2" style={{ color: "#eeabf9" }}>
            Discover Local Businesses. Earn Points. Win Prizes!
          </p>
          <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
            Scan QR codes on flyers to collect points and climb the leaderboard
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
        {/* Join or Progress Card */}
        {!hasJoined ? (
          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Join the Hunt</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-6" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                Enter your details to start earning points! You'll get a unique tracker that works across all participating businesses.
              </p>
              <div className="max-w-md space-y-4">
                <div>
                  <label className="block text-sm mb-2" style={{ color: "#fefefd" }}>
                    Your Name
                  </label>
                  <Input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="John Doe"
                    className="bg-white/5 border-white/10 text-white"
                    data-testid="input-hunt-name"
                  />
                </div>
                <div>
                  <label className="block text-sm mb-2" style={{ color: "#fefefd" }}>
                    Email Address
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="john@example.com"
                    className="bg-white/5 border-white/10 text-white"
                    data-testid="input-hunt-email"
                  />
                </div>
                <HeroButton
                  fullWidth
                  padding="12px 32px"
                  fontSize="15px"
                  onClick={() => joinMutation.mutate()}
                  disabled={!name || !email || joinMutation.isPending}
                >
                  {joinMutation.isPending ? "Joining..." : "Start Hunting! 🎯"}
                </HeroButton>
              </div>
            </CardContent>
          </Card>
        ) : userProgress && (
          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div
                    className="inline-flex p-4 rounded-full mb-3"
                    style={{ background: `${getTierInfo(userProgress.tier).color}20` }}
                  >
                    {userProgress.tier === "platinum" && <Crown className="h-8 w-8" style={{ color: getTierInfo(userProgress.tier).color }} />}
                    {userProgress.tier === "gold" && <Trophy className="h-8 w-8" style={{ color: getTierInfo(userProgress.tier).color }} />}
                    {userProgress.tier === "silver" && <Medal className="h-8 w-8" style={{ color: getTierInfo(userProgress.tier).color }} />}
                    {userProgress.tier === "bronze" && <Award className="h-8 w-8" style={{ color: getTierInfo(userProgress.tier).color }} />}
                  </div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Your Tier</p>
                  <p className="text-xl font-bold" style={{ color: getTierInfo(userProgress.tier).color }}>
                    {getTierInfo(userProgress.tier).name}
                  </p>
                </div>

                <div className="text-center">
                  <Trophy className="h-8 w-8 mx-auto mb-3" style={{ color: "#FFD700" }} />
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Your Rank</p>
                  <p className="text-3xl font-bold" style={{ color: "#fefefd" }}>
                    #{userProgress.rank}
                  </p>
                </div>

                <div className="text-center">
                  <Zap className="h-8 w-8 mx-auto mb-3" style={{ color: "#F59E0B" }} />
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Total Points</p>
                  <p className="text-3xl font-bold" style={{ color: "#fefefd" }}>
                    {userProgress.totalPoints}
                  </p>
                </div>

                <div className="text-center">
                  <MapPin className="h-8 w-8 mx-auto mb-3" style={{ color: "#3B82F6" }} />
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Businesses Found</p>
                  <p className="text-3xl font-bold" style={{ color: "#fefefd" }}>
                    {userProgress.uniqueBusinesses}
                  </p>
                </div>
              </div>

              {userProgress.tier !== "platinum" && (
                <div className="mt-6 pt-6 border-t" style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                      Progress to next tier
                    </p>
                    <p className="text-sm font-medium" style={{ color: "#fefefd" }}>
                      {userProgress.totalPoints} / {userProgress.nextTierPoints} points
                    </p>
                  </div>
                  <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
                      style={{
                        width: `${Math.min((userProgress.totalPoints / userProgress.nextTierPoints) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* XP / Streak / Level / Points strip */}
        {userProgress && (
          <StatusStrip
            level={userProgress.level}
            xpTotal={userProgress.xpTotal}
            currentStreak={userProgress.currentStreak}
            totalPoints={userProgress.totalPoints}
          />
        )}

        {/* Stamp Board + Daily Missions */}
        {userProgress && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <StampBoard
              filled={userProgress.stampBoard.filled}
              total={userProgress.stampBoard.total}
              completedCount={userProgress.stampBoard.completedCount}
            />
            <DailyMissionsCard missions={userProgress.dailyMissions} />
          </div>
        )}

        {/* How It Works */}
        <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: "rgba(59, 130, 246, 0.1)" }}>
                  <Scan className="h-8 w-8" style={{ color: "#3B82F6" }} />
                </div>
                <h3 className="text-lg font-bold mb-2" style={{ color: "#fefefd" }}>1. Scan QR Codes</h3>
                <p style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Find FlyerFi flyers around town and scan the QR codes
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: "rgba(245, 158, 11, 0.1)" }}>
                  <Zap className="h-8 w-8" style={{ color: "#F59E0B" }} />
                </div>
                <h3 className="text-lg font-bold mb-2" style={{ color: "#fefefd" }}>2. Earn Points</h3>
                <p style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Get 10 points per scan + bonus points for streaks and milestones
                </p>
              </div>

              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center" style={{ background: "rgba(16, 185, 129, 0.1)" }}>
                  <Gift className="h-8 w-8" style={{ color: "#10B981" }} />
                </div>
                <h3 className="text-lg font-bold mb-2" style={{ color: "#fefefd" }}>3. Win Prizes</h3>
                <p style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Redeem points for discounts, freebies, and exclusive rewards
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Leaderboard */}
        <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>🏆 Top Hunters</CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboardLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
              </div>
            ) : !leaderboard || leaderboard.length === 0 ? (
              <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                No participants yet. Be the first!
              </p>
            ) : (
              <div className="space-y-3">
                {leaderboard.slice(0, 10).map((participant, index) => {
                  const tierInfo = getTierInfo(participant.tier);
                  return (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 rounded-lg"
                      style={{
                        background: index < 3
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
                            background: index === 0
                              ? "rgba(251, 191, 36, 0.2)"
                              : index === 1
                              ? "rgba(192, 192, 192, 0.2)"
                              : index === 2
                              ? "rgba(205, 127, 50, 0.2)"
                              : "rgba(255, 255, 255, 0.05)",
                            color: index === 0
                              ? "#FCD34D"
                              : index === 1
                              ? "#E5E7EB"
                              : index === 2
                              ? "#CD7F32"
                              : "#fefefd",
                          }}
                        >
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : participant.rank || index + 1}
                        </div>
                        <div>
                          <p className="font-bold" style={{ color: "#fefefd" }}>
                            {participant.name}
                          </p>
                          <div className="flex items-center gap-3 text-sm mt-1">
                            <span style={{ color: tierInfo.color }}>
                              {tierInfo.name}
                            </span>
                            <span style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                              {participant.uniqueBusinesses} businesses
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-2xl" style={{ color: "#F59E0B" }}>
                          {participant.totalPoints}
                        </p>
                        <p className="text-xs" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                          points
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Prizes */}
        {prizes && prizes.length > 0 && (
          <Card style={{ background: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" }}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>🎁 Available Prizes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {prizes.map((prize) => {
                  const tierInfo = getTierInfo(prize.tier);
                  const canRedeem = userProgress && userProgress.totalPoints >= prize.pointsRequired;
                  const isAvailable = !prize.totalAvailable || prize.totalClaimed < prize.totalAvailable;

                  return (
                    <div
                      key={prize.id}
                      className="p-4 rounded-lg"
                      style={{
                        background: "rgba(255, 255, 255, 0.03)",
                        border: `2px solid ${tierInfo.color}30`,
                        opacity: !isAvailable ? 0.5 : 1
                      }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div
                          className="p-2 rounded-lg"
                          style={{ background: `${tierInfo.color}20` }}
                        >
                          <Gift className="h-6 w-6" style={{ color: tierInfo.color }} />
                        </div>
                        <div
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{
                            background: `${tierInfo.color}20`,
                            color: tierInfo.color
                          }}
                        >
                          {prize.pointsRequired} pts
                        </div>
                      </div>
                      <h3 className="font-bold mb-1" style={{ color: "#fefefd" }}>
                        {prize.name}
                      </h3>
                      <p className="text-sm mb-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                        {prize.description}
                      </p>
                      <p className="text-lg font-bold mb-3" style={{ color: "#10B981" }}>
                        {prize.prizeValue}
                      </p>
                      {!isAvailable && (
                        <p className="text-xs text-red-400">Sold Out</p>
                      )}
                      {isAvailable && canRedeem && (
                        <HeroButton
                          fullWidth
                          padding="10px 24px"
                          fontSize="14px"
                          onClick={() => {}}
                        >
                          Redeem Now
                        </HeroButton>
                      )}
                      {isAvailable && !canRedeem && (
                        <p className="text-xs text-center" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                          Need {prize.pointsRequired - (userProgress?.totalPoints || 0)} more points
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <ScanRewardModal
        open={rewardModalOpen}
        onClose={() => setRewardModalOpen(false)}
        reward={scanReward}
      />
    </div>
  );
}
