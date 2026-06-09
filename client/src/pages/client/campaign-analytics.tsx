import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { MapPin, QrCode, Users, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { useEffect, useRef } from "react";

// QR Scan Heatmap Component
function QRScanHeatmap({ scans }: { scans: any[] }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);

  useEffect(() => {
    if (!map || scans.length === 0) return;

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    const heatPoints = scans
      .filter((scan) => scan.latitude && scan.longitude)
      .map((scan) => [scan.latitude, scan.longitude, 1.0]);

    if (heatPoints.length === 0) return;

    heatLayerRef.current = (L as any).heatLayer(heatPoints, {
      radius: 30,
      blur: 25,
      maxZoom: 15,
      max: 1.0,
      gradient: {
        0.0: "rgba(0, 0, 255, 0)",
        0.2: "rgba(0, 128, 255, 0.5)",
        0.4: "rgba(0, 255, 255, 0.6)",
        0.6: "rgba(0, 255, 128, 0.7)",
        0.8: "rgba(255, 255, 0, 0.8)",
        1.0: "rgba(255, 0, 0, 0.9)",
      },
    });

    heatLayerRef.current.addTo(map);

    if (heatPoints.length > 0) {
      const bounds = L.latLngBounds(heatPoints.map((p) => [p[0] as number, p[1] as number]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }

    return () => {
      if (heatLayerRef.current && map.hasLayer(heatLayerRef.current)) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map, scans]);

  return null;
}

interface CampaignAnalytics {
  campaign: any;
  qrScans: any[];
  leads: any[];
  hourlyDistribution: any[];
  deviceBreakdown: any[];
  conversionRate: number;
}

export default function CampaignAnalytics() {
  const [, params] = useRoute("/dashboard/campaigns/:id/analytics");
  const campaignId = params?.id;

  const { data: analytics, isLoading } = useQuery<CampaignAnalytics>({
    queryKey: ["campaign-analytics", campaignId],
    queryFn: async () => {
      const res = await fetch(`/api/client/campaigns/${campaignId}/analytics`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch analytics");
      return res.json();
    },
    enabled: !!campaignId,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
        <DashboardSidebar />
        <main className="flex-1 p-8">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          </div>
        </main>
      </div>
    );
  }

  if (!analytics) return null;

  const COLORS = ["#3B82F6", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];

  const scansWithLocation = analytics.qrScans.filter((s) => s.latitude && s.longitude);
  const centerLat =
    scansWithLocation.length > 0
      ? scansWithLocation.reduce((sum, s) => sum + s.latitude, 0) / scansWithLocation.length
      : 27.9506;
  const centerLng =
    scansWithLocation.length > 0
      ? scansWithLocation.reduce((sum, s) => sum + s.longitude, 0) / scansWithLocation.length
      : -82.4572;

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />

      <main className="flex-1 p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
            Campaign Analytics
          </h1>
          <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            {analytics.campaign.name}
          </p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <QrCode className="h-5 w-5" style={{ color: "#01b0f8" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Total Scans</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="metric-total-scans">
                    {analytics.qrScans.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5" style={{ color: "#4972e6" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Leads Captured</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="metric-leads">
                    {analytics.leads.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-5 w-5" style={{ color: "#25a7da" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Conversion Rate</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="metric-conversion">
                    {(analytics.conversionRate * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5" style={{ color: "#eeabf9" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Homes Reached</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="metric-homes">
                    {analytics.campaign.estimatedHomes.toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* QR Scan Heatmap */}
        <Card className="glass-card border-0 mb-8">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>🔥 QR Scan Heatmap</CardTitle>
            <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              Geographic distribution of QR code scans (red = hotspots)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scansWithLocation.length === 0 ? (
              <div
                className="text-center py-12"
                style={{ color: "rgba(254, 254, 253, 0.5)" }}
                data-testid="text-no-heatmap-data"
              >
                No QR scans with location data yet
              </div>
            ) : (
              <div
                className="h-[500px] rounded-lg overflow-hidden border"
                style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
                data-testid="map-qr-heatmap"
              >
                <MapContainer
                  center={[centerLat, centerLng]}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  <QRScanHeatmap scans={scansWithLocation} />
                </MapContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hourly Distribution */}
        <Card className="glass-card border-0 mb-8">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Scan Activity by Hour</CardTitle>
            <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              When are people scanning your QR codes?
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.hourlyDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="hour" stroke="rgba(254, 254, 253, 0.5)" />
                <YAxis stroke="rgba(254, 254, 253, 0.5)" />
                <Tooltip
                  contentStyle={{
                    background: "rgba(15,23,42,0.9)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "8px",
                    color: "#fefefd",
                  }}
                />
                <Bar dataKey="scans" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Device Breakdown & Recent Leads */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Device Types</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.deviceBreakdown.length === 0 ? (
                <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                  No device data yet
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={analytics.deviceBreakdown}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {analytics.deviceBreakdown.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Recent Leads</CardTitle>
            </CardHeader>
            <CardContent>
              {analytics.leads.length === 0 ? (
                <p className="text-center py-8" style={{ color: "rgba(254, 254, 254, 0.5)" }}>
                  No leads yet
                </p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {analytics.leads.slice(0, 10).map((lead: any) => (
                    <div
                      key={lead.id}
                      className="p-3 rounded-lg"
                      style={{ background: "rgba(255, 255, 255, 0.05)" }}
                      data-testid={`card-lead-${lead.id}`}
                    >
                      <p className="font-medium" style={{ color: "#fefefd" }}>
                        {lead.name || lead.email || lead.phone || "Anonymous"}
                      </p>
                      <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                        {format(new Date(lead.createdAt), "MMM dd, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Campaign Report Panel */}
        <div style={{ marginTop: 24 }}>
          <Card className="glass-card border-0">
            <CardHeader style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <CardTitle style={{ color: '#fefefd' }}>Campaign Report</CardTitle>
                <CardDescription style={{ color: 'rgba(254,254,253,0.5)' }}>
                  Verified delivery summary — GPS proof, QR scans, leads
                </CardDescription>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => {
                    window.open(`/api/campaigns/${campaignId}/report/pdf`, '_blank');
                  }}
                  style={{
                    background: 'linear-gradient(135deg,#3b82f6,#1d4ed8)',
                    border: 'none', color: '#fff',
                    padding: '9px 18px', borderRadius: 9,
                    fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: 7,
                  }}
                >
                  ⬇ Download PDF Report
                </button>
                <button
                  onClick={async () => {
                    await fetch(`/api/campaigns/${campaignId}/notify`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ type: 'both' }),
                    });
                    alert('Notification sent to client');
                  }}
                  style={{
                    background: 'rgba(255,255,255,0.07)',
                    border: '1px solid rgba(255,255,255,0.15)',
                    color: '#fff', padding: '9px 18px',
                    borderRadius: 9, fontSize: 13,
                    fontWeight: 700, cursor: 'pointer',
                  }}
                >
                  📨 Resend Notification
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14 }}>
                {[
                  { label: 'Flyers Delivered', value: analytics.qrScans.length > 0 ? '✓ Active' : '—', icon: '📦' },
                  { label: 'QR Scans', value: analytics.qrScans.length, icon: '📲' },
                  { label: 'SMS Leads', value: analytics.leads.filter((l: any) => l.channel === 'sms').length, icon: '💬' },
                  { label: 'Response Rate', value: analytics.qrScans.length > 0 ? ((analytics.qrScans.length / (analytics as any).campaign?.estimatedHomes || 1) * 100).toFixed(1) + '%' : '0%', icon: '📈' },
                ].map((m) => (
                  <div key={m.label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: '14px 16px', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <div style={{ fontSize: 22, marginBottom: 6 }}>{m.icon}</div>
                    <div style={{ fontSize: 22, fontWeight: 900, color: '#fff' }}>{m.value}</div>
                    <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 4 }}>{m.label}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

      </main>
    </div>
  );
}
