import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, DollarSign, Home, Calendar, Package, ArrowLeft } from "lucide-react";
import { MapContainer, TileLayer, Polygon } from "react-leaflet";
import "leaflet/dist/leaflet.css";

export default function ContractorJobDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: job, isLoading } = useQuery({
    queryKey: [`/api/contractor/jobs/${id}`],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${id}`);
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    }
  });

  const acceptMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${id}/accept`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to accept job");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/contractor/jobs/${id}`] });
    }
  });

  const startMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${id}/start`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to start job");
      return res.json();
    },
    onSuccess: () => {
      setLocation(`/app/jobs/${id}/active`);
    }
  });

  if (isLoading) return <ContractorLayout><div>Loading...</div></ContractorLayout>;
  if (!job) return <ContractorLayout><div>Job not found</div></ContractorLayout>;

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(cents / 100);
  };

  return (
    <ContractorLayout>
      <div className="space-y-6 pb-6">
        <div className="flex items-center gap-2 px-2">
          <Button variant="ghost" size="icon" className="text-white" onClick={() => setLocation("/app/jobs")}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-bold text-white">Job Details</h2>
        </div>

        {/* Map Preview */}
        <div className="h-48 rounded-2xl overflow-hidden glass-card border-none relative">
          <MapContainer 
            center={job.mapCenter || [40.7128, -74.0060]} 
            zoom={13} 
            className="h-full w-full"
            scrollWheelZoom={false}
            dragging={false}
            zoomControl={false}
          >
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {job.polygon && <Polygon positions={job.polygon} color="#3B82F6" />}
          </MapContainer>
          <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#0a0e1a]/80 to-transparent" />
        </div>

        {/* Info Card */}
        <Card className="glass-card border-none">
          <CardHeader className="pb-2">
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <CardTitle className="text-2xl font-bold text-white">{job.campaignName}</CardTitle>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">{job.deliveryArea}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-primary">{formatCurrency(job.earnings)}</div>
                <Badge variant="outline" className="text-[10px] uppercase px-1.5 py-0 h-4 border-primary/30 text-primary">
                  {job.status}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Estimated Time</p>
                <p className="text-sm font-bold text-white">~{job.estimatedHours} Hours</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Homes Count</p>
                <p className="text-sm font-bold text-white">{job.homesCount} Homes</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider">Pickup Instructions</h4>
              <div className="flex items-start gap-3 p-4 bg-white/5 rounded-xl border border-white/5">
                <Package className="w-5 h-5 text-primary mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-white">{job.pickupLocation}</p>
                  <p className="text-xs text-muted-foreground">{job.pickupInstructions}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4 pt-4">
              {job.status === "available" && (
                <div className="flex gap-4">
                  <Button 
                    className="flex-1 btn-primary-glow h-14 text-lg font-bold"
                    onClick={() => acceptMutation.mutate()}
                    disabled={acceptMutation.isPending}
                    data-testid="button-accept-job"
                  >
                    Accept Campaign
                  </Button>
                </div>
              )}

              {job.status === "accepted" && (
                <Button 
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white h-14 text-lg font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                  onClick={() => startMutation.mutate()}
                  disabled={startMutation.isPending}
                  data-testid="button-start-job"
                >
                  Start Campaign
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </ContractorLayout>
  );
}
