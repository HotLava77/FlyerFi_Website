import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { MapContainer, TileLayer, Polygon, useMapEvents } from "react-leaflet";
import { useState } from "react";
import { Upload, Map as MapIcon, Check, CreditCard, MoveRight } from "lucide-react";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icon issue in React
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
});


function MapComponent() {
  return (
    <MapContainer 
      center={[37.7749, -122.4194]} 
      zoom={13} 
      className="w-full h-full rounded-lg"
      style={{ background: '#0f172a' }} // Dark bg before load
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
      />
      {/* Mock delivery zone */}
      <Polygon 
        positions={[
          [37.7749, -122.4194],
          [37.7849, -122.4094],
          [37.7649, -122.4094]
        ]}
        pathOptions={{ color: '#06b6d4', fillColor: '#06b6d4', fillOpacity: 0.2 }}
      />
    </MapContainer>
  );
}

export default function CreateCampaignPage() {
  const [step, setStep] = useState(1);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <DashboardSidebar />
      
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold text-white mb-2">Create New Campaign</h1>
            
            {/* Steps Indicator */}
            <div className="flex items-center gap-4 mt-6">
              {[
                { num: 1, label: "Details & Upload" },
                { num: 2, label: "Target Map" },
                { num: 3, label: "Review & Pay" }
              ].map((s, i) => (
                <div key={s.num} className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm border ${
                    step >= s.num 
                      ? "bg-primary text-white border-primary shadow-[0_0_10px_rgba(37,99,235,0.4)]" 
                      : "bg-background text-muted-foreground border-white/20"
                  }`}>
                    {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                  </div>
                  <span className={step >= s.num ? "text-white font-medium" : "text-muted-foreground"}>
                    {s.label}
                  </span>
                  {i < 2 && <div className="w-12 h-px bg-white/10 mx-2" />}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form Area */}
            <div className="lg:col-span-2 space-y-6">
              {step === 1 && (
                <Card className="bg-card/50 backdrop-blur-sm border-white/5 animate-in slide-in-from-left-4 fade-in duration-300">
                  <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="campaign-name">Campaign Name</Label>
                      <Input id="campaign-name" placeholder="e.g. Summer Promotion 2026" className="bg-background/50 border-white/10" />
                    </div>

                    <div className="space-y-2">
                      <Label>Flyer Design</Label>
                      <div className="border-2 border-dashed border-white/10 rounded-lg p-12 flex flex-col items-center justify-center text-center hover:bg-white/5 transition-colors cursor-pointer group">
                        <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                          <Upload className="w-6 h-6 text-muted-foreground group-hover:text-primary" />
                        </div>
                        <p className="font-medium text-white">Click to upload or drag and drop</p>
                        <p className="text-sm text-muted-foreground mt-1">PDF, PNG, JPG up to 10MB</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {step === 2 && (
                <Card className="bg-card/50 backdrop-blur-sm border-white/5 h-[500px] overflow-hidden animate-in slide-in-from-left-4 fade-in duration-300 relative">
                  <div className="absolute inset-0 z-0">
                    <MapComponent />
                  </div>
                  <div className="absolute top-4 left-4 z-[400] bg-background/90 backdrop-blur border border-white/10 p-4 rounded-lg shadow-lg">
                    <p className="text-sm font-medium mb-2">Drawing Tools</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="bg-white/5 border-white/10"><MapIcon className="w-4 h-4 mr-2"/> Draw Zone</Button>
                      <Button size="sm" variant="ghost">Clear</Button>
                    </div>
                  </div>
                </Card>
              )}

              {step === 3 && (
                <Card className="bg-card/50 backdrop-blur-sm border-white/5 animate-in slide-in-from-left-4 fade-in duration-300">
                  <CardContent className="p-6 space-y-6">
                    <div className="rounded-lg bg-green-500/10 border border-green-500/20 p-4 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Check className="w-5 h-5 text-green-500" />
                      </div>
                      <div>
                        <p className="font-bold text-green-500">Ready to Launch</p>
                        <p className="text-sm text-green-200/60">Review your campaign details below.</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-muted-foreground">Estimated Homes</span>
                        <span className="font-mono font-bold">2,500</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-muted-foreground">Printing Cost</span>
                        <span className="font-mono">$450.00</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-muted-foreground">Distribution Cost</span>
                        <span className="font-mono">$1,250.00</span>
                      </div>
                      <div className="flex justify-between py-2 text-xl font-bold">
                        <span>Total</span>
                        <span className="text-primary">$1,700.00</span>
                      </div>
                    </div>

                    <Button className="w-full h-12 text-lg bg-gradient-to-r from-primary to-secondary">
                      <CreditCard className="w-5 h-5 mr-2" /> Pay & Launch Campaign
                    </Button>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-between pt-4">
                <Button 
                  variant="ghost" 
                  onClick={() => setStep(Math.max(1, step - 1))}
                  disabled={step === 1}
                >
                  Back
                </Button>
                
                {step < 3 && (
                  <Button onClick={() => setStep(Math.min(3, step + 1))} className="bg-primary hover:bg-primary/90">
                    Next Step <MoveRight className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </div>

            {/* Summary Sidebar */}
            <div className="space-y-6">
              <Card className="bg-card/50 backdrop-blur-sm border-white/5 sticky top-8">
                <CardContent className="p-6 space-y-6">
                  <h3 className="font-display font-bold text-lg">Campaign Summary</h3>
                  <Separator className="bg-white/10" />
                  
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Target Area</p>
                      <p className="font-medium">San Francisco, Mission District</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Est. Reach</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-white font-display">2,500</p>
                        <span className="text-sm text-muted-foreground">homes</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Est. Cost</p>
                      <p className="text-2xl font-bold text-primary font-display">$1,700</p>
                    </div>
                  </div>

                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-3">
                    <p className="text-xs text-blue-200">
                      <span className="font-bold text-blue-400">Pro Tip:</span> Expanding your zone by 2 blocks adds ~150 homes.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
