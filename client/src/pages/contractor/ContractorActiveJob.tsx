import { useEffect, useState, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polyline, Polygon, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GlowButton } from "@/components/shared/GlowButton";
import { Play, Pause, CheckCircle, Navigation, Flame } from "lucide-react";
import ContractorLayout from "./ContractorLayout";

// Fix Leaflet default marker icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

interface GPSPoint {
  lat: number;
  lng: number;
  timestamp: number;
}

interface Job {
  id: string;
  campaignName: string;
  estimatedHomes: number;
  deliveryArea: any;
  earningsCents: number;
}

// Heatmap Layer Component
function HeatmapLayer({ points, showHeatmap }: { points: GPSPoint[]; showHeatmap: boolean }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);

  useEffect(() => {
    if (!showHeatmap || points.length === 0) {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
      return;
    }

    const heatPoints = points.map((point) => [point.lat, point.lng, 1.0]);

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    heatLayerRef.current = (L as any).heatLayer(heatPoints, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      max: 1.0,
      gradient: {
        0.0: "blue",
        0.2: "cyan",
        0.4: "lime",
        0.6: "yellow",
        0.8: "orange",
        1.0: "red",
      },
    }).addTo(map);

    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map, points, showHeatmap]);

  return null;
}

export default function ContractorActiveJob() {
  const [, params] = useRoute("/app/jobs/:id/active");
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const jobId = params?.id;

  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gpsPath, setGpsPath] = useState<GPSPoint[]>([]);
  const [currentPosition, setCurrentPosition] = useState<GPSPoint | null>(null);
  const [totalDistance, setTotalDistance] = useState(0);
  const [flyersDelivered, setFlyersDelivered] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const lastPingRef = useRef<number>(0);

  const { data: job, isLoading } = useQuery<Job>({
    queryKey: ["contractor-job", jobId],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    },
    enabled: !!jobId,
  });

  const gpsPingMutation = useMutation({
    mutationFn: async (gpsPoint: GPSPoint) => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/gps-ping`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: gpsPoint.lat, lng: gpsPoint.lng, timestamp: gpsPoint.timestamp }),
      });
      if (!res.ok) throw new Error("Failed to send GPS ping");
      return res.json();
    },
  });

  const completeJobMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/complete`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gpsPath, totalDistanceMeters: totalDistance, flyersDelivered }),
      });
      if (!res.ok) throw new Error("Failed to complete job");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contractor-jobs"] });
      navigate(`/app/jobs/${jobId}`);
    },
  });

  const calculateDistance = (point1: GPSPoint, point2: GPSPoint): number => {
    const R = 6371e3;
    const φ1 = (point1.lat * Math.PI) / 180;
    const φ2 = (point2.lat * Math.PI) / 180;
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;
    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert("Geolocation not supported by your browser");
      return;
    }
    setIsTracking(true);
    setIsPaused(false);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (isPaused) return;
        const newPoint: GPSPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: Date.now(),
        };
        setCurrentPosition(newPoint);
        setGpsPath((prev) => {
          const updated = [...prev, newPoint];
          if (prev.length > 0) {
            const distance = calculateDistance(prev[prev.length - 1], newPoint);
            setTotalDistance((d) => d + distance);
          }
          if (updated.length % 10 === 0 && Date.now() - lastPingRef.current > 30000) {
            gpsPingMutation.mutate(newPoint);
            lastPingRef.current = Date.now();
          }
          return updated;
        });
      },
      (error) => {
        console.error("GPS error:", error);
        alert("Failed to get location. Please enable location services.");
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  };

  const togglePause = () => setIsPaused(!isPaused);

  useEffect(() => {
    return () => { stopTracking(); };
  }, []);

  if (isLoading) {
    return (
      <ContractorLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      </ContractorLayout>
    );
  }

  if (!job) {
    return (
      <ContractorLayout>
        <div className="text-center py-12">
          <p style={{ color: "#fefefd" }}>Job not found</p>
        </div>
      </ContractorLayout>
    );
  }

  const minimumFlyers = Math.ceil(job.estimatedHomes * 0.8);
  const canComplete = flyersDelivered >= minimumFlyers;

  return (
    <ContractorLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>
            Active Delivery
          </h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            {job.campaignName}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Navigation className="h-5 w-5" style={{ color: "#01b0f8" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Distance</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-distance">
                    {(totalDistance / 1000).toFixed(2)} km
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5" style={{ color: "#10B981" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Flyers Delivered</p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-flyers">
                    {flyersDelivered} / {job.estimatedHomes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Progress</p>
              <div className="mt-2">
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all"
                    style={{ width: `${Math.min((flyersDelivered / job.estimatedHomes) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs mt-1" style={{ color: "rgba(254, 254, 253, 0.5)" }} data-testid="stat-progress">
                  {((flyersDelivered / job.estimatedHomes) * 100).toFixed(0)}% complete
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>GPS Points</p>
              <p className="text-2xl font-bold" style={{ color: "#fefefd" }} data-testid="stat-gps-points">
                {gpsPath.length}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Map */}
        <Card className="glass-card border-0">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle style={{ color: "#fefefd" }}>Live GPS Tracking</CardTitle>
              <button
                onClick={() => setShowHeatmap(!showHeatmap)}
                data-testid="button-toggle-heatmap"
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  showHeatmap
                    ? "bg-orange-500 text-white"
                    : "bg-white/5 text-white/70 hover:bg-white/10"
                }`}
              >
                <Flame className="h-4 w-4" />
                {showHeatmap ? "Hide Heatmap" : "Show Heatmap"}
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-96 rounded-lg overflow-hidden">
              <MapContainer
                center={currentPosition ? [currentPosition.lat, currentPosition.lng] : [27.9506, -82.4572]}
                zoom={15}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />

                {/* Delivery Area Polygon */}
                {job.deliveryArea && job.deliveryArea.coordinates && (
                  <Polygon
                    positions={job.deliveryArea.coordinates[0].map((coord: number[]) => [coord[1], coord[0]])}
                    pathOptions={{ color: "#8B5CF6", fillColor: "#8B5CF6", fillOpacity: 0.2 }}
                  />
                )}

                {/* GPS Path Polyline */}
                {gpsPath.length > 1 && (
                  <Polyline
                    positions={gpsPath.map((p) => [p.lat, p.lng])}
                    pathOptions={{ color: "#3B82F6", weight: 4, opacity: 0.8 }}
                  />
                )}

                {/* Heatmap Layer */}
                <HeatmapLayer points={gpsPath} showHeatmap={showHeatmap} />
              </MapContainer>
            </div>

            {/* Heatmap Legend */}
            {showHeatmap && gpsPath.length > 0 && (
              <div className="mt-4 p-4 rounded-lg" style={{ background: "rgba(255, 255, 255, 0.05)" }}>
                <p className="text-sm font-medium mb-2" style={{ color: "#fefefd" }}>Heatmap Legend</p>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ background: "blue" }}></div>
                    <span className="text-xs" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Low Activity</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ background: "lime" }}></div>
                    <span className="text-xs" style={{ color: "rgba(254, 254, 253, 0.7)" }}>Medium Activity</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded" style={{ background: "red" }}></div>
                    <span className="text-xs" style={{ color: "rgba(254, 254, 253, 0.7)" }}>High Activity</span>
                  </div>
                </div>
                <p className="text-xs mt-2" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                  Heatmap shows delivery density based on GPS tracking path
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Controls */}
        <Card className="glass-card border-0">
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* Flyer Counter */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium" style={{ color: "#fefefd" }}>Flyers Delivered</p>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                    Minimum required: {minimumFlyers} (80%)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setFlyersDelivered(Math.max(0, flyersDelivered - 1))}
                    data-testid="button-decrement-flyers"
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center"
                    style={{ color: "#fefefd" }}
                  >
                    −
                  </button>
                  <span className="text-2xl font-bold w-16 text-center" style={{ color: "#fefefd" }} data-testid="text-flyer-count">
                    {flyersDelivered}
                  </span>
                  <button
                    onClick={() => setFlyersDelivered(flyersDelivered + 1)}
                    data-testid="button-increment-flyers"
                    className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 transition-colors flex items-center justify-center"
                    style={{ color: "#fefefd" }}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                {!isTracking ? (
                  <GlowButton
                    onClick={startTracking}
                    data-testid="button-start-tracking"
                    fullWidth
                    padding="13px 24px"
                    fontSize="15px"
                  >
                    <Play className="h-5 w-5" />
                    Start Tracking
                  </GlowButton>
                ) : (
                  <>
                    <GlowButton
                      onClick={togglePause}
                      data-testid="button-pause-tracking"
                      fullWidth
                      padding="13px 24px"
                      fontSize="15px"
                    >
                      <Pause className="h-5 w-5" />
                      {isPaused ? "Resume" : "Pause"}
                    </GlowButton>
                    <GlowButton
                      onClick={() => {
                        if (canComplete) {
                          stopTracking();
                          completeJobMutation.mutate();
                        }
                      }}
                      disabled={!canComplete || completeJobMutation.isPending}
                      data-testid="button-complete-job"
                      fullWidth
                      padding="13px 24px"
                      fontSize="15px"
                    >
                      <CheckCircle className="h-5 w-5" />
                      {completeJobMutation.isPending ? "Completing..." : "Complete Job"}
                    </GlowButton>
                  </>
                )}
              </div>

              {!canComplete && isTracking && (
                <p className="text-sm text-center" style={{ color: "#F59E0B" }}>
                  Deliver at least {minimumFlyers - flyersDelivered} more flyers to complete
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </ContractorLayout>
  );
}
