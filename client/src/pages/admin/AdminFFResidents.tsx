import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Users } from "lucide-react";

interface Resident {
  id: string;
  deviceId: string;
  email: string | null;
  coins: number;
  streak: number;
  lastActive: string | null;
  createdAt: string;
}

const glassCard = { background: "rgba(15,23,42,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16 };

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "Never";
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function AdminFFResidents() {
  const { data: residents } = useQuery<Resident[]>({
    queryKey: ["admin-ff-residents"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/residents", { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    refetchInterval: 30000,
  });

  const totalCoins = (residents || []).reduce((s, r) => s + r.coins, 0);
  const withEmail = (residents || []).filter(r => r.email).length;
  const activeToday = (residents || []).filter(r => {
    if (!r.lastActive) return false;
    return Date.now() - new Date(r.lastActive).getTime() < 86400000;
  }).length;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>Residents</h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254,254,253,0.55)" }}>
            All registered app participants
          </p>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Residents", value: residents?.length ?? "—", color: "#3B82F6" },
            { label: "Active Today", value: activeToday, color: "#10B981" },
            { label: "Total Coins Earned", value: totalCoins.toLocaleString(), color: "#F59E0B" },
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
              <Users className="w-5 h-5 text-primary" />
              Resident Leaderboard
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!residents || residents.length === 0 ? (
              <p className="text-center py-10" style={{ color: "rgba(254,254,253,0.35)" }}>No residents yet</p>
            ) : (
              <div className="space-y-2">
                {residents.map((r, i) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-4 p-3 rounded-xl"
                    style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}
                    data-testid={`resident-row-${r.id}`}
                  >
                    <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm"
                      style={{ background: i < 3 ? "rgba(245,158,11,0.15)" : "rgba(255,255,255,0.05)", color: i < 3 ? "#F59E0B" : "rgba(254,254,253,0.5)" }}>
                      {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono" style={{ color: "#fefefd" }}>{r.deviceId.slice(0, 20)}…</p>
                      {r.email && <p className="text-xs" style={{ color: "rgba(254,254,253,0.4)" }}>{r.email}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold" style={{ color: "#F59E0B" }}>🪙 {r.coins}</p>
                      {r.streak > 0 && <p className="text-xs" style={{ color: "#F59E0B" }}>🔥 {r.streak} day streak</p>}
                    </div>
                    <div className="text-right w-20">
                      <p className="text-xs" style={{ color: "rgba(254,254,253,0.35)" }}>{timeAgo(r.lastActive)}</p>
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
