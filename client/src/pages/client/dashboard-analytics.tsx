import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from "recharts";

interface CampaignSummary {
  id: string;
  name: string;
  status: string;
  estimatedHomes: number;
  totalPriceCents: number;
  qrScans: number;
  leads: number;
  createdAt: string;
}

function fmt$(cents: number) { return "$" + (cents / 100).toFixed(2); }
function fmtPct(n: number) { return n.toFixed(1) + "%"; }
function safe(n: number, d: number) { return d > 0 ? n / d : 0; }

const COLORS = ["#3B82F6","#8B5CF6","#10B981","#F59E0B","#EC4899","#06B6D4"];

const S = {
  card: {
    background: "rgba(15,23,42,0.7)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: 12, padding: "16px 20px",
  } as React.CSSProperties,
  label: { fontSize: 11, color: "#64748B", textTransform: "uppercase" as const, letterSpacing: ".6px", marginBottom: 4 },
  val:   { fontSize: 26, fontWeight: 700, color: "#fff", lineHeight: 1 },
  sub:   { fontSize: 11, color: "#64748B", marginTop: 4 },
  good:  { fontSize: 11, color: "#22C55E", marginTop: 4 },
  warn:  { fontSize: 11, color: "#F59E0B", marginTop: 4 },
};

export default function DashboardAnalytics() {
  const { data: campaigns = [], isLoading } = useQuery<CampaignSummary[]>({
    queryKey: ["client-campaigns-analytics"],
    queryFn: async () => {
      const res = await fetch("/api/client/campaigns", { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  if (isLoading) return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />
      <main className="flex-1 p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
      </main>
    </div>
  );

  // ── Aggregate ROI metrics ──────────────────────────────
  const totalSpentCents  = campaigns.reduce((s, c) => s + (c.totalPriceCents || 0), 0);
  const totalHomes       = campaigns.reduce((s, c) => s + (c.estimatedHomes || 0), 0);
  const totalScans       = campaigns.reduce((s, c) => s + (c.qrScans || 0), 0);
  const totalLeads       = campaigns.reduce((s, c) => s + (c.leads || 0), 0);
  const totalSpent       = totalSpentCents / 100;

  const costPerHome  = safe(totalSpent, totalHomes);
  const costPerScan  = safe(totalSpent, totalScans);
  const costPerLead  = safe(totalSpent, totalLeads);
  const scanRate     = safe(totalScans, totalHomes) * 100;
  const leadRate     = safe(totalLeads, totalScans) * 100;

  // EDDM benchmark = $0.247/piece (USPS rate) + no analytics
  const eddmCost     = totalHomes * 0.247;
  const savedVsEddm  = eddmCost - totalSpent;

  // ── Campaign comparison chart data ────────────────────
  const chartData = campaigns
    .filter(c => c.totalPriceCents > 0)
    .map(c => ({
      name:         c.name.length > 14 ? c.name.slice(0, 14) + "…" : c.name,
      fullName:     c.name,
      scans:        c.qrScans || 0,
      leads:        c.leads || 0,
      homes:        c.estimatedHomes || 0,
      spent:        (c.totalPriceCents || 0) / 100,
      scanRate:     safe(c.qrScans || 0, c.estimatedHomes || 1) * 100,
      cpl:          safe((c.totalPriceCents || 0) / 100, c.leads || 1),
    }))
    .sort((a, b) => b.scans - a.scans);

  const statusColor: Record<string, string> = {
    pending_assignment: "#F59E0B",
    assigned: "#3B82F6",
    in_progress: "#10B981",
    proof_submitted: "#06B6D4",
    completed: "#8B5CF6",
    rejected: "#EF4444",
  };

  const tooltipStyle = {
    background: "rgba(15,23,42,0.95)",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8, color: "#fff", fontSize: 12,
  };

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />
      <main className="flex-1 p-8" style={{ overflowY: "auto" }}>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
            Analytics & ROI
          </h1>
          <p style={{ color: "rgba(254,254,253,0.6)", fontSize: 16 }}>
            Is your flyer marketing working? Here's the answer.
          </p>
        </div>

        {campaigns.length === 0 ? (
          <div style={{ ...S.card, textAlign: "center", padding: "64px 24px" }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📊</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 8 }}>No campaign data yet</div>
            <div style={{ fontSize: 14, color: "#64748B", marginBottom: 24 }}>
              Create and run your first campaign to see ROI analytics
            </div>
            <Link href="/dashboard/create">
              <button style={{ background: "#3B82F6", border: "none", borderRadius: 10, padding: "12px 24px", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
                Create Campaign
              </button>
            </Link>
          </div>
        ) : (
          <>
            {/* ROI Summary Banner */}
            <div style={{ background: "rgba(59,130,246,0.08)", border: "1px solid rgba(59,130,246,0.2)", borderRadius: 12, padding: "14px 20px", marginBottom: 20, display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ fontSize: 22 }}>💡</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 2 }}>
                  Your flyers are getting a {fmtPct(scanRate)} scan rate
                  {scanRate >= 3 ? " — above industry average ✅" : scanRate >= 1 ? " — near industry average" : " — room to improve"}
                </div>
                <div style={{ fontSize: 12, color: "#94A3B8" }}>
                  Industry average: 2–5% · EDDM gives 0% scan data · You have {totalScans.toLocaleString()} verified scans
                </div>
              </div>
              {savedVsEddm > 0 && (
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: 11, color: "#64748B" }}>vs USPS EDDM equivalent</div>
                  <div style={{ fontSize: 18, fontWeight: 700, color: "#22C55E" }}>Save ${savedVsEddm.toFixed(0)}</div>
                </div>
              )}
            </div>

            {/* Top ROI KPIs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
              <div style={S.card}>
                <div style={S.label}>Total spent</div>
                <div style={S.val}>{fmt$(totalSpentCents)}</div>
                <div style={S.sub}>Across {campaigns.length} campaign{campaigns.length !== 1 ? "s" : ""}</div>
              </div>
              <div style={S.card}>
                <div style={S.label}>Cost per home</div>
                <div style={{ ...S.val, color: costPerHome < 0.50 ? "#22C55E" : "#F59E0B" }}>
                  ${costPerHome.toFixed(2)}
                </div>
                <div style={costPerHome < 0.247 ? S.good : S.sub}>
                  {costPerHome < 0.247 ? "✅ Below EDDM rate ($0.25)" : `EDDM baseline: $0.25`}
                </div>
              </div>
              <div style={S.card}>
                <div style={S.label}>Cost per scan</div>
                <div style={{ ...S.val, color: "#4A9EFF" }}>${costPerScan.toFixed(2)}</div>
                <div style={S.sub}>Each engaged resident</div>
              </div>
              <div style={S.card}>
                <div style={S.label}>Cost per lead</div>
                <div style={{ ...S.val, color: costPerLead < 10 ? "#22C55E" : costPerLead < 25 ? "#F59E0B" : "#EF4444" }}>
                  ${costPerLead.toFixed(2)}
                </div>
                <div style={costPerLead < 10 ? S.good : costPerLead < 25 ? S.warn : S.sub}>
                  {costPerLead < 10 ? "✅ Excellent" : costPerLead < 25 ? "Good" : "Room to improve"}
                </div>
              </div>
            </div>

            {/* Engagement KPIs */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 }}>
              <div style={S.card}>
                <div style={S.label}>Homes reached</div>
                <div style={S.val}>{totalHomes.toLocaleString()}</div>
                <div style={S.sub}>Total flyers delivered</div>
              </div>
              <div style={S.card}>
                <div style={S.label}>QR scans</div>
                <div style={{ ...S.val, color: "#4A9EFF" }}>{totalScans.toLocaleString()}</div>
                <div style={S.sub}>{fmtPct(scanRate)} scan rate</div>
              </div>
              <div style={S.card}>
                <div style={S.label}>Leads captured</div>
                <div style={{ ...S.val, color: "#A855F7" }}>{totalLeads.toLocaleString()}</div>
                <div style={S.sub}>{fmtPct(leadRate)} of scanners converted</div>
              </div>
              <div style={S.card}>
                <div style={S.label}>Lead conversion</div>
                <div style={{ ...S.val, color: leadRate >= 20 ? "#22C55E" : "#F59E0B" }}>{fmtPct(leadRate)}</div>
                <div style={leadRate >= 20 ? S.good : S.sub}>
                  {leadRate >= 20 ? "✅ Strong landing page" : "Optimize landing page CTA"}
                </div>
              </div>
            </div>

            {/* Charts row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>

              {/* Scans by campaign */}
              <div style={S.card}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 4 }}>QR Scans by Campaign</div>
                <div style={{ fontSize: 11, color: "#64748B", marginBottom: 14 }}>Which campaign drove the most engagement</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748B" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => [v, "Scans"]} />
                    <Bar dataKey="scans" radius={[4,4,0,0]}>
                      {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Cost per lead by campaign */}
              <div style={S.card}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 4 }}>Cost Per Lead by Campaign</div>
                <div style={{ fontSize: 11, color: "#64748B", marginBottom: 14 }}>Lower is better — which campaign gave best ROI</div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData.filter(d => d.leads > 0)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="name" stroke="#64748B" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748B" tick={{ fontSize: 10 }} tickFormatter={v => "$" + v.toFixed(0)} />
                    <Tooltip contentStyle={tooltipStyle} formatter={(v: any) => ["$" + Number(v).toFixed(2), "Cost/Lead"]} />
                    <Bar dataKey="cpl" radius={[4,4,0,0]}>
                      {chartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Campaign comparison table */}
            <div style={S.card}>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 4 }}>Campaign Performance Breakdown</div>
              <div style={{ fontSize: 11, color: "#64748B", marginBottom: 16 }}>Side-by-side ROI comparison across all campaigns</div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                      {["Campaign","Status","Spent","Homes","Scans","Scan Rate","Leads","Cost/Lead",""].map((h,i) => (
                        <th key={i} style={{ padding: "8px 12px", textAlign: i === 0 ? "left" : "right", color: "#64748B", fontWeight: 600, fontSize: 10, textTransform: "uppercase", letterSpacing: ".6px", whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((c, i) => {
                      const sr  = safe(c.qrScans || 0, c.estimatedHomes || 1) * 100;
                      const cpl = safe((c.totalPriceCents || 0) / 100, c.leads || 1);
                      const isGood = sr >= 3 && cpl < 15;
                      return (
                        <tr key={c.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                          <td style={{ padding: "10px 12px", color: "#fff", fontWeight: 600 }}>{c.name}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <span style={{ fontSize: 10, fontWeight: 700, borderRadius: 20, padding: "2px 8px", background: (statusColor[c.status] || "#64748B") + "20", color: statusColor[c.status] || "#64748B" }}>
                              {(c.status || "draft").replace(/_/g," ").toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "#fff" }}>{fmt$(c.totalPriceCents || 0)}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "#fff" }}>{(c.estimatedHomes || 0).toLocaleString()}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "#4A9EFF", fontWeight: 600 }}>{(c.qrScans || 0).toLocaleString()}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: sr >= 3 ? "#22C55E" : sr >= 1 ? "#F59E0B" : "#EF4444", fontWeight: 600 }}>{fmtPct(sr)}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: "#A855F7", fontWeight: 600 }}>{(c.leads || 0).toLocaleString()}</td>
                          <td style={{ padding: "10px 12px", textAlign: "right", color: cpl < 10 ? "#22C55E" : cpl < 25 ? "#F59E0B" : "#EF4444", fontWeight: 600 }}>
                            {(c.leads || 0) > 0 ? "$" + cpl.toFixed(2) : "—"}
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "right" }}>
                            <Link href={"/dashboard/campaigns/" + c.id + "/analytics"}>
                              <button style={{ background: "#1a4fd6", border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 11, fontWeight: 600, color: "#fff", cursor: "pointer", whiteSpace: "nowrap" }}>
                                Deep dive →
                              </button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
