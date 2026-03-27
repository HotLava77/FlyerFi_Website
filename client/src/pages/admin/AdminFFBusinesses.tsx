import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Plus, RefreshCw, MapPin, ToggleLeft, ToggleRight, Pencil, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Business {
  id: string;
  name: string;
  icon: string;
  address: string;
  lat: number;
  lng: number;
  rewardText: string;
  hours: string | null;
  category: string;
  coins: number;
  scansPerDay: number;
  rewardType: string;
  requireProximity: boolean;
  proxRadiusM: number;
  isActive: boolean;
  env: string;
  createdAt: string;
}

interface Nonce {
  id: string;
  nonce: string;
  businessId: string;
  businessName: string | null;
  expiresAt: string;
  isUsed: boolean;
  createdAt: string;
}

const glassCard = { background: "rgba(15,23,42,0.6)", backdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 16 };

const emptyForm = {
  name: "", icon: "🏪", address: "", lat: "", lng: "",
  rewardText: "", hours: "", category: "any", coins: "20",
  scansPerDay: "1", rewardType: "first", requireProximity: true, proxRadiusM: "80", env: "prod",
};

export default function AdminFFBusinesses() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState(emptyForm);

  const { data: businesses } = useQuery<Business[]>({
    queryKey: ["admin-ff-businesses"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/businesses", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const { data: nonces } = useQuery<Nonce[]>({
    queryKey: ["admin-ff-nonces"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/nonces", { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
  });

  const createBiz = useMutation({
    mutationFn: async (data: typeof form) => {
      const r = await fetch("/api/admin/ff/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          lat: parseFloat(data.lat),
          lng: parseFloat(data.lng),
          coins: parseInt(data.coins),
          scansPerDay: parseInt(data.scansPerDay),
          proxRadiusM: parseInt(data.proxRadiusM),
        }),
      });
      if (!r.ok) throw new Error("Failed to create");
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-ff-businesses"] });
      setShowForm(false);
      setForm(emptyForm);
      toast({ title: "Business added" });
    },
    onError: () => toast({ title: "Failed to create business", variant: "destructive" }),
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const r = await fetch(`/api/admin/ff/businesses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isActive }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-ff-businesses"] }),
  });

  const updateBiz = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof emptyForm }) => {
      const r = await fetch(`/api/admin/ff/businesses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...data,
          lat: parseFloat(data.lat),
          lng: parseFloat(data.lng),
          coins: parseInt(data.coins),
          scansPerDay: parseInt(data.scansPerDay),
          proxRadiusM: parseInt(data.proxRadiusM),
        }),
      });
      if (!r.ok) throw new Error("Failed to update");
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-ff-businesses"] });
      setEditingId(null);
      toast({ title: "Business updated" });
    },
    onError: () => toast({ title: "Failed to update business", variant: "destructive" }),
  });

  function startEdit(biz: Business) {
    setEditingId(biz.id);
    setEditForm({
      name: biz.name, icon: biz.icon, address: biz.address,
      lat: String(biz.lat), lng: String(biz.lng),
      rewardText: biz.rewardText, hours: biz.hours ?? "",
      category: biz.category, coins: String(biz.coins),
      scansPerDay: String(biz.scansPerDay), rewardType: biz.rewardType,
      requireProximity: biz.requireProximity, proxRadiusM: String(biz.proxRadiusM),
      env: biz.env,
    });
  }

  const generateNonce = useMutation({
    mutationFn: async (businessId: string) => {
      const r = await fetch("/api/qr/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ businessId }),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["admin-ff-nonces"] });
      toast({ title: "New QR nonce generated", description: `Nonce: ${data.nonce}` });
    },
    onError: () => toast({ title: "Failed to generate nonce", variant: "destructive" }),
  });

  const envColor = (env: string) => env === "qa" ? "#F59E0B" : "#10B981";

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>Locations & QR Codes</h1>
            <p className="text-lg mt-2" style={{ color: "rgba(254,254,253,0.55)" }}>
              Manage scan locations and rotate QR nonces
            </p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="bg-primary hover:bg-primary/90"
            data-testid="button-add-business"
          >
            <Plus className="w-4 h-4 mr-2" /> Add Location
          </Button>
        </div>

        {showForm && (
          <Card style={glassCard} className="border-0">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>New Scan Location</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Business Name", key: "name", placeholder: "The Parian Pool" },
                  { label: "Icon (emoji)", key: "icon", placeholder: "🏊" },
                  { label: "Address", key: "address", placeholder: "10405 Apollo Manor Cir" },
                  { label: "Reward Text", key: "rewardText", placeholder: "Free pool day pass" },
                  { label: "Latitude", key: "lat", placeholder: "27.8538" },
                  { label: "Longitude", key: "lng", placeholder: "-82.3172" },
                  { label: "Coins", key: "coins", placeholder: "20" },
                  { label: "Scans Per Day", key: "scansPerDay", placeholder: "1" },
                  { label: "Proximity Radius (m)", key: "proxRadiusM", placeholder: "80" },
                  { label: "Hours", key: "hours", placeholder: "Mon-Fri 9am-5pm" },
                ].map(({ label, key, placeholder }) => (
                  <div key={key}>
                    <Label className="text-xs" style={{ color: "rgba(254,254,253,0.55)" }}>{label}</Label>
                    <Input
                      placeholder={placeholder}
                      value={(form as Record<string, string>)[key]}
                      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                      className="mt-1 bg-white/5 border-white/10 text-white"
                      data-testid={`input-biz-${key}`}
                    />
                  </div>
                ))}
                <div>
                  <Label className="text-xs" style={{ color: "rgba(254,254,253,0.55)" }}>Environment</Label>
                  <select
                    value={form.env}
                    onChange={e => setForm(f => ({ ...f, env: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white text-sm"
                    data-testid="select-biz-env"
                  >
                    <option value="prod">Production</option>
                    <option value="qa">QA Testing</option>
                    <option value="both">Both</option>
                  </select>
                </div>
                <div>
                  <Label className="text-xs" style={{ color: "rgba(254,254,253,0.55)" }}>Reward Type</Label>
                  <select
                    value={form.rewardType}
                    onChange={e => setForm(f => ({ ...f, rewardType: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 rounded-md bg-white/5 border border-white/10 text-white text-sm"
                    data-testid="select-biz-rewardType"
                  >
                    <option value="first">First scan of day only</option>
                    <option value="every">Every scan</option>
                  </select>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <input
                    type="checkbox"
                    id="requireProx"
                    checked={form.requireProximity}
                    onChange={e => setForm(f => ({ ...f, requireProximity: e.target.checked }))}
                    data-testid="checkbox-require-proximity"
                  />
                  <Label htmlFor="requireProx" className="text-sm cursor-pointer" style={{ color: "rgba(254,254,253,0.7)" }}>
                    Require GPS proximity check
                  </Label>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => createBiz.mutate(form)}
                  disabled={createBiz.isPending}
                  className="bg-primary hover:bg-primary/90"
                  data-testid="button-submit-business"
                >
                  {createBiz.isPending ? "Saving..." : "Save Location"}
                </Button>
                <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          {!businesses || businesses.length === 0 ? (
            <Card style={glassCard} className="border-0">
              <CardContent className="py-12 text-center">
                <p style={{ color: "rgba(254,254,253,0.35)" }}>No locations yet. Add your first scan location.</p>
              </CardContent>
            </Card>
          ) : (
            businesses.map((biz) => {
              const bizNonces = (nonces || []).filter(n => n.businessId === biz.id);
              const isExpanded = expandedId === biz.id;
              return (
                <Card key={biz.id} style={glassCard} className="border-0">
                  <CardContent className="pt-5 pb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl"
                        style={{ background: "rgba(59,130,246,0.1)", border: "2px solid rgba(59,130,246,0.2)" }}>
                        {biz.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-lg" style={{ color: "#fefefd" }}>{biz.name}</span>
                          <Badge style={{ background: `${envColor(biz.env)}20`, color: envColor(biz.env), border: `1px solid ${envColor(biz.env)}30`, fontSize: 10 }}>
                            {biz.env.toUpperCase()}
                          </Badge>
                          {!biz.isActive && (
                            <Badge className="text-[10px] bg-red-500/15 text-red-400 border border-red-500/25">Inactive</Badge>
                          )}
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: "rgba(254,254,253,0.4)" }}>
                          <MapPin className="w-3 h-3 inline mr-1" />{biz.address}
                        </p>
                        <p className="text-xs mt-0.5" style={{ color: "rgba(254,254,253,0.4)" }}>
                          🎁 {biz.rewardText} · 🪙 {biz.coins} coins · {biz.proxRadiusM}m radius
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleActive.mutate({ id: biz.id, isActive: !biz.isActive })}
                          className="p-1.5 rounded-lg transition-colors hover:bg-white/5"
                          title={biz.isActive ? "Deactivate" : "Activate"}
                          data-testid={`toggle-business-${biz.id}`}
                        >
                          {biz.isActive
                            ? <ToggleRight className="w-6 h-6 text-green-400" />
                            : <ToggleLeft className="w-6 h-6 text-gray-500" />}
                        </button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => editingId === biz.id ? setEditingId(null) : startEdit(biz)}
                          data-testid={`button-edit-${biz.id}`}
                        >
                          {editingId === biz.id ? <X className="w-3 h-3 mr-1" /> : <Pencil className="w-3 h-3 mr-1" />}
                          {editingId === biz.id ? "Cancel" : "Edit"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => generateNonce.mutate(biz.id)}
                          disabled={generateNonce.isPending}
                          data-testid={`button-gen-nonce-${biz.id}`}
                        >
                          <RefreshCw className="w-3 h-3 mr-1" />
                          New QR
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs"
                          onClick={() => setExpandedId(isExpanded ? null : biz.id)}
                          data-testid={`button-expand-${biz.id}`}
                        >
                          {isExpanded ? "▲" : "▼"} Nonces
                        </Button>
                      </div>
                    </div>

                    {editingId === biz.id && (
                      <div className="mt-4 pt-4 border-t border-blue-500/20">
                        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "rgba(59,130,246,0.8)" }}>
                          Edit Location
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {[
                            { label: "Business Name", key: "name" },
                            { label: "Icon (emoji)", key: "icon" },
                            { label: "Address", key: "address" },
                            { label: "Reward Text", key: "rewardText" },
                            { label: "Category", key: "category" },
                            { label: "Latitude", key: "lat" },
                            { label: "Longitude", key: "lng" },
                            { label: "Coins", key: "coins" },
                            { label: "Scans Per Day", key: "scansPerDay" },
                            { label: "Proximity Radius (m)", key: "proxRadiusM" },
                            { label: "Hours", key: "hours" },
                          ].map(({ label, key }) => (
                            <div key={key}>
                              <Label className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>{label}</Label>
                              <Input
                                value={(editForm as Record<string, string>)[key] ?? ""}
                                onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))}
                                className="mt-1 bg-white/5 border-white/10 text-white h-8 text-sm"
                                data-testid={`input-edit-${key}-${biz.id}`}
                              />
                            </div>
                          ))}
                          <div>
                            <Label className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>Environment</Label>
                            <select
                              value={editForm.env}
                              onChange={e => setEditForm(f => ({ ...f, env: e.target.value }))}
                              className="mt-1 w-full px-3 py-1.5 rounded-md bg-white/5 border border-white/10 text-white text-sm"
                              data-testid={`select-edit-env-${biz.id}`}
                            >
                              <option value="prod">Production</option>
                              <option value="qa">QA Testing</option>
                              <option value="both">Both</option>
                            </select>
                          </div>
                          <div>
                            <Label className="text-xs" style={{ color: "rgba(254,254,253,0.45)" }}>Reward Type</Label>
                            <select
                              value={editForm.rewardType}
                              onChange={e => setEditForm(f => ({ ...f, rewardType: e.target.value }))}
                              className="mt-1 w-full px-3 py-1.5 rounded-md bg-white/5 border border-white/10 text-white text-sm"
                              data-testid={`select-edit-rewardType-${biz.id}`}
                            >
                              <option value="first">First scan of day only</option>
                              <option value="every">Every scan</option>
                            </select>
                          </div>
                        </div>
                        <div className="flex gap-3 mt-4">
                          <Button
                            size="sm"
                            onClick={() => updateBiz.mutate({ id: biz.id, data: editForm })}
                            disabled={updateBiz.isPending}
                            className="bg-primary hover:bg-primary/90"
                            data-testid={`button-save-edit-${biz.id}`}
                          >
                            {updateBiz.isPending ? "Saving…" : "Save Changes"}
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "rgba(254,254,253,0.4)" }}>
                          QR Nonces ({bizNonces.length})
                        </p>
                        {bizNonces.length === 0 ? (
                          <p className="text-xs" style={{ color: "rgba(254,254,253,0.3)" }}>No nonces yet. Generate one above.</p>
                        ) : (
                          <div className="space-y-2">
                            {bizNonces.map(n => {
                              const expired = new Date(n.expiresAt) < new Date();
                              return (
                                <div key={n.id} className="flex items-center gap-3 p-2 rounded-lg"
                                  style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
                                  <code className="text-xs font-mono flex-1" style={{ color: expired ? "rgba(254,254,253,0.25)" : "#3b82f6" }}>
                                    {n.nonce}
                                  </code>
                                  <Badge className={`text-[10px] ${expired ? "bg-red-500/15 text-red-400 border-red-500/20" : n.isUsed ? "bg-yellow-500/15 text-yellow-400 border-yellow-500/20" : "bg-green-500/15 text-green-400 border-green-500/20"}`}>
                                    {expired ? "Expired" : n.isUsed ? "Used" : "Active"}
                                  </Badge>
                                  <span className="text-[10px]" style={{ color: "rgba(254,254,253,0.3)" }}>
                                    Exp: {new Date(n.expiresAt).toLocaleDateString()}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
