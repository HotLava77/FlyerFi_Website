import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HeroButton } from "@/components/hero-button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { MapContainer, TileLayer, Marker, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix for default marker icons in Leaflet with React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface ProofSubmission {
  id: string;
  campaignId: string;
  campaignName: string;
  submittedAt: string;
  contractorName: string;
  photos: string[];
  gpsPath: [number, number][];
}

export default function AdminProofReview() {
  const [selectedProof, setSelectedProof] = useState<ProofSubmission | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: proofs, isLoading } = useQuery<ProofSubmission[]>({
    queryKey: ["admin-proof-review"],
    queryFn: async () => {
      const res = await fetch("/api/admin/campaigns?filter=proof_submitted");
      if (!res.ok) throw new Error("Failed to fetch proof submissions");
      const data = await res.json();
      // Transform campaign data to match ProofSubmission interface if needed
      return data.map((c: any) => ({
        id: c.id,
        campaignId: c.id,
        campaignName: c.name,
        submittedAt: c.updatedAt || c.createdAt,
        contractorName: c.contractorName || "Contractor",
        photos: c.proofPhotos || [],
        gpsPath: c.gpsPath || [],
      }));
    },
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "approve" | "reject" }) => {
      const res = await fetch(`/api/admin/proof/${id}/${status}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Failed to ${status} proof`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-proof-review"] });
      toast({ 
        title: variables.status === "approve" ? "Approved" : "Rejected", 
        description: `Proof submission has been ${variables.status}d` 
      });
      setSelectedProof(null);
    },
  });

  if (selectedProof) {
    const center: [number, number] = selectedProof.gpsPath.length > 0 ? selectedProof.gpsPath[0] : [0, 0];
    return (
      <AdminLayout>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => setSelectedProof(null)} data-testid="button-back">
              Back to List
            </Button>
            <h1 className="text-2xl font-bold text-white">Review: {selectedProof.campaignName}</h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-6">
              <Card className="bg-card/50 border-white/5 overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-lg">GPS Tracking Path</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="h-[400px] w-full relative z-10">
                    {selectedProof.gpsPath.length > 0 ? (
                      <MapContainer 
                        center={center} 
                        zoom={15} 
                        style={{ height: "100%", width: "100%" }}
                      >
                        <TileLayer
                          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                        />
                        <Polyline positions={selectedProof.gpsPath as [number, number][]} color="#3B82F6" weight={4} opacity={0.8} />
                        <Marker position={selectedProof.gpsPath[0] as [number, number]} />
                        <Marker position={selectedProof.gpsPath[selectedProof.gpsPath.length - 1] as [number, number]} />
                      </MapContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-muted-foreground bg-black/20">
                        No GPS data available
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <div className="flex gap-4">
                <Button 
                  className="flex-1" 
                  variant="destructive"
                  onClick={() => reviewMutation.mutate({ id: selectedProof.campaignId, status: "reject" })}
                  disabled={reviewMutation.isPending}
                  data-testid="button-reject-proof"
                >
                  Reject Proof
                </Button>
                <HeroButton
                  onClick={() => reviewMutation.mutate({ id: selectedProof.campaignId, status: "approve" })}
                  disabled={reviewMutation.isPending}
                  data-testid="button-approve-proof"
                  padding="11px 24px"
                  fontSize="14px"
                  containerClassName="flex-1"
                  className="w-full"
                >
                  Approve Proof
                </HeroButton>
              </div>
            </div>

            <div className="space-y-6">
              <Card className="bg-card/50 border-white/5">
                <CardHeader>
                  <CardTitle className="text-lg">Delivery Photos</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedProof.photos.length > 0 ? (
                      selectedProof.photos.map((photo, idx) => (
                        <div key={idx} className="aspect-square rounded-lg border border-white/10 overflow-hidden bg-black/20">
                          <img 
                            src={photo} 
                            alt={`Proof ${idx + 1}`} 
                            className="w-full h-full object-cover"
                            data-testid={`img-proof-${idx}`}
                          />
                        </div>
                      ))
                    ) : (
                      <div className="col-span-2 py-10 text-center text-muted-foreground">
                        No photos submitted
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Proof Review</h1>
          <p className="text-muted-foreground">Verify delivery completions and release payments.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="bg-card/50 border-white/5">
                <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
                <CardContent><Skeleton className="h-4 w-1/2" /></CardContent>
                <CardFooter><Skeleton className="h-9 w-full" /></CardFooter>
              </Card>
            ))
          ) : proofs?.length === 0 ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">
              No proofs awaiting review.
            </div>
          ) : (
            proofs?.map((proof) => (
              <Card key={proof.id} className="bg-card/50 border-white/5 hover:border-primary/30 transition-colors" data-testid={`card-proof-${proof.id}`}>
                <CardHeader>
                  <CardTitle className="text-white truncate">{proof.campaignName}</CardTitle>
                  <p className="text-xs text-muted-foreground">Contractor: {proof.contractorName}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Submitted:</span>
                    <span className="text-white">{new Date(proof.submittedAt).toLocaleDateString()}</span>
                  </div>
                </CardContent>
                <CardFooter>
                  <HeroButton
                    fullWidth
                    onClick={() => setSelectedProof(proof)}
                    data-testid={`button-review-${proof.id}`}
                    padding="10px 24px"
                    fontSize="14px"
                  >
                    View Details
                  </HeroButton>
                </CardFooter>
              </Card>
            ))
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
