import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Gift } from "lucide-react";

interface Reward {
  id: string;
  code: string;
  rewardText: string;
  isRedeemed: boolean;
  redeemedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
  businessName: string | null;
  residentDevice: string | null;
}

const glassCard = { background: "rgba(15,23,42,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16 };

export default function AdminFFRewards() {
  const { data: rewards } = useQuery<Reward[]>({
    queryKey: ["admin-ff-rewards"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/rewards", { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    refetchInterval: 15000,
  });

  const redeemed = (rewards || []).filter(r => r.isRedeemed).length;
  const pending = (rewards || []).filter(r => !r.isRedeemed).length;
  const expired = (rewards || []).filter(r => !r.isRedeemed && r.expiresAt && new Date(r.expiresAt) < new Date()).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>Rewards</h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254,254,253,0.55)" }}>
            Track issued reward codes and redemptions
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Issued", value: rewards?.length ?? "—", color: "#3B82F6" },
            { label: "Redeemed", value: redeemed, color: "#10B981" },
            { label: "Pending", value: pending, color: "#F59E0B" },
          ].map(s => (
            <Card key={s.label} style={glassCard} className="border-0">
              <CardContent className="pt-5 pb-4">
                <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "rgba(254,254,253,0.4)" }}>{s.label}</p>
                <p className="text-3xl font-extrabold" style={{ color: s.color }}>{s.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card style={glassCard} className="border-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: "#fefefd" }}>
              <Gift className="w-5 h-5 text-primary" />
              Reward Codes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!rewards || rewards.length === 0 ? (
              <p className="text-center py-10" style={{ color: "rgba(254,254,253,0.35)" }}>No rewards issued yet</p>
            ) : (
              <div className="space-y-2">
                {rewards.map((reward) => {
                  const isExpired = reward.expiresAt && new Date(reward.expiresAt) < new Date() && !reward.isRedeemed;
                  return (
                    <div
                      key={reward.id}
                      className="flex items-center gap-4 p-3 rounded-xl"
                      style={{
                        background: reward.isRedeemed ? "rgba(16,185,129,0.05)" : isExpired ? "rgba(100,100,100,0.05)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${reward.isRedeemed ? "rgba(16,185,129,0.15)" : isExpired ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.05)"}`,
                      }}
                      data-testid={`reward-row-${reward.id}`}
                    >
                      <code className="text-sm font-mono font-bold" style={{ color: reward.isRedeemed ? "#10B981" : isExpired ? "rgba(254,254,253,0.25)" : "#3b82f6", letterSpacing: "1px" }}>
                        {reward.code}
                      </code>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: "#fefefd" }}>{reward.rewardText}</p>
                        <p className="text-xs" style={{ color: "rgba(254,254,253,0.4)" }}>
                          {reward.businessName || "Unknown"} · Device: {(reward.residentDevice || "").slice(0, 12)}…
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {reward.isRedeemed ? (
                          <Badge className="text-[10px] bg-green-500/15 text-green-400 border border-green-500/20">Redeemed</Badge>
                        ) : isExpired ? (
                          <Badge className="text-[10px] bg-gray-500/15 text-gray-400 border border-gray-500/20">Expired</Badge>
                        ) : (
                          <Badge className="text-[10px] bg-yellow-500/15 text-yellow-400 border border-yellow-500/20">Active</Badge>
                        )}
                        <span className="text-[10px]" style={{ color: "rgba(254,254,253,0.3)" }}>
                          {new Date(reward.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
