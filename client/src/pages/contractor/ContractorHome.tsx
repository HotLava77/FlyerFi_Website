import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { MapPin } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/lib/auth";
import { usePushNotifications } from "@/hooks/usePushNotifications";

const DISMISS_KEY = "ff_push_banner_dismissed_contractor";

export default function ContractorHome() {
  const { user } = useAuth();
  const { subscribe, isSubscribed, isSupported } = usePushNotifications();

  const [bannerDismissed, setBannerDismissed] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem(DISMISS_KEY) === "1";
  });
  const [subscribing, setSubscribing] = useState(false);

  const showBanner = isSupported && !isSubscribed && !bannerDismissed;

  const handleEnable = async () => {
    setSubscribing(true);
    await subscribe("contractor");
    setSubscribing(false);
    setBannerDismissed(true);
  };

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setBannerDismissed(true);
  };

  const { data: wallet } = useQuery({
    queryKey: ["/api/contractor/wallet"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet");
      if (!res.ok) throw new Error("Failed to fetch wallet");
      return res.json();
    }
  });

  const { data: jobs } = useQuery({
    queryKey: ["/api/contractor/jobs"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/jobs");
      if (!res.ok) throw new Error("Failed to fetch jobs");
      return res.json();
    }
  });

  const recentJobs = jobs?.slice(0, 3) || [];

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
  };

  return (
    <ContractorLayout>
      <div className="space-y-6 pb-6">

        {/* Push notification banner */}
        {showBanner && (
          <div
            data-testid="banner-push-contractor"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "14px 16px",
              borderRadius: 16,
              background: "rgba(59,130,246,0.12)",
              border: "0.5px solid rgba(59,130,246,0.35)",
              backdropFilter: "blur(10px)",
            }}
          >
            <span style={{ fontSize: 20, flexShrink: 0 }}>🔔</span>
            <p style={{ flex: 1, fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.85)", lineHeight: 1.4 }}>
              Enable notifications to get job alerts
            </p>
            <button
              onClick={handleEnable}
              disabled={subscribing}
              data-testid="button-push-enable-contractor"
              style={{
                padding: "7px 14px",
                borderRadius: 10,
                background: "linear-gradient(135deg,#3b82f6,#1d4ed8)",
                border: "none",
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                cursor: subscribing ? "not-allowed" : "pointer",
                opacity: subscribing ? 0.6 : 1,
                flexShrink: 0,
                whiteSpace: "nowrap",
              }}
            >
              {subscribing ? "…" : "Enable"}
            </button>
            <button
              onClick={handleDismiss}
              data-testid="button-push-dismiss-contractor"
              style={{
                background: "none",
                border: "none",
                color: "rgba(255,255,255,0.35)",
                fontSize: 18,
                cursor: "pointer",
                padding: 0,
                lineHeight: 1,
                flexShrink: 0,
              }}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {/* Availability Toggle */}
        <Card className="glass-card border-none">
          <CardContent className="flex items-center justify-between p-6">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white">Accepting Jobs</h3>
              <p className="text-sm text-muted-foreground">
                You are currently {user?.contractor?.isAvailable ? "online" : "offline"}
              </p>
            </div>
            <Switch checked={user?.contractor?.isAvailable} data-testid="toggle-availability" />
          </CardContent>
        </Card>

        {/* Earnings Summary */}
        <div className="grid grid-cols-1 gap-4">
          <Card className="glass-card border-none overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent pointer-events-none" />
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Current Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-white" data-testid="text-balance">
                {formatCurrency(wallet?.balance || 0)}
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card className="glass-card border-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  This Month
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold text-white" data-testid="text-earnings-month">
                  {formatCurrency(wallet?.monthEarnings || 0)}
                </div>
              </CardContent>
            </Card>
            <Card className="glass-card border-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Total Earned
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-bold text-white" data-testid="text-earnings-total">
                  {formatCurrency(wallet?.totalEarned || 0)}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Recent Jobs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-lg font-bold text-white">Recent Jobs</h3>
            <Link href="/app/jobs">
              <a className="text-sm text-primary font-medium hover:underline">View All</a>
            </Link>
          </div>

          <div className="space-y-3">
            {recentJobs.length > 0 ? (
              recentJobs.map((job: any) => (
                <Link key={job.id} href={`/app/jobs/${job.id}`}>
                  <Card
                    className="glass-card border-none active:scale-[0.98] transition-transform cursor-pointer"
                    data-testid={`card-job-${job.id}`}
                  >
                    <CardContent className="p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                        <MapPin className="w-6 h-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-white truncate">{job.campaignName}</h4>
                        <p className="text-xs text-muted-foreground truncate">{job.deliveryArea}</p>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-primary">{formatCurrency(job.earnings)}</div>
                        <Badge
                          variant="outline"
                          className="text-[10px] uppercase px-1.5 py-0 h-4 border-primary/30 text-primary"
                        >
                          {job.status}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))
            ) : (
              <div className="text-center py-12 px-4 glass-card rounded-xl">
                <p className="text-muted-foreground">No recent jobs found.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ContractorLayout>
  );
}
