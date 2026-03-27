import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AdminLayout from "@/pages/admin/AdminLayout";
import { Zap, Dice5, Flame, Gift, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface EventConfig {
  id: string;
  type: string;
  name: string;
  description: string | null;
  isActive: boolean;
  config: Record<string, number | string>;
  createdBy: string | null;
  createdAt: string;
}

const glassCard = {
  background: "rgba(15,23,42,0.6)",
  backdropFilter: "blur(12px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 16,
};

const EVENT_META: Record<string, { icon: React.ReactNode; color: string; fields: { key: string; label: string; desc: string }[] }> = {
  bonus_multiplier: {
    icon: <Zap className="w-5 h-5" />,
    color: "#f59e0b",
    fields: [
      { key: "multiplier", label: "Multiplier", desc: "e.g. 2 = 2x coins on every scan" },
    ],
  },
  lucky_scan: {
    icon: <Dice5 className="w-5 h-5" />,
    color: "#8b5cf6",
    fields: [
      { key: "probability", label: "Win Probability (0–1)", desc: "e.g. 0.15 = 15% chance per scan" },
      { key: "jackpot_coins", label: "Jackpot Coins", desc: "Coins awarded on lucky win" },
    ],
  },
  streak_bonus: {
    icon: <Flame className="w-5 h-5" />,
    color: "#ef4444",
    fields: [
      { key: "days_required", label: "Days Required", desc: "Consecutive scan days needed" },
      { key: "bonus_coins", label: "Bonus Coins", desc: "Extra coins on qualifying scan" },
    ],
  },
  mystery_business: {
    icon: <Gift className="w-5 h-5" />,
    color: "#10b981",
    fields: [
      { key: "coins", label: "Drop Coins", desc: "Coin value of the mystery location" },
      { key: "duration_minutes", label: "Duration (minutes)", desc: "How long the mystery drop appears" },
      { key: "lat", label: "Latitude", desc: "Drop location latitude" },
      { key: "lng", label: "Longitude", desc: "Drop location longitude" },
    ],
  },
};

export default function AdminFFEvents() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editConfigs, setEditConfigs] = useState<Record<string, Record<string, string>>>({});

  const { data: events, isLoading } = useQuery<EventConfig[]>({
    queryKey: ["admin-ff-events"],
    queryFn: async () => {
      const r = await fetch("/api/admin/ff/events", { credentials: "include" });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const updateEvent = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<EventConfig> }) => {
      const r = await fetch(`/api/admin/ff/events/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-ff-events"] });
      toast({ title: "Event updated" });
    },
    onError: () => toast({ title: "Failed to update event", variant: "destructive" }),
  });

  function toggleActive(evt: EventConfig) {
    updateEvent.mutate({ id: evt.id, patch: { isActive: !evt.isActive } });
  }

  function saveConfig(evt: EventConfig) {
    const raw = editConfigs[evt.id] ?? {};
    const parsed: Record<string, number | string> = { ...(evt.config as Record<string, number | string>) };
    Object.entries(raw).forEach(([k, v]) => {
      const num = parseFloat(v);
      parsed[k] = isNaN(num) ? v : num;
    });
    updateEvent.mutate({ id: evt.id, patch: { config: parsed } });
    setExpandedId(null);
  }

  function setField(evtId: string, key: string, val: string) {
    setEditConfigs(prev => ({ ...prev, [evtId]: { ...(prev[evtId] ?? {}), [key]: val } }));
  }

  function getFieldVal(evt: EventConfig, key: string): string {
    return editConfigs[evt.id]?.[key] ?? String((evt.config as Record<string, number | string>)[key] ?? "");
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-4xl font-extrabold" style={{ color: "#fefefd" }}>Surprise Events</h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254,254,253,0.55)" }}>
            Configure and activate gamification events for the resident hunt map
          </p>
        </div>

        <div className="p-4 rounded-xl" style={{ background: "rgba(251,191,36,0.06)", border: "1px solid rgba(251,191,36,0.18)" }}>
          <p className="text-sm" style={{ color: "rgba(251,191,36,0.9)" }}>
            <strong>⚡ How it works:</strong> Toggle any event ON to activate it immediately for all residents scanning flyers. Events stack — multiple active events all apply on the same scan. You can change the parameters at any time.
          </p>
        </div>

        {isLoading ? (
          <p style={{ color: "rgba(254,254,253,0.4)" }}>Loading events...</p>
        ) : (
          <div className="space-y-4">
            {(events ?? []).map(evt => {
              const meta = EVENT_META[evt.type];
              const isExpanded = expandedId === evt.id;
              return (
                <Card key={evt.id} style={{ ...glassCard, borderColor: evt.isActive ? `${meta?.color}40` : "rgba(255,255,255,0.08)" }} className="border-0">
                  <CardContent className="pt-5 pb-4">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ background: evt.isActive ? `${meta?.color}20` : "rgba(255,255,255,0.05)", color: meta?.color ?? "#fff", border: `1.5px solid ${evt.isActive ? meta?.color + "50" : "rgba(255,255,255,0.1)"}` }}>
                        {meta?.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-bold text-lg" style={{ color: "#fefefd" }}>{evt.name}</span>
                          <Badge style={{
                            background: evt.isActive ? `${meta?.color}20` : "rgba(255,255,255,0.05)",
                            color: evt.isActive ? meta?.color : "rgba(255,255,255,0.4)",
                            border: `1px solid ${evt.isActive ? meta?.color + "40" : "rgba(255,255,255,0.1)"}`,
                            fontSize: 10,
                          }}>
                            {evt.isActive ? "LIVE" : "OFF"}
                          </Badge>
                        </div>
                        <p className="text-sm mt-1" style={{ color: "rgba(254,254,253,0.5)" }}>{evt.description}</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {Object.entries(evt.config as Record<string, number | string>).map(([k, v]) => (
                            <span key={k} className="text-xs px-2 py-0.5 rounded-md" style={{ background: "rgba(255,255,255,0.05)", color: "rgba(254,254,253,0.55)" }}>
                              {k}: <strong style={{ color: meta?.color ?? "#fff" }}>{String(v)}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => { setExpandedId(isExpanded ? null : evt.id); setEditConfigs(prev => ({ ...prev, [evt.id]: {} })); }}
                          data-testid={`button-config-${evt.id}`}
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          Config
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => toggleActive(evt)}
                          disabled={updateEvent.isPending}
                          style={{
                            background: evt.isActive ? "rgba(239,68,68,0.15)" : `${meta?.color}20`,
                            color: evt.isActive ? "#f87171" : meta?.color ?? "#fff",
                            border: `1px solid ${evt.isActive ? "rgba(239,68,68,0.3)" : (meta?.color ?? "#fff") + "40"}`,
                          }}
                          data-testid={`toggle-event-${evt.id}`}
                        >
                          {evt.isActive ? "Turn Off" : "Activate"}
                        </Button>
                      </div>
                    </div>

                    {isExpanded && meta && (
                      <div className="mt-4 pt-4 border-t border-white/5">
                        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "rgba(254,254,253,0.35)" }}>
                          Event Parameters
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {meta.fields.map(f => (
                            <div key={f.key}>
                              <Label className="text-xs" style={{ color: "rgba(254,254,253,0.5)" }}>{f.label}</Label>
                              <p className="text-[10px] mt-0.5 mb-1" style={{ color: "rgba(254,254,253,0.3)" }}>{f.desc}</p>
                              <Input
                                value={getFieldVal(evt, f.key)}
                                onChange={e => setField(evt.id, f.key, e.target.value)}
                                className="bg-white/5 border-white/10 text-white h-8 text-sm"
                                data-testid={`input-event-${f.key}-${evt.id}`}
                              />
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-3 mt-4">
                          <Button
                            size="sm"
                            onClick={() => saveConfig(evt)}
                            disabled={updateEvent.isPending}
                            className="bg-primary hover:bg-primary/90"
                            data-testid={`button-save-event-${evt.id}`}
                          >
                            Save Parameters
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setExpandedId(null)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
