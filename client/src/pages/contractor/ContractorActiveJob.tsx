import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { MapContainer, TileLayer, Polyline, Marker, Popup } from "react-leaflet";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Navigation, Pause, Play, CheckCircle, MapPin, Clock, Activity } from "lucide-react";
import ContractorLayout from "./ContractorLayout";
import type { LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

interface JobDetails {
  id: string;
  campaignName: string;
  pickupLocation: string;
  deliveryAreaGeo: any;
  estimatedHomes: number;
  earningsCents: number;
  status: string;
}

interface GpsPoint {
  lat: number;
  lng: number;
  timestamp: string;
}

export default function ContractorActiveJob() {
  const [, params] = useRoute("/app/jobs/:id/active");
  const [, setLocation] = useLocation();
  const jobId = params?.id;

  const [isTracking, setIsTracking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gpsPath, setGpsPath] = useState<GpsPoint[]>([]);
  const [currentPosition, setCurrentPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [distanceTraveled, setDistanceTraveled] = useState(0);
  const [flyersDelivered, setFlyersDelivered] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);

  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPausedRef = useRef(false);

  const { data: job, isLoading } = useQuery<JobDetails>({
    queryKey: ["contractor-job", jobId],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    },
    enabled: !!jobId,
  });

  const gpsPingMutation = useMutation({
    mutationFn: async (position: { lat: number; lng: number }) => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/gps-ping`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat: position.lat, lng: position.lng, timestamp: new Date().toISOString() }),
      });
      if (!res.ok) throw new Error("GPS ping failed");
      return res.json();
    },
  });

  const completeJobMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${jobId}/complete`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gpsPath, totalDistanceMeters: distanceTraveled, flyersDelivered }),
      });
      if (!res.ok) throw new Error("Failed to complete job");
      return res.json();
    },
    onSuccess: () => {
      stopTracking();
      setLocation("/app/jobs");
    },
  });

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371000;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsTracking(true);
    setIsPaused(false);
    isPausedRef.current = false;

    intervalRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    let pingCounter = 0;
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const newPoint: GpsPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          timestamp: new Date().toISOString(),
        };
        setCurrentPosition({ lat: newPoint.lat, lng: newPoint.lng });

        if (!isPausedRef.current) {
          setGpsPath((prev) => {
            if (prev.length > 0) {
              const lastPoint = prev[prev.length - 1];
              const distance = calculateDistance(lastPoint.lat, lastPoint.lng, newPoint.lat, newPoint.lng);
              setDistanceTraveled((d) => d + distance);
            }
            return [...prev, newPoint];
          });

          pingCounter++;
          if (pingCounter % 10 === 0) {
            gpsPingMutation.mutate({ lat: newPoint.lat, lng: newPoint.lng });
          }
        }
      },
      (error) => { console.error("GPS error:", error); },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const pauseTracking = () => {
    setIsPaused(true);
    isPausedRef.current = true;
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  const resumeTracking = () => {
    setIsPaused(false);
    isPausedRef.current = false;
    intervalRef.current = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);
  };

  const stopTracking = () => {
    setIsTracking(false);
    setIsPaused(false);
    isPausedRef.current = false;
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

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

  const pathCoordinates: LatLngExpression[] = gpsPath.map((point) => [point.lat, point.lng]);
  const mapCenter: LatLngExpression = currentPosition
    ? [currentPosition.lat, currentPosition.lng]
    : [27.9506, -82.4572];

  return (
    <ContractorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>
            Active Delivery
          </h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            {job.campaignName}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5" style={{ color: "#01b0f8" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Elapsed Time</p>
                  <p className="text-xl font-bold" style={{ color: "#fefefd" }}>{formatTime(elapsedTime)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Navigation className="h-5 w-5" style={{ color: "#4972e6" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Distance</p>
                  <p className="text-xl font-bold" style={{ color: "#fefefd" }}>{(distanceTraveled / 1000).toFixed(2)} km</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5" style={{ color: "#25a7da" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Flyers</p>
                  <p className="text-xl font-bold" style={{ color: "#fefefd" }}>{flyersDelivered} / {job.estimatedHomes}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Activity className="h-5 w-5" style={{ color: "#eeabf9" }} />
                <div>
                  <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Status</p>
                  <p className="text-xl font-bold" style={{ color: isTracking && !isPaused ? "#10B981" : "#F59E0B" }}>
                    {isTracking ? (isPaused ? "Paused" : "Active") : "Not Started"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Live GPS Tracking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[400px] rounded-lg overflow-hidden">
              <MapContainer center={mapCenter} zoom={14} style={{ height: "100%", width: "100%" }}>
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />
                {pathCoordinates.length > 1 && (
                  <Polyline positions={pathCoordinates} color="#3B82F6" weight={4} />
                )}
                {currentPosition && (
                  <Marker position={[currentPosition.lat, currentPosition.lng]}>
                    <Popup>
                      <div style={{ color: "#0a0e1a" }}>
                        <p className="font-bold">Current Location</p>
                        <p className="text-sm">{currentPosition.lat.toFixed(6)}, {currentPosition.lng.toFixed(6)}</p>
                      </div>
                    </Popup>
                  </Marker>
                )}
              </MapContainer>
            </div>
          </CardContent>
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              data-testid="button-flyers-minus"
              onClick={() => setFlyersDelivered((prev) => Math.max(0, prev - 1))}
              className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 transition-colors"
              style={{ color: "#EF4444" }}
              disabled={flyersDelivered === 0}
            >
              -
            </button>
            <span className="text-2xl font-bold" style={{ color: "#fefefd" }}>{flyersDelivered}</span>
            <button
              data-testid="button-flyers-plus"
              onClick={() => setFlyersDelivered((prev) => Math.min(job.estimatedHomes, prev + 1))}
              className="px-4 py-2 rounded-lg bg-green-500/20 hover:bg-green-500/30 transition-colors"
              style={{ color: "#10B981" }}
              disabled={flyersDelivered >= job.estimatedHomes}
            >
              +
            </button>
            <span className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>flyers delivered</span>
          </div>

          <div className="flex items-center gap-4">
            {!isTracking ? (
              <div className="button-container">
                <div className="corner corner-tl"></div>
                <div className="corner corner-tr"></div>
                <div className="corner corner-bl"></div>
                <div className="corner corner-br"></div>
                <div className="button-inner-border">
                  <button
                    data-testid="button-start-delivery"
                    onClick={startTracking}
                    className="advertise-button flex items-center gap-2"
                    style={{ padding: "14px 32px" }}
                  >
                    <Play className="h-5 w-5" />
                    Start Delivery
                  </button>
                </div>
              </div>
            ) : (
              <>
                {isPaused ? (
                  <button
                    data-testid="button-resume"
                    onClick={resumeTracking}
                    className="flex items-center gap-2 px-6 py-3 rounded-lg bg-green-500/20 hover:bg-green-500/30 transition-colors"
                    style={{ color: "#10B981" }}
                  >
                    <Play className="h-5 w-5" />
                    Resume
                  </button>
                ) : (
                  <button
                    data-testid="button-pause"
                    onClick={pauseTracking}
                    className="flex items-center gap-2 px-6 py-3 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/30 transition-colors"
                    style={{ color: "#F59E0B" }}
                  >
                    <Pause className="h-5 w-5" />
                    Pause
                  </button>
                )}

                <div className="button-container">
                  <div className="corner corner-tl"></div>
                  <div className="corner corner-tr"></div>
                  <div className="corner corner-bl"></div>
                  <div className="corner corner-br"></div>
                  <div className="button-inner-border">
                    <button
                      data-testid="button-complete-delivery"
                      onClick={() => completeJobMutation.mutate()}
                      disabled={completeJobMutation.isPending || flyersDelivered < job.estimatedHomes * 0.8}
                      className="advertise-button flex items-center gap-2"
                      style={{ padding: "14px 32px" }}
                    >
                      <CheckCircle className="h-5 w-5" />
                      {completeJobMutation.isPending ? "Submitting..." : "Complete Delivery"}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {flyersDelivered < job.estimatedHomes * 0.8 && isTracking && (
          <div className="p-4 rounded-lg" style={{ background: "rgba(245, 158, 11, 0.1)", border: "1px solid rgba(245, 158, 11, 0.2)" }}>
            <p className="text-sm" style={{ color: "#F59E0B" }}>
              ⚠️ You must deliver at least 80% of flyers ({Math.ceil(job.estimatedHomes * 0.8)}) to complete this job.
            </p>
          </div>
        )}
      </div>
    </ContractorLayout>
  );
}
