import { useState, useEffect, useRef } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polygon, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.heat";
import { Card, CardContent } from "@/components/ui/card";
import { ContractorLayout } from "./ContractorLayout";
import { Pause, Play, CheckCircle, MapPin, Navigation } from "lucide-react";

// Fix Leaflet default marker icon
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

// Heatmap Layer Component
function HeatmapLayer({ points, intensity = 1.0 }: { points: GPSPoint[]; intensity?: number }) {
  const map = useMap();
  const heatLayerRef = useRef<any>(null);

  useEffect(() => {
    if (!map || points.length === 0) return;

    // Remove existing heatmap
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
    }

    // Convert GPS points to heatmap format [lat, lng, intensity]
    const heatPoints = points.map((point) => [
      point.lat,
      point.lng,
      intensity,
    ]);

    // Create heatmap layer
    heatLayerRef.current = (L as any).heatLayer(heatPoints, {
      radius: 25,
      blur: 20,
      maxZoom: 17,
      max: 1.0,
      gradient: {
        0.0: "rgba(0, 0, 255, 0)",      // Transparent blue
        0.2: "rgba(0, 0, 255, 0.5)",    // Semi-transparent blue
        0.4: "rgba(0, 255, 255, 0.6)",  // Cyan
        0.6: "rgba(0, 255, 0, 0.7)",    // Green
        0.8: "rgba(255, 255, 0, 0.8)",  // Yellow
        1.0: "rgba(255, 0, 0, 0.9)",    // Red
      },
    });

    // Add to map
    heatLayerRef.current.addTo(map);

    // Cleanup
    return () => {
      if (heatLayerRef.current && map.hasLayer(heatLayerRef.current)) {
        map.removeLayer(heatLayerRef.current);
      }
    };
  }, [map, points, intensity]);

  return null;
}

