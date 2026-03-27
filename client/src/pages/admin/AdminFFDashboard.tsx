import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AdminLayout from "@/pages/admin/AdminLayout";
import { ScanLine, Users, Gift, Store, ShieldX, TrendingUp } from "lucide-react";

interface FFStats {
  totalScans: number;
  totalResidents: number;
  totalRewards: number;
  activeBusinesses: number;
  rewardsRedeemed: number;
  fraudBlocked: number;
}

interface ActivityItem {
  id: string;
  deviceId: string;
  earnedCoins: number;
  rewardIssued: boolean;
  fraudBlocked: boolean;
  fraudReason: string | null;
  distanceM: number | null;
  createdAt: string;
  businessName: string | null;
  businessIcon: string | null;
}

const glassCard = { background: "rgba(15,23,42,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16 };

export default function AdminFFDashboard() {
  const { data: stats } = useQuery<FFStats>({
    queryKey: ["admin-ff-stats"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/stats", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    refetchInterval: 15000,
  });

  const { data: activity } = useQuery<ActivityItem[]>({
    queryKey: ["admin-ff-activity"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/activity", { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    refetchInterval: 10000,
  });

  const statCards = [
    { label: "Total Scans", value: stats?.totalScans ?? "—", icon: ScanLine, color: "#3B82F6" },
    { label: "Residents", value: stats?.totalResidents ?? "—", icon: Users, color: "#10B981" },
    { label: "Rewards Issued", value: stats?.totalRewards ?? "—", icon: Gift, color: "#F59E0B" },
    { label: "Active Locations", value: stats?.activeBusinesses ?? "—", icon: Store, color: "#8B5CF6" },
    { label: "Rewards Redeemed", value: stats?.rewardsRedeemed ?? "—", icon: TrendingUp, color: "#10B981" },
    { label: "Fraud Blocked", value: stats?.fraudBlocked ?? "—", icon: ShieldX, color: "#F43F5E" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>
            FlyerFi Scan Platform
          </h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254,254,253,0.55)" }}>
            Real-time scan activity, resident stats, and reward tracking
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {statCards.map((s) => (
            <Card key={s.label} style={glassCard} className="border-0">
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "rgba(254,254,253,0.45)" }}>{s.label}</p>
                    <p className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>{s.value}</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${s.color}20` }}>
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card style={glassCard} className="border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: "#fefefd" }}>
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              Live Activity Feed
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!activity || activity.length === 0 ? (
              <p className="text-center py-8" style={{ color: "rgba(254,254,253,0.35)" }}>No scan activity yet</p>
            ) : (
              <div className="space-y-2">
                {activity.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 p-3 rounded-xl"
                    style={{
                      background: item.fraudBlocked
                        ? "rgba(244,63,94,0.06)"
                        : item.rewardIssued
                        ? "rgba(16,185,129,0.06)"
                        : "rgba(255,255,255,0.02)",
                      border: `1px solid ${item.fraudBlocked ? "rgba(244,63,94,0.15)" : item.rewardIssued ? "rgba(16,185,129,0.12)" : "rgba(255,255,255,0.04)"}`,
                    }}
                    data-testid={`activity-item-${item.id}`}
                  >
                    <div className="text-2xl">{item.businessIcon || "📍"}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: "#fefefd" }}>
                        {item.businessName || "Unknown Location"}
                      </p>
                      <p className="text-xs" style={{ color: "rgba(254,254,253,0.4)" }}>
                        Device: {item.deviceId.slice(0, 16)}…
                        {item.distanceM != null && ` · ${Math.round(item.distanceM)}m away`}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {item.fraudBlocked ? (
                        <Badge className="text-[10px] bg-red-500/20 text-red-400 border border-red-500/30">
                          Blocked · {item.fraudReason}
                        </Badge>
                      ) : item.rewardIssued ? (
                        <Badge className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30">
                          +{item.earnedCoins}🪙 Reward
                        </Badge>
                      ) : (
                        <Badge className="text-[10px] bg-blue-500/20 text-blue-400 border border-blue-500/30">
                          +{item.earnedCoins}🪙 Scan
                        </Badge>
                      )}
                      <span className="text-[10px]" style={{ color: "rgba(254,254,253,0.3)" }}>
                        {new Date(item.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
