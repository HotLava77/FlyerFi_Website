import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export default function ClientCampaigns() {
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ["client-campaigns"],
    queryFn: async () => {
      const res = await fetch("/api/client/campaigns", { credentials: "include" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const statusColor: Record<string, string> = {
    pending_assignment: "#F59E0B",
    assigned: "#3B82F6",
    in_progress: "#10B981",
    proof_submitted: "#06B6D4",
    completed: "#8B5CF6",
    rejected: "#EF4444",
  };

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />
      <main className="flex-1 p-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>My Campaigns</h1>
            <p style={{ color: "rgba(254,254,253,0.6)", fontSize: 16 }}>Track your flyer distribution campaigns</p>
          </div>
          <Link href="/dashboard/create">
            <button style={{ background: "#3B82F6", border: "none", borderRadius: 10, padding: "12px 24px", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
              + Create Campaign
            </button>
          </Link>
        </div>

        {isLoading ? (
          <div style={{ display: "flex", justifyContent: "center", paddingTop: 80 }}>
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
          </div>
        ) : campaigns.length === 0 ? (
          <div style={{ textAlign: "center", padding: "64px 24px", background: "rgba(15,23,42,0.6)", border: "1px dashed rgba(255,255,255,0.07)", borderRadius: 16 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📬</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 8 }}>No campaigns yet</div>
            <div style={{ fontSize: 14, color: "#64748B", marginBottom: 24 }}>Create your first flyer distribution campaign to get started</div>
            <Link href="/dashboard/create">
              <button style={{ background: "#3B82F6", border: "none", borderRadius: 10, padding: "12px 28px", color: "#fff", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
                Create Campaign
              </button>
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 16 }}>
            {campaigns.map((c: any) => (
              <div key={c.id} style={{ background: "rgba(15,23,42,0.7)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{c.name}</div>
                  <span style={{ fontSize: 10, fontWeight: 700, borderRadius: 20, padding: "3px 10px", background: (statusColor[c.status] || "#64748B") + "20", color: statusColor[c.status] || "#64748B", border: "1px solid " + (statusColor[c.status] || "#64748B") + "40", whiteSpace: "nowrap", flexShrink: 0 }}>
                    {(c.status || "draft").replace(/_/g, " ").toUpperCase()}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#64748B" }}>Homes targeted</span>
                  <span style={{ color: "#fff", fontWeight: 600 }}>{(c.estimatedHomes || 0).toLocaleString()}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#64748B" }}>QR scans</span>
                  <span style={{ color: "#fff", fontWeight: 600 }}>{c.qrScans ?? 0}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#64748B" }}>Campaign cost</span>
                  <span style={{ color: "#fff", fontWeight: 600 }}>${((c.totalPriceCents || 0) / 100).toFixed(2)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <span style={{ color: "#64748B" }}>Created</span>
                  <span style={{ color: "#fff" }}>{c.createdAt ? new Date(c.createdAt).toLocaleDateString() : "—"}</span>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <Link href={"/dashboard/campaigns/" + c.id + "/analytics"} style={{ flex: 1 }}>
                    <button style={{ width: "100%", background: "#1a4fd6", border: "none", borderRadius: 8, padding: 9, fontSize: 12, fontWeight: 600, color: "#fff", cursor: "pointer" }}>
                      View analytics
                    </button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