export default function ContractorActiveJob() {
  const [, params] = useRoute("/app/jobs/:id/active");
  const jobId = params?.id;
  const queryClient = useQueryClient();

  // GPS tracking state
  const [gpsPath, setGpsPath] = useState<GPSPoint[]>([]);
  const [currentPosition, setCurrentPosition] = useState<GPSPoint | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [flyersDelivered, setFlyersDelivered] = useState(0);
  const [totalDistance, setTotalDistance] = useState(0);
  const [showHeatmap, setShowHeatmap] = useState(true);
  
  const watchIdRef = useRef<number | null>(null);
  const lastPingRef = useRef<number>(0);

  // Fetch job details
  const { data: job, isLoading } = useQuery({
    queryKey: ["contractor-job", jobId],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    },
    enabled: !!jobId,
  });

  // GPS ping mutation (send to server every 10 points)
  const gpsPingMutation = useMutation({
    mutationFn: async (points: GPSPoint[]) => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/gps-ping`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gpsPoints: points }),
      });
      if (!res.ok) throw new Error("Failed to send GPS ping");
      return res.json();
    },
  });

  // Complete job mutation
  const completeJobMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/complete`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gpsPath,
          totalDistanceMeters: totalDistance,
          flyersDelivered,
        }),
      });
      if (!res.ok) throw new Error("Failed to complete job");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contractor-job", jobId] });
      window.location.href = `/app/jobs/${jobId}`;
    },
  });

  // Haversine distance formula (meters)
  const calculateDistance = (point1: GPSPoint, point2: GPSPoint): number => {
    const R = 6371e3; // Earth radius in meters
    const φ1 = (point1.lat * Math.PI) / 180;
    const φ2 = (point2.lat * Math.PI) / 180;
    const Δφ = ((point2.lat - point1.lat) * Math.PI) / 180;
    const Δλ = ((point2.lng - point1.lng) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  };

  // Start GPS tracking
  const startTracking = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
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

          // Calculate distance
          if (prev.length > 0) {
            const lastPoint = prev[prev.length - 1];
            const distance = calculateDistance(lastPoint, newPoint);
            setTotalDistance((prevDist) => prevDist + distance);
          }

          // Send GPS ping every 10 points
          if (updated.length - lastPingRef.current >= 10) {
            const newPoints = updated.slice(lastPingRef.current);
            gpsPingMutation.mutate(newPoints);
            lastPingRef.current = updated.length;
          }

          return updated;
        });
      },
      (error) => {
        console.error("GPS error:", error);
        alert("Failed to get GPS location. Please enable location services.");
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      }
    );
  };

  // Stop GPS tracking
  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsTracking(false);
  };

  // Toggle pause
  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  // Handle complete job
  const handleCompleteJob = () => {
    const minimumFlyers = Math.ceil(job.estimatedHomes * 0.8);
    if (flyersDelivered < minimumFlyers) {
      alert(`You must deliver at least ${minimumFlyers} flyers (80% of estimated ${job.estimatedHomes} homes)`);
      return;
    }

    if (window.confirm("Are you sure you want to complete this job?")) {
      stopTracking();
      completeJobMutation.mutate();
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
    };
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
          <p style={{ color: "rgba(254, 254, 253, 0.7)" }}>Job not found</p>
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Distance */}
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <Navigation className="h-5 w-5" style={{ color: "#01b0f8" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                    Distance
                  </p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
                    {(totalDistance / 1000).toFixed(2)} km
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Flyers */}
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5" style={{ color: "#4972e6" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                    Flyers
                  </p>
                  <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
                    {flyersDelivered} / {job.estimatedHomes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Progress */}
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Progress
                </p>
                <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>
                  {((flyersDelivered / job.estimatedHomes) * 100).toFixed(0)}%
                </p>
                <div className="mt-2 h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
                    style={{ width: `${Math.min((flyersDelivered / job.estimatedHomes) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status */}
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Status
                </p>
                <p className="text-lg font-bold" style={{ color: isTracking ? "#10B981" : "#F59E0B" }}>
                  {isTracking ? (isPaused ? "Paused" : "Tracking") : "Not Started"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Map */}
        <Card className="glass-card border-0">
          <CardContent className="pt-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <h3 className="text-lg font-bold" style={{ color: "#fefefd" }}>
                  GPS Tracking Map
                </h3>
                <button
                  onClick={() => setShowHeatmap(!showHeatmap)}
                  className="px-3 py-1 rounded-lg text-sm transition-all"
                  style={{
                    background: showHeatmap ? "rgba(59, 130, 246, 0.2)" : "rgba(255, 255, 255, 0.1)",
                    color: showHeatmap ? "#3B82F6" : "rgba(254, 254, 253, 0.7)",
                  }}
                >
                  {showHeatmap ? "🔥 Heatmap ON" : "🔥 Heatmap OFF"}
                </button>
              </div>
              
              <div className="flex gap-2">
                {!isTracking ? (
                  <div className="button-container">
                    <div className="corner corner-tl"></div>
                    <div className="corner corner-tr"></div>
                    <div className="corner corner-bl"></div>
                    <div className="corner corner-br"></div>
                    <div className="button-inner-border">
                      <button onClick={startTracking} className="advertise-button flex items-center gap-2" style={{ padding: "8px 16px" }}>
                        <Play className="h-4 w-4" />
                        Start Tracking
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={togglePause}
                    className="px-4 py-2 rounded-lg flex items-center gap-2 transition-all"
                    style={{
                      background: isPaused ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)",
                      color: isPaused ? "#10B981" : "#F59E0B",
                    }}
                  >
                    {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    {isPaused ? "Resume" : "Pause"}
                  </button>
                )}
              </div>
            </div>

            <div className="h-[500px] rounded-lg overflow-hidden border" style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}>
              <MapContainer
                center={currentPosition ? [currentPosition.lat, currentPosition.lng] : [27.9506, -82.4572]}
                zoom={15}
                style={{ height: "100%", width: "100%" }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />

                {/* Delivery area polygon */}
                {job.deliveryArea && (
                  <Polygon
                    positions={job.deliveryArea.map((p: any) => [p.lat, p.lng])}
                    pathOptions={{
                      color: "#8B5CF6",
                      fillColor: "#8B5CF6",
                      fillOpacity: 0.2,
                      weight: 2,
                    }}
                  />
                )}

                {/* GPS path polyline (breadcrumbs) */}
                {gpsPath.length > 1 && (
                  <Polyline
                    positions={gpsPath.map((p) => [p.lat, p.lng])}
                    pathOptions={{
                      color: "#3B82F6",
                      weight: 4,
                      opacity: 0.7,
                    }}
                  />
                )}

                {/* Heatmap overlay */}
                {showHeatmap && gpsPath.length > 0 && (
                  <HeatmapLayer points={gpsPath} intensity={0.8} />
                )}

                {/* Current position marker */}
                {currentPosition && (
                  <Marker position={[currentPosition.lat, currentPosition.lng]} />
                )}
              </MapContainer>
            </div>
          </CardContent>
        </Card>

        {/* Flyer Counter */}
        <Card className="glass-card border-0">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold mb-2" style={{ color: "#fefefd" }}>
                  Flyer Counter
                </h3>
                <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Minimum required: {minimumFlyers} flyers (80%)
                </p>
              </div>
              
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setFlyersDelivered(Math.max(0, flyersDelivered - 1))}
                  className="px-6 py-3 rounded-lg font-bold text-xl transition-all"
                  style={{ background: "rgba(239, 68, 68, 0.2)", color: "#EF4444" }}
                >
                  −
                </button>
                
                <div className="text-center">
                  <p className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>
                    {flyersDelivered}
                  </p>
                </div>
                
                <button
                  onClick={() => setFlyersDelivered(flyersDelivered + 1)}
                  className="px-6 py-3 rounded-lg font-bold text-xl transition-all"
                  style={{ background: "rgba(16, 185, 129, 0.2)", color: "#10B981" }}
                >
                  +
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Complete Job Button */}
        {isTracking && (
          <div className="button-container">
            <div className="corner corner-tl"></div>
            <div className="corner corner-tr"></div>
            <div className="corner corner-bl"></div>
            <div className="corner corner-br"></div>
            <div className="button-inner-border">
              <button
                onClick={handleCompleteJob}
                disabled={!canComplete || completeJobMutation.isPending}
                className="advertise-button w-full flex items-center justify-center gap-2"
                style={{
                  padding: "16px",
                  opacity: canComplete ? 1 : 0.5,
                  cursor: canComplete ? "pointer" : "not-allowed",
                }}
              >
                <CheckCircle className="h-5 w-5" />
                {completeJobMutation.isPending ? "Completing..." : "Complete Job"}
              </button>
            </div>
          </div>
        )}

        {!canComplete && isTracking && (
          <p className="text-center text-sm" style={{ color: "#F59E0B" }}>
            Deliver at least {minimumFlyers - flyersDelivered} more flyers to complete this job
          </p>
        )}
      </div>
    </ContractorLayout>
  );
}
