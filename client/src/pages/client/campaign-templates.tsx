import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Sparkles, MessageSquare, QrCode, Store, Home, Dumbbell } from "lucide-react";

const businessTypeIcon: Record<string, React.ReactNode> = {
  restaurant: <Store className="h-6 w-6" style={{ color: "#01b0f8" }} />,
  real_estate: <Home className="h-6 w-6" style={{ color: "#4972e6" }} />,
  fitness: <Dumbbell className="h-6 w-6" style={{ color: "#25a7da" }} />,
};

export default function CampaignTemplates() {
  const [, navigate] = useLocation();

  const { data: templates, isLoading } = useQuery({
    queryKey: ["campaign-templates"],
    queryFn: async () => {
      const res = await fetch("/api/public/campaign-templates");
      if (!res.ok) throw new Error("Failed to fetch templates");
      return res.json();
    },
  });

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />

      <main className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
            Campaign Templates
          </h1>
          <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Start with a pre-built template or create from scratch
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card
              onClick={() => navigate("/dashboard/create")}
              className="bg-card/50 backdrop-blur-sm border-white/5 cursor-pointer hover:scale-105 transition-transform hover:border-white/20"
              data-testid="card-template-blank"
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Sparkles className="h-6 w-6" style={{ color: "#01b0f8" }} />
                  <CardTitle style={{ color: "#fefefd" }}>Start from Scratch</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Build a fully custom campaign with your own settings
                </CardDescription>
              </CardContent>
            </Card>

            {templates?.map((template: any) => (
              <Card
                key={template.id}
                onClick={() => navigate(`/dashboard/create?template=${template.id}`)}
                className="bg-card/50 backdrop-blur-sm border-white/5 cursor-pointer hover:scale-105 transition-transform hover:border-white/20"
                data-testid={`card-template-${template.id}`}
              >
                <CardHeader>
                  <div className="flex items-center gap-3">
                    {businessTypeIcon[template.businessType] ?? <Store className="h-6 w-6" style={{ color: "#4972e6" }} />}
                    <CardTitle style={{ color: "#fefefd" }}>{template.name}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription style={{ color: "rgba(254, 254, 253, 0.6)" }} className="mb-4">
                    {template.description}
                  </CardDescription>
                  <div className="flex gap-2 flex-wrap">
                    <span className="px-2 py-1 rounded text-xs bg-white/10 text-white/60">
                      {template.defaultEstimatedHomes?.toLocaleString()} homes
                    </span>
                    {template.defaultHasQR && (
                      <span className="px-2 py-1 rounded text-xs bg-blue-500/20 text-blue-400 flex items-center gap-1">
                        <QrCode className="h-3 w-3" />
                        QR Code
                      </span>
                    )}
                    {template.defaultHasSMS && (
                      <span className="px-2 py-1 rounded text-xs bg-purple-500/20 text-purple-400 flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        SMS
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
