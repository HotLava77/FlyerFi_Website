import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Calendar, Home, QrCode, DollarSign, MapPin, Eye, MessageSquare, BarChart3 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";
import { format } from "date-fns";
import { SMSCampaignModal } from "@/components/sms-campaign-modal";

interface DashboardStats {
  activeCampaigns: number;
  totalHomes: number;
  totalScans: number;
  totalSpent: number;
}

interface Campaign {
  id: string;
  name: string;
  status: string;
  estimatedHomes: number;
  totalPriceCents: number;
  scheduledDate: string | null;
  createdAt: string;
  qrScans?: number;
}

interface QrScanData {
  date: string;
  scans: number;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [smsModalCampaignId, setSmsModalCampaignId] = useState<string | null>(null);

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["client-dashboard-stats"],
    queryFn: async () => {
      const res = await fetch("/api/client/dashboard-stats", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stats");
      return res.json();
    },
  });

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<Campaign[]>({
    queryKey: ["client-campaigns"],
    queryFn: async () => {
      const res = await fetch("/api/client/campaigns", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch campaigns");
      return res.json();
    },
  });

  const scanChartData: QrScanData[] = campaigns
    ? campaigns
        .filter((c) => c.qrScans && c.qrScans > 0)
        .map((c) => ({
          date: format(new Date(c.createdAt), "MMM dd"),
          scans: c.qrScans || 0,
        }))
        .slice(-7)
    : [];

  const isLoading = statsLoading || campaignsLoading;

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />

      <main className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
            Welcome back, {user?.firstName || "Client"}
          </h1>
          <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Here's your campaign performance overview
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium" style={{ color: "#fefefd" }}>
                    Active Campaigns
                  </CardTitle>
                  <Calendar className="h-5 w-5" style={{ color: "#01b0f8" }} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-active-campaigns">
                    {stats?.activeCampaigns || 0}
                  </div>
                  <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>Currently running</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium" style={{ color: "#fefefd" }}>
                    Total Homes Reached
                  </CardTitle>
                  <Home className="h-5 w-5" style={{ color: "#4972e6" }} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-total-homes">
                    {(stats?.totalHomes || 0).toLocaleString()}
                  </div>
                  <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>Across all campaigns</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium" style={{ color: "#fefefd" }}>
                    QR Code Scans
                  </CardTitle>
                  <QrCode className="h-5 w-5" style={{ color: "#25a7da" }} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-total-scans">
                    {stats?.totalScans || 0}
                  </div>
                  <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>Total engagement</p>
                </CardContent>
              </Card>

              <Card className="glass-card border-0">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium" style={{ color: "#fefefd" }}>
                    Total Spent
                  </CardTitle>
                  <DollarSign className="h-5 w-5" style={{ color: "#eeabf9" }} />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-total-spent">
                    ${((stats?.totalSpent || 0) / 100).toFixed(2)}
                  </div>
                  <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }}>Investment to date</p>
                </CardContent>
              </Card>
            </div>

            {scanChartData.length > 0 && (
              <Card className="glass-card border-0 mb-8">
                <CardHeader>
                  <CardTitle style={{ color: "#fefefd" }}>QR Scan Activity</CardTitle>
                  <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                    Recent engagement trends
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={scanChartData}>
                      <defs>
                        <linearGradient id="scanGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis dataKey="date" stroke="rgba(254, 254, 253, 0.5)" />
                      <YAxis stroke="rgba(254, 254, 253, 0.5)" />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(15,23,42,0.9)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: "8px",
                          color: "#fefefd",
                        }}
                      />
                      <Area type="monotone" dataKey="scans" stroke="#3B82F6" fillOpacity={1} fill="url(#scanGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <Card className="glass-card border-0">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle style={{ color: "#fefefd" }}>Your Campaigns</CardTitle>
                  <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                    Manage and track your active marketing campaigns
                  </CardDescription>
                </div>
                <Link href="/dashboard/create">
                  <div className="button-container cursor-pointer">
                    <div className="corner corner-tl"></div>
                    <div className="corner corner-tr"></div>
                    <div className="corner corner-bl"></div>
                    <div className="corner corner-br"></div>
                    <div className="button-inner-border">
                      <button className="advertise-button" style={{ padding: "12px 24px", fontSize: "0.9rem" }} data-testid="button-create-campaign">
                        Create Campaign
                      </button>
                    </div>
                  </div>
                </Link>
              </CardHeader>
              <CardContent>
                {!campaigns || campaigns.length === 0 ? (
                  <div className="text-center py-12">
                    <MapPin className="h-12 w-12 mx-auto mb-4" style={{ color: "rgba(254, 254, 253, 0.3)" }} />
                    <p className="text-lg mb-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>No campaigns yet</p>
                    <p className="text-sm mb-6" style={{ color: "rgba(254, 254, 253, 0.4)" }}>
                      Create your first campaign to start reaching customers
                    </p>
                    <Link href="/dashboard/create">
                      <div className="button-container inline-block cursor-pointer">
                        <div className="corner corner-tl"></div>
                        <div className="corner corner-tr"></div>
                        <div className="corner corner-bl"></div>
                        <div className="corner corner-br"></div>
                        <div className="button-inner-border">
                          <button className="advertise-button" style={{ padding: "14px 32px" }} data-testid="button-get-started">
                            Get Started
                          </button>
                        </div>
                      </div>
                    </Link>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b" style={{ borderColor: "rgba(255,255,255,0.1)" }}>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Campaign</th>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Status</th>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Homes</th>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Cost</th>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Scheduled</th>
                          <th className="text-left py-3 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {campaigns.map((campaign) => (
                          <tr
                            key={campaign.id}
                            className="border-b hover:bg-white/5 transition-colors"
                            style={{ borderColor: "rgba(255,255,255,0.05)" }}
                            data-testid={`row-campaign-${campaign.id}`}
                          >
                            <td className="py-4 px-4">
                              <div className="font-medium" style={{ color: "#fefefd" }}>{campaign.name}</div>
                            </td>
                            <td className="py-4 px-4">
                              <StatusBadge status={campaign.status} />
                            </td>
                            <td className="py-4 px-4" style={{ color: "#fefefd" }}>
                              {campaign.estimatedHomes.toLocaleString()}
                            </td>
                            <td className="py-4 px-4" style={{ color: "#fefefd" }}>
                              ${(campaign.totalPriceCents / 100).toFixed(2)}
                            </td>
                            <td className="py-4 px-4" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                              {campaign.scheduledDate
                                ? format(new Date(campaign.scheduledDate), "MMM dd, yyyy")
                                : "Not scheduled"}
                            </td>
                            <td className="py-4 px-4">
                              <div className="flex items-center gap-2">
                                <Link href={`/dashboard/campaigns/${campaign.id}`}>
                                  <button
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all hover:bg-blue-500/20"
                                    style={{ color: "#3B82F6" }}
                                    data-testid={`button-view-campaign-${campaign.id}`}
                                  >
                                    <Eye className="h-4 w-4" />
                                    View
                                  </button>
                                </Link>
                                <button
                                  onClick={() => setSmsModalCampaignId(campaign.id)}
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all hover:bg-purple-500/20"
                                  style={{ color: "#eeabf9" }}
                                  data-testid={`button-sms-campaign-${campaign.id}`}
                                >
                                  <MessageSquare className="h-4 w-4" />
                                  SMS
                                </button>
                                <Link href={`/dashboard/campaigns/${campaign.id}/analytics`}>
                                  <button
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all hover:bg-cyan-500/20"
                                    style={{ color: "#01b0f8" }}
                                    data-testid={`button-analytics-campaign-${campaign.id}`}
                                  >
                                    <BarChart3 className="h-4 w-4" />
                                    Analytics
                                  </button>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      {smsModalCampaignId && (
        <SMSCampaignModal
          campaignId={smsModalCampaignId}
          isOpen={!!smsModalCampaignId}
          onClose={() => setSmsModalCampaignId(null)}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
    draft: { label: "Draft", color: "#9CA3AF", bg: "rgba(156, 163, 175, 0.1)" },
    pending_assignment: { label: "Pending", color: "#F59E0B", bg: "rgba(245, 158, 11, 0.1)" },
    assigned: { label: "Assigned", color: "#3B82F6", bg: "rgba(59, 130, 246, 0.1)" },
    in_progress: { label: "In Progress", color: "#10B981", bg: "rgba(16, 185, 129, 0.1)" },
    completed: { label: "Completed", color: "#8B5CF6", bg: "rgba(139, 92, 246, 0.1)" },
    paused: { label: "Paused", color: "#6B7280", bg: "rgba(107, 114, 128, 0.1)" },
    proof_submitted: { label: "Under Review", color: "#06B6D4", bg: "rgba(6, 182, 212, 0.1)" },
    proof_rejected: { label: "Rejected", color: "#EF4444", bg: "rgba(239, 68, 68, 0.1)" },
    cancelled: { label: "Cancelled", color: "#EF4444", bg: "rgba(239, 68, 68, 0.1)" },
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span
      className="px-3 py-1 rounded-full text-xs font-medium"
      style={{ color: config.color, background: config.bg }}
    >
      {config.label}
    </span>
  );
}
