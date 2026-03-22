import { useQuery } from "@tanstack/react-query";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { DollarSign, Map, CheckCircle, TrendingUp, Star, Briefcase } from "lucide-react";

interface AdminAnalytics {
  revenueChart: { month: string; revenue: number }[];
  statusChart: { name: string; value: number }[];
  topContractors: { name: string; jobs: number; score: number; rating: number }[];
  totalRevenue: number;
  totalCampaigns: number;
  completedCampaigns: number;
  avgCampaignValue: number;
}

const COLORS = ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981", "#6366F1", "#EF4444"];

const tooltipStyle = {
  contentStyle: {
    background: "rgba(10,14,26,0.95)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px",
    color: "#fefefd",
  },
};

function StatCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string; sub?: string; color: string }) {
  return (
    <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <CardContent className="pt-6 pb-6">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-lg" style={{ background: `${color}15` }}>
            <Icon className="h-6 w-6" style={{ color }} />
          </div>
          <div>
            <p className="text-sm" style={{ color: "rgba(254,254,253,0.55)" }}>{label}</p>
            <p className="text-2xl font-extrabold mt-0.5" style={{ color: "#fefefd" }}>{value}</p>
            {sub && <p className="text-xs mt-1" style={{ color: "rgba(254,254,253,0.35)" }}>{sub}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const statusLabels: Record<string, string> = {
  draft: "Draft",
  pending_assignment: "Pending",
  assigned: "Assigned",
  in_progress: "In Progress",
  paused: "Paused",
  proof_submitted: "Proof Review",
  proof_rejected: "Rejected",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function AdminAnalytics() {
  const { data: analytics, isLoading } = useQuery<AdminAnalytics>({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/admin/analytics", { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>Platform Analytics</h1>
          <p className="text-base mt-1" style={{ color: "rgba(254,254,253,0.5)" }}>Real-time overview of FlyerFi performance</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-24">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
          </div>
        ) : !analytics ? null : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard icon={DollarSign} label="Total Revenue" value={`$${(analytics.totalRevenue / 100).toLocaleString()}`} color="#10B981" />
              <StatCard icon={Map} label="Total Campaigns" value={analytics.totalCampaigns.toString()} color="#3B82F6" />
              <StatCard icon={CheckCircle} label="Completed" value={analytics.completedCampaigns.toString()}
                sub={`${analytics.totalCampaigns > 0 ? ((analytics.completedCampaigns / analytics.totalCampaigns) * 100).toFixed(0) : 0}% completion rate`} color="#eeabf9" />
              <StatCard icon={TrendingUp} label="Avg Campaign Value" value={`$${(analytics.avgCampaignValue / 100).toFixed(0)}`} color="#F59E0B" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <CardHeader>
                  <CardTitle style={{ color: "#fefefd" }}>Monthly Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  {analytics.revenueChart.length === 0 ? (
                    <p className="text-center py-10 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No paid campaigns yet</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={analytics.revenueChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                        <XAxis dataKey="month" stroke="rgba(254,254,253,0.4)" tick={{ fontSize: 11 }} />
                        <YAxis stroke="rgba(254,254,253,0.4)" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${v}`} />
                        <Tooltip {...tooltipStyle} formatter={(v: any) => [`$${v}`, "Revenue"]} />
                        <Bar dataKey="revenue" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <CardHeader>
                  <CardTitle style={{ color: "#fefefd" }}>Campaign Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {analytics.statusChart.length === 0 ? (
                    <p className="text-center py-10 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No campaigns yet</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={analytics.statusChart.map(s => ({ ...s, name: statusLabels[s.name] || s.name }))}
                          cx="50%" cy="50%" outerRadius={85} dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                          {analytics.statusChart.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip {...tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <CardHeader>
                <CardTitle style={{ color: "#fefefd" }}>Top Contractors</CardTitle>
              </CardHeader>
              <CardContent>
                {analytics.topContractors.length === 0 ? (
                  <p className="text-center py-8 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No contractors yet</p>
                ) : (
                  <div className="space-y-3">
                    {analytics.topContractors.map((c, i) => (
                      <div key={i} data-testid={`row-contractor-${i}`}
                        className="flex items-center justify-between p-4 rounded-lg"
                        style={{ background: "rgba(255,255,255,0.03)" }}>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
                            style={{ background: "rgba(59,130,246,0.15)", color: "#3B82F6" }}>
                            {i + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-sm" style={{ color: "#fefefd" }}>{c.name}</p>
                            <p className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>
                              Reliability: {c.score}%
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6 text-right">
                          <div>
                            <p className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>Jobs</p>
                            <p className="font-bold text-sm" style={{ color: "#fefefd" }}>{c.jobs}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4" fill="#FCD34D" stroke="none" />
                            <span className="font-bold text-sm" style={{ color: "#fefefd" }}>{c.rating.toFixed(1)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
