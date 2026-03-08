import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Clock, Pause, Square, Camera, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// Fix leaflet icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

export default function ContractorActiveJob() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [path, setPath] = useState<[number, number][]>([]);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isEndDialogOpen, setIsEndDialogOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const { data: job } = useQuery({
    queryKey: [`/api/contractor/jobs/${id}`],
    queryFn: async () => {
      const res = await fetch(`/api/contractor/jobs/${id}`);
      if (!res.ok) throw new Error("Failed to fetch job");
      return res.json();
    }
  });

  const gpsPingMutation = useMutation({
    mutationFn: async (coords: { lat: number, lng: number }) => {
      const res = await fetch(`/api/contractor/jobs/${id}/gps-ping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coords)
      });
      if (!res.ok) throw new Error("GPS ping failed");
      return res.json();
    }
  });

  const completeMutation = useMutation({
    mutationFn: async (data: { notes: string, photo?: string }) => {
      const res = await fetch(`/api/contractor/jobs/${id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to complete job");
      return res.json();
    },
    onSuccess: () => {
      setLocation("/app/jobs");
    }
  });

  useEffect(() => {
    // Timer
    timerRef.current = setInterval(() => {
      if (!isPaused) setElapsedTime(prev => prev + 1);
    }, 1000);

    // GPS Tracking
    const trackLocation = () => {
      if (navigator.geolocation && !isPaused) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const newPos: [number, number] = [pos.coords.latitude, pos.coords.longitude];
            setPosition(newPos);
            setPath(prev => [...prev, newPos]);
            gpsPingMutation.mutate({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          },
          (err) => console.error("Geolocation error:", err),
          { enableHighAccuracy: true }
        );
      }
    };

    trackLocation();
    intervalRef.current = setInterval(trackLocation, 15000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [id, isPaused]);

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen w-full relative bg-background overflow-hidden flex flex-col">
      {/* Top Status Bar */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex justify-between items-center bg-black/40 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xl">
        <div className="flex items-center gap-3">
          <Badge className="bg-red-500 animate-pulse-glow border-none uppercase text-[10px] font-bold">
            LIVE
          </Badge>
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase font-medium tracking-wider leading-none">Campaign</span>
            <span className="text-white font-bold leading-none mt-1 truncate max-w-[120px]">{job?.campaignName}</span>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-muted-foreground uppercase font-medium tracking-wider leading-none">Duration</span>
          <span className="text-white font-mono font-bold text-lg leading-none mt-1">{formatTime(elapsedTime)}</span>
        </div>
      </div>

      {/* Full Screen Map */}
      <div className="flex-1 w-full relative">
        <MapContainer 
          center={position || [40.7128, -74.0060]} 
          zoom={16} 
          className="h-full w-full"
          zoomControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {position && <Marker position={position} />}
          {path.length > 1 && <Polyline positions={path} color="#3B82F6" weight={5} opacity={0.7} />}
          {position && <MapUpdater center={position} />}
        </MapContainer>
      </div>

      {/* Bottom Sheet UI */}
      <div className="absolute bottom-0 left-0 right-0 z-[1000] p-4 bg-gradient-to-t from-[#0a0e1a] to-transparent">
        <Card className="glass-card border-none shadow-2xl rounded-3xl">
          <CardContent className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">Current Job</h3>
                <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                  <MapPin className="w-4 h-4" />
                  <span>{job?.deliveryArea}</span>
                </div>
              </div>
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                <Clock className="w-6 h-6 text-primary" />
              </div>
            </div>

            <div className="flex gap-4">
              <Button 
                variant="outline" 
                className="flex-1 h-14 border-white/10 bg-white/5 font-bold rounded-2xl"
                onClick={() => setIsPaused(!isPaused)}
                data-testid="button-pause-job"
              >
                {isPaused ? <Send className="w-5 h-5 mr-2" /> : <Pause className="w-5 h-5 mr-2" />}
                {isPaused ? "Resume" : "Pause"}
              </Button>
              <Button 
                variant="destructive"
                className="flex-1 h-14 bg-red-500 hover:bg-red-600 font-bold rounded-2xl shadow-[0_0_20px_rgba(239,68,68,0.3)]"
                onClick={() => setIsEndDialogOpen(true)}
                data-testid="button-end-job"
              >
                <Square className="w-5 h-5 mr-2 fill-current" />
                End Job
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* End Job Modal */}
      <Dialog open={isEndDialogOpen} onOpenChange={setIsEndDialogOpen}>
        <DialogContent className="glass-card border-white/10 text-white max-w-[90vw] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Complete Campaign</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <label className="text-sm font-medium text-muted-foreground">Proof of Delivery</label>
              <div className="w-full aspect-video bg-white/5 rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-white/10 transition-colors">
                <Camera className="w-8 h-8 text-primary" />
                <span className="text-xs text-muted-foreground">Capture photo of delivery area</span>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium text-muted-foreground">Notes (Optional)</label>
              <Textarea 
                placeholder="Any issues or details about the delivery area..."
                className="bg-white/5 border-white/10 rounded-xl resize-none min-h-[100px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="flex gap-3">
            <Button variant="ghost" onClick={() => setIsEndDialogOpen(false)} className="text-muted-foreground">Cancel</Button>
            <Button 
              className="flex-1 btn-primary-glow font-bold"
              onClick={() => completeMutation.mutate({ notes })}
              disabled={completeMutation.isPending}
              data-testid="button-submit-complete"
            >
              Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
