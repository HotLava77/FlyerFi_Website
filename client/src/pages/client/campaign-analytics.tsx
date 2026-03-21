import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { QrCode, Users, TrendingUp, MapPin, ArrowLeft, Star } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

interface Analytics {
  campaign: {
    id: string;
    name: string;
    estimatedHomes: number;
    status: string;
    hasQR: boolean;
  };
  qrScans: { id: string; scannedAt: string; deviceType: string | null }[];
  leads: { id: string; firstName: string; phone: string; email: string | null; createdAt: string }[];
  hourlyDistribution: { hour: string; scans: number }[];
  deviceBreakdown: { name: string; value: number }[];
  conversionRate: number;
}

const COLORS = ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) {
  return (
    <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <CardContent className="pt-5 pb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg" style={{ background: `${color}15` }}>
            <Icon className="h-5 w-5" style={{ color }} />
          </div>
          <div>
            <p className="text-xs" style={{ color: "rgba(254,254,253,0.55)" }}>{label}</p>
            <p className="text-xl font-bold" style={{ color: "#fefefd" }}>{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const tooltipStyle = {
  contentStyle: {
    background: "rgba(10,14,26,0.95)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px",
    color: "#fefefd",
  },
};

export default function CampaignAnalytics() {
  const [, params] = useRoute("/dashboard/campaigns/:id/analytics");
  const campaignId = params?.id;
  const [ratingSubmitted, setRatingSubmitted] = useState(false);
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState("");

  const { data: analytics, isLoading } = useQuery<Analytics>({
    queryKey: ["campaign-analytics", campaignId],
    queryFn: async () => {
      const res = await fetch(`/api/client/campaigns/${campaignId}/analytics`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!campaignId,
  });

  const submitRating = async () => {
    if (!rating || !campaignId) return;
    const res = await fetch(`/api/client/campaigns/${campaignId}/rate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ rating, feedback }),
    });
    if (res.ok) setRatingSubmitted(true);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0e1a" }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div className="min-h-screen" style={{ background: "#0a0e1a" }}>
      <div className="max-w-5xl mx-auto px-6 py-8">
        <div className="mb-8">
          <Link href="/dashboard" data-testid="link-back-dashboard">
            <button className="flex items-center gap-2 text-sm mb-4 transition-colors" style={{ color: "rgba(254,254,253,0.55)" }}>
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </button>
          </Link>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>Campaign Analytics</h1>
          <p className="mt-1 text-base" style={{ color: "rgba(254,254,253,0.55)" }}>{analytics.campaign.name}</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard icon={QrCode} label="Total Scans" value={analytics.qrScans.length} color="#01b0f8" />
          <StatCard icon={Users} label="Leads Captured" value={analytics.leads.length} color="#4972e6" />
          <StatCard icon={TrendingUp} label="Conversion Rate" value={`${(analytics.conversionRate * 100).toFixed(1)}%`} color="#25a7da" />
          <StatCard icon={MapPin} label="Homes Reached" value={analytics.campaign.estimatedHomes.toLocaleString()} color="#eeabf9" />
        </div>

        <Card className="border-0 mb-6" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>QR Scan Activity by Hour</CardTitle>
            <CardDescription style={{ color: "rgba(254,254,253,0.45)" }}>When are people scanning your flyer?</CardDescription>
          </CardHeader>
          <CardContent>
            {analytics.qrScans.length === 0 ? (
              <p className="text-center py-10 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No scans yet — share your flyer to start tracking</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={analytics.hourlyDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="hour" stroke="rgba(254,254,253,0.4)" tick={{ fontSize: 11 }} />
                  <YAxis stroke="rgba(254,254,253,0.4)" tick={{ fontSize: 11 }} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="scans" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Device Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.deviceBreakdown.length === 0 ? (
                <p className="text-center py-8 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No data yet</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={analytics.deviceBreakdown} cx="50%" cy="50%" outerRadius={80} dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                      {analytics.deviceBreakdown.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip {...tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Recent Leads</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.leads.length === 0 ? (
                <p className="text-center py-8 text-sm" style={{ color: "rgba(254,254,253,0.35)" }}>No leads yet</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {analytics.leads.slice(0, 10).map((lead) => (
                    <div key={lead.id} data-testid={`row-lead-${lead.id}`} className="flex justify-between items-center p-3 rounded-lg"
                      style={{ background: "rgba(255,255,255,0.04)" }}>
                      <div>
                        <p className="text-sm font-medium" style={{ color: "#fefefd" }}>{lead.firstName}</p>
                        <p className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>{lead.phone}</p>
                      </div>
                      <p className="text-xs" style={{ color: "rgba(254,254,253,0.35)" }}>
                        {format(new Date(lead.createdAt), "MMM d")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {analytics.campaign.status === "completed" && (
          <Card className="border-0" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Rate Your Contractor</CardTitle>
              <CardDescription style={{ color: "rgba(254,254,253,0.45)" }}>How was the job done?</CardDescription>
            </CardHeader>
            <CardContent>
              {ratingSubmitted ? (
                <p className="text-center py-4 font-medium" style={{ color: "#10B981" }}>Thank you for your feedback!</p>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button key={star} onClick={() => setRating(star)} data-testid={`button-star-${star}`}
                        className="text-3xl transition-transform hover:scale-110">
                        <Star className="h-8 w-8" fill={star <= rating ? "#FCD34D" : "none"} stroke={star <= rating ? "#FCD34D" : "rgba(254,254,253,0.3)"} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Optional feedback..."
                    data-testid="input-feedback"
                    rows={3}
                    className="w-full rounded-lg p-3 text-sm resize-none outline-none"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#fefefd" }}
                  />
                  <button onClick={submitRating} disabled={!rating} data-testid="button-submit-rating"
                    className="px-6 py-2 rounded-lg font-semibold text-sm transition-all disabled:opacity-40"
                    style={{ background: "#3B82F6", color: "#fff" }}>
                    Submit Rating
                  </button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
