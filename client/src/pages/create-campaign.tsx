import { useState, useRef, useEffect } from "react";
import { MapContainer, TileLayer, FeatureGroup } from "react-leaflet";
import { EditControl } from "react-leaflet-draw";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { ArrowLeft, ArrowRight, Upload, MapPin, DollarSign } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import type { FeatureGroup as FeatureGroupType } from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";

const TAMPA_CENTER = { lat: 27.9506, lng: -82.4572 };
const BASE_RATE_PER_HOME = 0.68;

interface CampaignFormData {
  name: string;
  businessType: string;
  flyerFile: File | null;
  deliveryAreaGeo: any;
  estimatedHomes: number;
  flyersNeeded: number;
  totalPriceCents: number;
  scheduledDate: string;
}

export default function CreateCampaignPage() {
  const [, setLocation] = useLocation();
  const { user, isLoading: authLoading } = useAuth();
  const [step, setStep] = useState(1);
  const [noAreaError, setNoAreaError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/login");
    }
  }, [authLoading, user, setLocation]);

  const [formData, setFormData] = useState<CampaignFormData>({
    name: "",
    businessType: "",
    flyerFile: null,
    deliveryAreaGeo: null,
    estimatedHomes: 0,
    flyersNeeded: 0,
    totalPriceCents: 0,
    scheduledDate: "",
  });

  const mapRef = useRef<FeatureGroupType | null>(null);

  const uploadFlyerMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("flyer", file);
      const res = await fetch("/api/client/upload-flyer", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      if (!res.ok) throw new Error("Failed to upload flyer");
      return res.json();
    },
  });

  const createCampaignMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/client/campaigns", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create campaign");
      return res.json();
    },
    onSuccess: () => {
      setLocation("/dashboard");
    },
  });

  const calculatePricing = (layer: any) => {
    const coords = layer.getLatLngs()[0];
    let area = 0;
    for (let i = 0; i < coords.length; i++) {
      const j = (i + 1) % coords.length;
      area += coords[i].lat * coords[j].lng;
      area -= coords[j].lat * coords[i].lng;
    }
    area = Math.abs(area / 2);
    const areaKm2 = area * 12000 * Math.cos((28 * Math.PI) / 180);
    const estimatedHomes = Math.max(1, Math.round(areaKm2 * 100));
    const flyersNeeded = Math.round(estimatedHomes * 1.1);
    const basePrice = estimatedHomes * BASE_RATE_PER_HOME;
    const printingCost = flyersNeeded * 0.15;
    const totalPrice = basePrice + printingCost;
    return { estimatedHomes, flyersNeeded, totalPriceCents: Math.round(totalPrice * 100) };
  };

  const handleCreated = (e: any) => {
    const { layer } = e;
    const geoJSON = layer.toGeoJSON();
    const pricing = calculatePricing(layer);
    setFormData((prev) => ({ ...prev, deliveryAreaGeo: geoJSON, ...pricing }));
    setNoAreaError(false);
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    try {
      let flyerUrl = null;
      if (formData.flyerFile) {
        const uploadResult = await uploadFlyerMutation.mutateAsync(formData.flyerFile);
        flyerUrl = uploadResult.url;
      }
      await createCampaignMutation.mutateAsync({
        name: formData.name,
        businessType: formData.businessType,
        flyerUrl,
        deliveryAreaGeo: formData.deliveryAreaGeo,
        estimatedHomes: formData.estimatedHomes,
        flyersNeeded: formData.flyersNeeded,
        totalPriceCents: formData.totalPriceCents,
        scheduledDate: formData.scheduledDate || null,
        status: "pending_assignment",
      });
    } catch (error: any) {
      console.error("Failed to create campaign:", error);
      const msg = error?.message ?? "";
      if (msg.toLowerCase().includes("authentication") || msg.toLowerCase().includes("401") || msg.toLowerCase().includes("unauthorized")) {
        setSubmitError("You must be logged in to create a campaign. Redirecting to login...");
        setTimeout(() => setLocation("/login"), 2000);
      } else {
        setSubmitError(msg || "Failed to create campaign. Please try again.");
      }
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ background: "#0a0e1a" }}>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen" style={{ background: "#0a0e1a" }}>
      <DashboardSidebar />

      <main className="flex-1 p-8">
        <div className="mb-8">
          <Link href="/dashboard">
            <button className="flex items-center gap-2 mb-4 text-blue-400 hover:text-blue-300 transition-colors" data-testid="button-back">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </button>
          </Link>
          <h1 className="text-4xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
            Create New Campaign
          </h1>
          <p className="text-lg" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Set up your flyer distribution campaign
          </p>
        </div>

        <div className="flex items-center justify-center mb-8 gap-4">
          {[1, 2, 3].map((num) => (
            <div key={num} className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                  step >= num ? "bg-blue-500 text-white" : "bg-white/10 text-white/40"
                }`}
              >
                {num}
              </div>
              {num < 3 && (
                <div
                  className="h-1 w-16 transition-all rounded-full"
                  style={{ background: step > num ? "#3B82F6" : "rgba(255,255,255,0.1)" }}
                />
              )}
            </div>
          ))}
        </div>

        {step === 1 && (
          <Card className="glass-card border-0 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Campaign Details</CardTitle>
              <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                Tell us about your marketing campaign
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="name" style={{ color: "#fefefd" }}>Campaign Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Spring Sale 2026"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-2 bg-white/5 border-white/10 text-white"
                  data-testid="input-campaign-name"
                />
              </div>

              <div>
                <Label htmlFor="businessType" style={{ color: "#fefefd" }}>Business Type *</Label>
                <Select
                  value={formData.businessType}
                  onValueChange={(value) => setFormData({ ...formData, businessType: value })}
                >
                  <SelectTrigger className="mt-2 bg-white/5 border-white/10 text-white" data-testid="select-business-type">
                    <SelectValue placeholder="Select business type" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-900 border-white/10">
                    <SelectItem value="restaurant">Restaurant</SelectItem>
                    <SelectItem value="retail">Retail</SelectItem>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="real_estate">Real Estate</SelectItem>
                    <SelectItem value="fitness">Fitness</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="flyer" style={{ color: "#fefefd" }}>Upload Flyer (PNG/JPG) *</Label>
                <div className="mt-2">
                  <label
                    htmlFor="flyer"
                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-white/20 rounded-lg cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    <Upload className="h-8 w-8 mb-2" style={{ color: "#708bfc" }} />
                    <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                      {formData.flyerFile ? formData.flyerFile.name : "Click to upload"}
                    </span>
                    <input
                      id="flyer"
                      type="file"
                      accept="image/png,image/jpeg"
                      className="hidden"
                      data-testid="input-flyer-upload"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setFormData({ ...formData, flyerFile: file });
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <Label htmlFor="scheduledDate" style={{ color: "#fefefd" }}>Scheduled Date</Label>
                <Input
                  id="scheduledDate"
                  type="date"
                  value={formData.scheduledDate}
                  onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
                  className="mt-2 bg-white/5 border-white/10 text-white"
                  data-testid="input-scheduled-date"
                />
              </div>

              <div className="flex justify-end pt-4">
                <div className="button-container">
                  <div className="corner corner-tl"></div>
                  <div className="corner corner-tr"></div>
                  <div className="corner corner-bl"></div>
                  <div className="corner corner-br"></div>
                  <div className="button-inner-border">
                    <button
                      onClick={() => setStep(2)}
                      disabled={!formData.name || !formData.businessType || !formData.flyerFile}
                      className="advertise-button flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ padding: "12px 32px", fontSize: "1rem" }}
                      data-testid="button-next-step-1"
                    >
                      Next Step
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Define Delivery Area</CardTitle>
              <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                Draw a polygon on the map to select your target neighborhood
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                className="mb-3 flex items-center gap-2 rounded-lg px-4 py-3"
                style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)" }}
              >
                <MapPin className="h-4 w-4 flex-shrink-0 text-blue-400" />
                <p className="text-sm" style={{ color: "rgba(254,254,253,0.8)" }}>
                  Click the <strong style={{ color: "#fefefd" }}>polygon icon</strong> in the top-right corner of the map, then click to place points around your delivery area. Click your starting point to close the shape.
                </p>
              </div>
              <div className="rounded-lg" style={{ height: 500, position: "relative" }}>
                <MapContainer
                  center={[TAMPA_CENTER.lat, TAMPA_CENTER.lng]}
                  zoom={12}
                  style={{ height: "100%", width: "100%", borderRadius: 8 }}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  />
                  <FeatureGroup ref={mapRef}>
                    <EditControl
                      position="topright"
                      onCreated={handleCreated}
                      draw={{
                        rectangle: false,
                        circle: false,
                        circlemarker: false,
                        marker: false,
                        polyline: false,
                        polygon: {
                          shapeOptions: {
                            color: "#3B82F6",
                            fillColor: "#3B82F6",
                            fillOpacity: 0.2,
                          },
                        },
                      }}
                    />
                  </FeatureGroup>
                </MapContainer>
              </div>

              {formData.estimatedHomes > 0 && (
                <div
                  className="mt-6 p-6 rounded-lg"
                  style={{ background: "rgba(59, 130, 246, 0.1)", border: "1px solid rgba(59, 130, 246, 0.2)" }}
                  data-testid="pricing-preview"
                >
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Estimated Homes</p>
                      <p className="text-2xl font-bold mt-1" style={{ color: "#fefefd" }} data-testid="text-estimated-homes">
                        {formData.estimatedHomes.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Flyers Needed</p>
                      <p className="text-2xl font-bold mt-1" style={{ color: "#fefefd" }} data-testid="text-flyers-needed">
                        {formData.flyersNeeded.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.6)" }}>Total Cost</p>
                      <p className="text-2xl font-bold mt-1" style={{ color: "#eeabf9" }} data-testid="text-total-cost">
                        ${(formData.totalPriceCents / 100).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {noAreaError && (
                <p className="mt-4 text-center text-sm" style={{ color: "#f87171" }}>
                  Please draw a delivery area on the map before continuing.
                </p>
              )}

              <div className="flex justify-between pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center gap-2 px-6 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  style={{ color: "#fefefd" }}
                  data-testid="button-back-step-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="button-container">
                  <div className="corner corner-tl"></div>
                  <div className="corner corner-tr"></div>
                  <div className="corner corner-bl"></div>
                  <div className="corner corner-br"></div>
                  <div className="button-inner-border">
                    <button
                      onClick={() => {
                        if (!formData.deliveryAreaGeo) {
                          setNoAreaError(true);
                        } else {
                          setNoAreaError(false);
                          setStep(3);
                        }
                      }}
                      className="advertise-button flex items-center gap-2"
                      style={{ padding: "12px 32px", fontSize: "1rem" }}
                      data-testid="button-next-step-2"
                    >
                      Review & Pay
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card className="glass-card border-0 max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Review Campaign</CardTitle>
              <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                Confirm details and create your campaign
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Campaign Name</span>
                  <span style={{ color: "#fefefd" }} className="font-medium">{formData.name}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Business Type</span>
                  <span style={{ color: "#fefefd" }} className="font-medium capitalize">{formData.businessType}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Flyer</span>
                  <span style={{ color: "#fefefd" }} className="font-medium">{formData.flyerFile?.name || "—"}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Estimated Homes</span>
                  <span style={{ color: "#fefefd" }} className="font-medium">{formData.estimatedHomes.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>Flyers to Print</span>
                  <span style={{ color: "#fefefd" }} className="font-medium">{formData.flyersNeeded.toLocaleString()}</span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                    Distribution Cost <span className="text-xs opacity-60">(${BASE_RATE_PER_HOME}/home)</span>
                  </span>
                  <span style={{ color: "#fefefd" }} className="font-medium">
                    ${(formData.estimatedHomes * BASE_RATE_PER_HOME).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-3 border-b border-white/10">
                  <span style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                    Printing Cost <span className="text-xs opacity-60">($0.15/flyer)</span>
                  </span>
                  <span style={{ color: "#fefefd" }} className="font-medium">
                    ${(formData.flyersNeeded * 0.15).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between py-4">
                  <span className="text-lg font-bold" style={{ color: "#fefefd" }}>Total Cost</span>
                  <span className="text-2xl font-extrabold" style={{ color: "#eeabf9" }}>
                    ${(formData.totalPriceCents / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              {(submitError || createCampaignMutation.isError) && (
                <div className="rounded-lg px-4 py-3 text-center text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" }}>
                  {submitError || "Failed to create campaign. Please try again."}
                </div>
              )}

              <div className="flex justify-between pt-4">
                <button
                  onClick={() => setStep(2)}
                  className="flex items-center gap-2 px-6 py-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                  style={{ color: "#fefefd" }}
                  data-testid="button-back-step-3"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>

                <div className="button-container">
                  <div className="corner corner-tl"></div>
                  <div className="corner corner-tr"></div>
                  <div className="corner corner-bl"></div>
                  <div className="corner corner-br"></div>
                  <div className="button-inner-border">
                    <button
                      onClick={handleSubmit}
                      disabled={createCampaignMutation.isPending || uploadFlyerMutation.isPending}
                      className="advertise-button flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      style={{ padding: "14px 36px", fontSize: "1rem" }}
                      data-testid="button-submit-campaign"
                    >
                      {createCampaignMutation.isPending || uploadFlyerMutation.isPending ? (
                        <>Processing...</>
                      ) : (
                        <>
                          <DollarSign className="h-5 w-5" />
                          Create Campaign
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
