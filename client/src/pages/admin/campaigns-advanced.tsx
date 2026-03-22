import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SearchFilterBar } from "@/components/search-filter-bar";

export default function AdminCampaignsAdvanced() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});

  const { data: campaigns, isLoading } = useQuery({
    queryKey: ["admin-campaigns"],
    queryFn: async () => {
      const res = await fetch("/api/admin/campaigns", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch campaigns");
      return res.json();
    },
  });

  const filteredCampaigns = useMemo(() => {
    if (!campaigns) return [];
    return campaigns.filter((campaign: any) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matches = campaign.name.toLowerCase().includes(q) || campaign.businessName?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (filters.status && filters.status !== "all") {
        if (campaign.status !== filters.status) return false;
      }
      if (filters.hasQR && filters.hasQR !== "all") {
        if (campaign.hasQR !== (filters.hasQR === "true")) return false;
      }
      if (filters.hasSMS && filters.hasSMS !== "all") {
        if (campaign.hasSms !== (filters.hasSMS === "true")) return false;
      }
      return true;
    });
  }, [campaigns, searchQuery, filters]);

  const statusColor = (status: string) => {
    if (status === "completed") return { bg: "rgba(16, 185, 129, 0.2)", text: "#10B981" };
    if (status === "in_progress") return { bg: "rgba(59, 130, 246, 0.2)", text: "#3B82F6" };
    if (status === "assigned") return { bg: "rgba(113, 63, 246, 0.2)", text: "#a78bfa" };
    if (status === "cancelled") return { bg: "rgba(239, 68, 68, 0.2)", text: "#f87171" };
    return { bg: "rgba(255, 255, 255, 0.1)", text: "rgba(254, 254, 253, 0.7)" };
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>
            All Campaigns
          </h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Search and filter across all campaigns
          </p>
        </div>

        <SearchFilterBar
          placeholder="Search by campaign name or business..."
          onSearch={setSearchQuery}
          onFilter={(f) => setFilters(f as Record<string, string>)}
          filterOptions={[
            {
              key: "status",
              label: "Status",
              options: [
                { value: "draft", label: "Draft" },
                { value: "pending_assignment", label: "Pending Assignment" },
                { value: "assigned", label: "Assigned" },
                { value: "in_progress", label: "In Progress" },
                { value: "proof_submitted", label: "Proof Submitted" },
                { value: "completed", label: "Completed" },
                { value: "cancelled", label: "Cancelled" },
              ],
            },
            {
              key: "hasQR",
              label: "QR Code",
              options: [
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ],
            },
            {
              key: "hasSMS",
              label: "SMS Campaign",
              options: [
                { value: "true", label: "Yes" },
                { value: "false", label: "No" },
              ],
            },
          ]}
        />

        <Card className="bg-card/50 backdrop-blur-sm border-white/5">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }} data-testid="text-campaign-count">
              {isLoading ? "Loading..." : `${filteredCampaigns.length} Campaign${filteredCampaigns.length !== 1 ? "s" : ""}`}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : filteredCampaigns.length === 0 ? (
              <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                No campaigns match your search
              </p>
            ) : (
              <div className="space-y-3">
                {filteredCampaigns.map((campaign: any) => {
                  const sc = statusColor(campaign.status);
                  return (
                    <div
                      key={campaign.id}
                      data-testid={`card-campaign-${campaign.id}`}
                      className="p-4 rounded-lg hover:bg-white/5 transition-all"
                      style={{ background: "rgba(255, 255, 255, 0.02)" }}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-bold truncate" style={{ color: "#fefefd" }} data-testid={`text-campaign-name-${campaign.id}`}>
                            {campaign.name}
                          </p>
                          <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                            {campaign.businessName} • {campaign.estimatedHomes?.toLocaleString()} homes
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {campaign.hasQR && (
                            <span className="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-400">QR</span>
                          )}
                          {campaign.hasSms && (
                            <span className="px-2 py-1 rounded text-xs bg-purple-500/20 text-purple-400">SMS</span>
                          )}
                          <span
                            className="px-3 py-1 rounded text-xs capitalize"
                            style={{ background: sc.bg, color: sc.text }}
                            data-testid={`status-campaign-${campaign.id}`}
                          >
                            {campaign.status.replace(/_/g, " ")}
                          </span>
                        </div>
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
