import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

/* ─── Scoped CSS ───────────────────────────────────────────────── */
const CSS = `
  .cp-root { min-height:100vh; background:#07080e; font-family:'Inter',system-ui,sans-serif; color:rgba(255,255,255,0.92); overflow-x:hidden; }
  ::-webkit-scrollbar{width:4px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:99px}

  .cp-glass {
    background:rgba(14,17,28,0.75); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px);
    border:0.5px solid rgba(255,255,255,0.08); border-radius:20px;
    transition:border-color 0.3s ease,box-shadow 0.3s ease;
  }
  .cp-glass:hover { border-color:rgba(255,255,255,0.12); box-shadow:0 8px 32px rgba(0,0,0,0.2); }

  .cp-progress-bar { background:rgba(255,255,255,0.06); border-radius:99px; overflow:hidden; }
  .cp-progress-fill { border-radius:99px; background:linear-gradient(90deg,#3b82f6,#8b5cf6); transition:width 1s cubic-bezier(0.34,1.56,0.64,1); }

  .cp-input {
    width:100%; background:rgba(255,255,255,0.04); border:0.5px solid rgba(255,255,255,0.1);
    border-radius:14px; color:#fff; height:48px; padding:0 16px;
    font-size:0.875rem; font-weight:500; outline:none; transition:all 0.2s ease;
    font-family:inherit;
  }
  .cp-input:focus { border-color:rgba(59,130,246,0.5); box-shadow:0 0 0 3px rgba(59,130,246,0.12); background:rgba(255,255,255,0.06); }
  .cp-input::placeholder { color:rgba(255,255,255,0.2); }
  .cp-input.readonly { opacity:0.5; cursor:not-allowed; }

  .cp-chip {
    background:rgba(255,255,255,0.03); border:0.5px solid rgba(255,255,255,0.08);
    border-radius:14px; transition:all 0.2s ease; cursor:pointer; user-select:none;
    display:flex; align-items:center; gap:12px; padding:14px;
  }
  .cp-chip:hover { background:rgba(255,255,255,0.06); }
  .cp-chip.active { background:rgba(59,130,246,0.12); border-color:rgba(59,130,246,0.35); box-shadow:0 0 12px rgba(59,130,246,0.15); }
  .cp-checkbox {
    width:20px; height:20px; border-radius:6px; border:1.5px solid rgba(255,255,255,0.18);
    background:rgba(255,255,255,0.04); display:flex; align-items:center; justify-content:center;
    transition:all 0.2s ease; flex-shrink:0;
  }
  .cp-chip.active .cp-checkbox { background:linear-gradient(135deg,#3b82f6,#1d4ed8); border-color:#3b82f6; }

  .cp-switch {
    width:48px; height:26px; border-radius:99px; background:rgba(255,255,255,0.1);
    transition:background 0.25s ease; cursor:pointer; position:relative; flex-shrink:0;
  }
  .cp-switch.on { background:linear-gradient(135deg,#3b82f6,#1d4ed8); }
  .cp-switch-thumb {
    width:20px; height:20px; border-radius:50%; background:#fff;
    position:absolute; top:3px; left:3px;
    transition:transform 0.25s cubic-bezier(0.34,1.56,0.64,1);
    box-shadow:0 2px 6px rgba(0,0,0,0.3);
  }
  .cp-switch.on .cp-switch-thumb { transform:translateX(22px); }

  .cp-save-btn {
    width:100%; height:56px; border-radius:16px;
    background:linear-gradient(135deg,#3b82f6,#1d4ed8);
    border:0.5px solid rgba(255,255,255,0.2);
    box-shadow:0 4px 24px rgba(59,130,246,0.35);
    color:#fff; font-weight:800; font-size:15px; letter-spacing:0.04em;
    cursor:pointer; transition:all 0.25s ease; font-family:inherit;
  }
  .cp-save-btn:hover { box-shadow:0 6px 32px rgba(59,130,246,0.5); transform:translateY(-1px); }
  .cp-save-btn:active { transform:translateY(0); }
  .cp-save-btn:disabled { opacity:0.5; cursor:not-allowed; transform:none; }

  .cp-toast {
    position:fixed; top:20px; left:50%; transform:translateX(-50%) translateY(-120px);
    background:rgba(16,185,129,0.16); color:#10b981;
    border:0.5px solid rgba(16,185,129,0.4); border-radius:14px;
    padding:10px 20px; font-weight:700; font-size:13px; z-index:9999;
    transition:transform 0.4s cubic-bezier(0.34,1.56,0.64,1);
    backdrop-filter:blur(12px); white-space:nowrap;
  }
  .cp-toast.show { transform:translateX(-50%) translateY(0); }

  .cp-avatar-ring { background:linear-gradient(135deg,#3b82f6,#8b5cf6); padding:2px; border-radius:50%; display:inline-flex; }

  .cp-nav-item { display:flex; flex-direction:column; align-items:center; gap:4px; padding:6px 12px; transition:all 0.2s ease; cursor:pointer; background:none; border:none; font-family:inherit; }
  .cp-nav-item.active { color:#3b82f6; }
  .cp-nav-item:not(.active) { color:rgba(255,255,255,0.35); }
  .cp-nav-item:not(.active):hover { color:rgba(255,255,255,0.55); }

  @keyframes cp-fade-in { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
  .cp-animate { animation:cp-fade-in 0.5s cubic-bezier(0.34,1.56,0.64,1) backwards; }
  @keyframes cp-score { from{width:0} }
  .cp-score-fill { animation:cp-score 1.2s cubic-bezier(0.34,1.56,0.64,1) 0.4s backwards; }
`;

const TRANSPORT_OPTIONS = ["Walking", "Bicycle", "E-Bike", "Scooter", "Car"];


/* ─── Profile Form ──────────────────────────────────────────────── */
function ProfileTab({ user, updateMutation, onSaved }: { user: any; updateMutation: any; onSaved: () => void }) {
  const { logout } = useAuth();
  const [data, setData] = useState({
    city:           user?.contractor?.city          || "",
    state:          user?.contractor?.state         || "",
    zipCode:        user?.contractor?.zipCode       || "",
    transportTypes: (user?.contractor?.transportTypes || []) as string[],
    isAvailable:    user?.contractor?.isAvailable   || false,
  });

  const score = user?.contractor?.reliabilityScore ?? 0;

  const { data: gam } = useQuery<any>({
    queryKey: ["contractor-gamification"],
    queryFn: async () => {
      const r = await fetch("/api/contractor/gamification-overview", { credentials:"include" });
      if (!r.ok) throw new Error("Failed to load gamification data");
      return r.json();
    },
  });

  const level     = gam?.stats?.level ?? 1;
  const deliveries = gam?.stats?.totalDeliveries ?? 0;
  const avgRating  = gam?.stats?.avgRating ?? 0;
  const territory  = gam?.territory;
  const badgeCount = (gam?.badges ?? []).length;
  const tier = getTierLabel(level);

  const toggle = (type: string) =>
    setData(p => ({
      ...p,
      transportTypes: p.transportTypes.includes(type)
        ? p.transportTypes.filter(t => t !== type)
        : [...p.transportTypes, type],
    }));

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>

      {/* Performance Stats Summary */}
      <div className="cp-glass cp-animate" style={{ animationDelay:"0s", padding:20 }} data-testid="card-performance-summary">
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <svg width="14" height="14" fill="none" stroke="#a78bfa" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Performance Stats &amp; Achievements</span>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          <div style={{ background:"rgba(59,130,246,0.07)", borderRadius:12, padding:"10px 14px", border:"0.5px solid rgba(59,130,246,0.15)" }} data-testid="stat-level">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:4 }}>Level</p>
            <p style={{ fontSize:20, fontWeight:900, color:"#60a5fa" }}>Level {level}</p>
          </div>
          <div style={{ background:"rgba(245,158,11,0.07)", borderRadius:12, padding:"10px 14px", border:"0.5px solid rgba(245,158,11,0.15)" }} data-testid="stat-tier">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:4 }}>Tier</p>
            <p style={{ fontSize:16, fontWeight:900, color:tier.color }}>{tier.label}</p>
          </div>
          <div style={{ background:"rgba(16,185,129,0.07)", borderRadius:12, padding:"10px 14px", border:"0.5px solid rgba(16,185,129,0.15)" }} data-testid="stat-deliveries">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:4 }}>Total Deliveries</p>
            <p style={{ fontSize:20, fontWeight:900, color:"#10b981" }}>{deliveries}</p>
          </div>
          <div style={{ background:"rgba(251,191,36,0.07)", borderRadius:12, padding:"10px 14px", border:"0.5px solid rgba(251,191,36,0.15)" }} data-testid="stat-rating">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:4 }}>⭐ Avg Rating</p>
            <p style={{ fontSize:20, fontWeight:900, color:"#fbbf24" }}>{avgRating > 0 ? avgRating.toFixed(1) : "—"}</p>
          </div>
        </div>
        <div style={{ marginTop:10, display:"flex", alignItems:"center", justifyContent:"space-between", padding:"8px 14px", background:"rgba(139,92,246,0.07)", borderRadius:12, border:"0.5px solid rgba(139,92,246,0.15)" }} data-testid="stat-achievements">
          <div>
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:2 }}>Achievements &amp; Badges</p>
            <p style={{ fontSize:14, fontWeight:700, color:"#a78bfa" }}>{badgeCount} badge{badgeCount !== 1 ? "s" : ""} earned</p>
          </div>
          <span style={{ fontSize:22 }}>🏆</span>
        </div>
        {territory && (
          <div style={{ marginTop:10, padding:"8px 14px", background:"rgba(52,211,153,0.07)", borderRadius:12, border:"0.5px solid rgba(52,211,153,0.15)" }} data-testid="stat-territory">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:2 }}>Delivery Zone / Territory</p>
            <p style={{ fontSize:13, fontWeight:700, color:"#34d399" }}>
              {territory.homeZone ?? "Tampa Bay Area"} — {territory.zonesCompleted ?? 0} zones completed
            </p>
          </div>
        )}
        {!territory && (
          <div style={{ marginTop:10, padding:"8px 14px", background:"rgba(52,211,153,0.07)", borderRadius:12, border:"0.5px solid rgba(52,211,153,0.15)" }} data-testid="stat-territory">
            <p style={{ fontSize:9, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:2 }}>Delivery Zone / Territory</p>
            <p style={{ fontSize:13, fontWeight:700, color:"#34d399" }}>Tampa Bay Area — Service Zone Active</p>
          </div>
        )}
      </div>

      {/* Reliability Score */}
      <div className="cp-glass cp-animate" style={{ animationDelay:"0.05s", padding:20, position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", inset:0, background:"linear-gradient(135deg,rgba(59,130,246,0.08) 0%,rgba(139,92,246,0.05) 50%,transparent 100%)", pointerEvents:"none" }} />
        <div style={{ position:"relative" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:32, height:32, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(245,158,11,0.14)", border:"0.5px solid rgba(245,158,11,0.25)" }}>
                <svg width="16" height="16" fill="currentColor" style={{ color:"#eab308" }} viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>
              </div>
              <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.5)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Reliability Score</span>
            </div>
            <div style={{ display:"flex", alignItems:"baseline", gap:2 }}>
              <span style={{ fontSize:24, fontWeight:900, background:"linear-gradient(90deg,#60a5fa,#a78bfa)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>{score}</span>
              <span style={{ fontSize:14, fontWeight:700, color:"rgba(255,255,255,0.3)" }}>%</span>
            </div>
          </div>
          <div className="cp-progress-bar" style={{ height:8 }}>
            <div className="cp-progress-fill cp-score-fill" style={{ height:"100%", width:`${score}%` }} />
          </div>
          <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:10, lineHeight:1.5 }}>
            Keep your reliability score high by completing accepted campaigns on time.
          </p>
        </div>
      </div>

      {/* Personal Details */}
      <div className="cp-glass cp-animate" style={{ animationDelay:"0.1s", padding:20 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
          <svg width="14" height="14" fill="none" stroke="#60a5fa" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Personal Details</span>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <div>
            <label style={{ display:"block", fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 }}>Full Name</label>
            <input className="cp-input readonly" readOnly value={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "—"} data-testid="input-name-readonly" />
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <div>
              <label style={{ display:"block", fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 }}>City</label>
              <input className="cp-input" placeholder="City" value={data.city} onChange={e => setData(p => ({ ...p, city:e.target.value }))} data-testid="input-city" />
            </div>
            <div>
              <label style={{ display:"block", fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 }}>State</label>
              <input className="cp-input" placeholder="State" value={data.state} onChange={e => setData(p => ({ ...p, state:e.target.value }))} data-testid="input-state" />
            </div>
          </div>
          <div>
            <label style={{ display:"block", fontSize:10, fontWeight:600, color:"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:6 }}>Zip Code</label>
            <input className="cp-input" placeholder="Zip Code" value={data.zipCode} onChange={e => setData(p => ({ ...p, zipCode:e.target.value }))} data-testid="input-zip" />
          </div>
        </div>
      </div>

      {/* Transport Method */}
      <div className="cp-glass cp-animate" style={{ animationDelay:"0.15s", padding:20 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
          <svg width="14" height="14" fill="none" stroke="#60a5fa" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10m10 0H3m10 0a2 2 0 104 0m-4 0a2 2 0 114 0m6-6v6m0 0a2 2 0 104 0m-4 0a2 2 0 114 0M9 6h6"/></svg>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Transport Method</span>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
          {TRANSPORT_OPTIONS.map(type => {
            const active = data.transportTypes.includes(type);
            return (
              <div key={type} className={`cp-chip${active ? " active" : ""}`} style={type === "Car" ? { gridColumn:"span 2" } : undefined} onClick={() => toggle(type)} data-testid={`checkbox-transport-${type.toLowerCase().replace(/\s/g,"-")}`}>
                <div className="cp-checkbox">
                  {active && <svg width="12" height="12" fill="none" stroke="white" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                </div>
                <span style={{ fontSize:14, fontWeight:600, color:"#fff" }}>{type}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Status */}
      <div className="cp-glass cp-animate" style={{ animationDelay:"0.2s" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:20 }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ width:40, height:40, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(59,130,246,0.12)", border:"0.5px solid rgba(59,130,246,0.25)" }}>
              <svg width="20" height="20" fill="none" stroke="#60a5fa" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>
            </div>
            <div>
              <p style={{ fontSize:14, fontWeight:700, color:"#fff" }}>Active Status</p>
              <p style={{ fontSize:11, color:"rgba(255,255,255,0.3)", marginTop:2 }}>Appear on map for job offers</p>
            </div>
          </div>
          <div className={`cp-switch${data.isAvailable ? " on" : ""}`} onClick={() => setData(p => ({ ...p, isAvailable:!p.isAvailable }))} data-testid="toggle-availability-profile">
            <div className="cp-switch-thumb" />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="cp-animate" style={{ display:"flex", flexDirection:"column", gap:12, animationDelay:"0.25s" }}>
        <button className="cp-save-btn" onClick={() => updateMutation.mutate(data, { onSuccess: onSaved })} disabled={updateMutation.isPending} data-testid="button-save-profile">
          {updateMutation.isPending ? "Saving…" : "Save Changes"}
        </button>
        <button
          onClick={() => logout.mutate()}
          data-testid="button-logout"
          style={{ width:"100%", height:48, borderRadius:16, background:"transparent", border:"0.5px solid rgba(239,68,68,0.12)", color:"#f87171", fontWeight:700, fontSize:14, display:"flex", alignItems:"center", justifyContent:"center", gap:8, cursor:"pointer", transition:"background 0.2s ease", fontFamily:"inherit" }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          Sign Out
        </button>
      </div>
    </div>
  );
}

/* ─── Achievements Tab ──────────────────────────────────────────── */
const STATIC_BADGES = [
  { key:"early_adopter",  emoji:"🚀", label:"EARLY ADOPTER", color:"#3b82f6", bg:"rgba(59,130,246,0.12)" },
  { key:"speed_demon",    emoji:"⚡", label:"SPEED DEMON",   color:"#a855f7", bg:"rgba(168,85,247,0.12)" },
  { key:"perfect_week",   emoji:"💎", label:"PERFECT WEEK",  color:"#ffb800", bg:"rgba(255,184,0,0.12)"  },
  { key:"night_owl",      emoji:"🌙", label:"NIGHT OWL",     color:null,      bg:"rgba(255,255,255,0.05)" },
  { key:"marathon",       emoji:"🏃", label:"MARATHON",      color:null,      bg:"rgba(255,255,255,0.05)" },
  { key:"legendary",      emoji:"👑", label:"LEGENDARY",     color:null,      bg:"rgba(255,255,255,0.05)" },
];

function getTierLabel(level: number) {
  if (level >= 50) return { label:"LEGENDARY", color:"#ffb800", bg:"rgba(255,184,0,0.1)" };
  if (level >= 30) return { label:"PLATINUM",  color:"#a78bfa", bg:"rgba(139,92,246,0.1)" };
  if (level >= 15) return { label:"GOLD",       color:"#eab308", bg:"rgba(234,179,8,0.1)" };
  if (level >= 5)  return { label:"SILVER",     color:"#94a3b8", bg:"rgba(148,163,184,0.1)" };
  return                 { label:"BRONZE",     color:"#cd7f32", bg:"rgba(205,127,50,0.1)"  };
}

function AchievementsTab() {
  const { data: gam, isLoading } = useQuery<any>({
    queryKey: ["contractor-gamification"],
    queryFn: async () => {
      const r = await fetch("/api/contractor/gamification-overview", { credentials:"include" });
      if (!r.ok) throw new Error("Failed to load gamification data");
      return r.json();
    },
  });

  const streak    = gam?.streak?.currentStreak  ?? 0;
  const longest   = gam?.streak?.longestStreak  ?? 0;
  const bonus     = gam?.streak?.bonusMultiplier ?? 1.0;
  const level     = gam?.stats?.level            ?? 1;
  const xp        = gam?.stats?.xpTotal          ?? 0;
  const xpTarget  = level * 300;
  const xpPct     = Math.min((xp % xpTarget) / xpTarget * 100, 100);
  const deliveries = gam?.stats?.totalDeliveries ?? 0;
  const reliability = gam?.stats?.reliabilityScore ?? 100;
  const avgRating  = gam?.stats?.avgRating ?? 0;
  const ratingsCount = gam?.stats?.ratingsCount ?? 0;
  const territory = gam?.territory;
  const earnedBadgeKeys = new Set<string>((gam?.badges ?? []).map((b: any) => b.badgeType ?? b.type ?? b.name ?? ""));
  const tier = getTierLabel(level);
  const streakBoostPct = Math.round((bonus - 1) * 100);
  const streakToNext = bonus >= 2 ? 0 : Math.max(0, 20 - streak);
  const streakBarPct = Math.min((streak / 20) * 100, 100);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={{ paddingTop:8, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <div>
          <p style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.3em", color:"rgba(255,255,255,0.4)" }}>Progression</p>
          <h2 style={{ fontSize:24, fontWeight:900, color:"#fff", marginTop:2 }}>Achievements</h2>
        </div>
        {isLoading && <div style={{ width:16, height:16, border:"2px solid rgba(59,130,246,0.3)", borderTopColor:"#3b82f6", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />}
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>

      {/* Tier / Level Card */}
      <div className="cp-animate" style={{ borderRadius:24, border:"1px solid rgba(167,139,250,0.3)", background:"linear-gradient(135deg,rgba(88,28,135,0.4),rgba(15,23,42,0.8))", padding:24, position:"relative", overflow:"hidden", animationDelay:"0.05s" }}>
        <div style={{ position:"absolute", right:-16, top:-16, fontSize:80, fontWeight:900, fontStyle:"italic", color:"rgba(167,139,250,0.08)", userSelect:"none", lineHeight:1 }}>{tier.label}</div>
        <div style={{ position:"relative" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ width:48, height:48, borderRadius:16, background:tier.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, border:`1px solid ${tier.color}55` }}>👑</div>
              <div>
                <h3 style={{ fontSize:16, fontWeight:700, color:"#fff" }}>{tier.label} Tier</h3>
                <p style={{ fontSize:10, color:tier.color, fontWeight:600, letterSpacing:"0.1em", textTransform:"uppercase", opacity:0.8 }}>{deliveries} DELIVERIES TOTAL</p>
              </div>
            </div>
            <span style={{ fontSize:12, fontWeight:700, color:"#a78bfa" }}>LEVEL {level}</span>
          </div>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
            <span style={{ fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.1em", color:"rgba(255,255,255,0.4)" }}>Progress to Level {level + 1}</span>
            <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)" }}>{xp.toLocaleString()} / {xpTarget.toLocaleString()} XP</span>
          </div>
          <div style={{ height:10, borderRadius:99, background:"rgba(88,28,135,0.5)", padding:2, border:"1px solid rgba(167,139,250,0.2)" }}>
            <div style={{ height:"100%", width:`${xpPct}%`, borderRadius:99, background:"linear-gradient(90deg,#7c3aed,#a855f7,#818cf8)", transition:"width 1s cubic-bezier(0.34,1.56,0.64,1)" }} />
          </div>
        </div>
      </div>

      {/* Delivery Streak Card */}
      <div className="cp-glass cp-animate" style={{ padding:20, animationDelay:"0.1s" }} data-testid="card-streak">
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            <span style={{ fontSize:28 }}>🔥</span>
            <div>
              <h3 style={{ fontSize:16, fontWeight:700, color:"#fff" }}>{streak}-Day Streak</h3>
              <p style={{ fontSize:12, color:"rgba(255,255,255,0.4)", marginTop:2 }}>
                {streakToNext > 0 ? `${streakToNext} days to max bonus` : "Max bonus active! 🎉"}
              </p>
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:22, fontWeight:900, color:"#ffb800" }}>+{streakBoostPct}%</div>
            <div style={{ fontSize:10, color:"rgba(255,255,255,0.3)", fontWeight:600 }}>BONUS</div>
          </div>
        </div>
        <div style={{ marginTop:14, height:6, borderRadius:99, background:"rgba(255,255,255,0.05)" }}>
          <div style={{ height:"100%", width:`${streakBarPct}%`, borderRadius:99, background:"linear-gradient(90deg,#ffb800,#f97316)", transition:"width 1s cubic-bezier(0.34,1.56,0.64,1)" }} />
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", marginTop:8 }}>
          <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)", fontWeight:600 }}>Current: {streak} days</span>
          <span style={{ fontSize:10, color:"rgba(255,255,255,0.25)", fontWeight:600 }}>Best: {longest} days</span>
        </div>
      </div>

      {/* Territory Mastery */}
      <div className="cp-glass cp-animate" style={{ padding:20, animationDelay:"0.15s" }} data-testid="card-territory">
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <svg width="14" height="14" fill="none" stroke="#10b981" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><circle cx="12" cy="12" r="3"/></svg>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Territory Mastery</span>
        </div>
        <div style={{ display:"flex", alignItems:"baseline", gap:8, marginBottom:12 }}>
          <span style={{ fontSize:32, fontWeight:900, color:"#10b981", lineHeight:1 }}>{territory?.zonesCompleted ?? 0}</span>
          <span style={{ fontSize:14, color:"rgba(255,255,255,0.4)", fontWeight:600 }}>zones completed</span>
        </div>
        <div style={{ fontSize:12, color:"rgba(255,255,255,0.3)", marginBottom:12 }}>
          Home Base: <span style={{ color:"#fff", fontWeight:600 }}>{territory?.homeZone ?? "—"}</span>
        </div>
        {territory?.zoneLabels && territory.zoneLabels.length > 0 && (
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {territory.zoneLabels.map((z: string, i: number) => (
              <span key={i} style={{ fontSize:10, fontWeight:700, padding:"3px 10px", borderRadius:99, background:"rgba(16,185,129,0.1)", border:"0.5px solid rgba(16,185,129,0.25)", color:"#34d399" }}>{z}</span>
            ))}
          </div>
        )}
      </div>

      {/* Performance Stats */}
      <div className="cp-glass cp-animate" style={{ padding:20, animationDelay:"0.2s" }} data-testid="card-performance">
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
          <svg width="14" height="14" fill="none" stroke="#60a5fa" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,0.35)", textTransform:"uppercase", letterSpacing:"0.12em" }}>Performance Stats</span>
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          {[
            { label:"Total Deliveries", value:deliveries.toLocaleString(), color:"#60a5fa", icon:"📦" },
            { label:"Reliability",      value:`${reliability.toFixed(0)}%`, color:reliability >= 90 ? "#10b981" : reliability >= 70 ? "#ffb800" : "#ef4444", icon:"⭐" },
            { label:"Avg Rating",       value:avgRating > 0 ? `${avgRating.toFixed(1)} ★` : "No ratings", color:"#ffb800", icon:"🌟" },
            { label:"Reviews",          value:ratingsCount.toString(), color:"rgba(255,255,255,0.6)", icon:"💬" },
          ].map(s => (
            <div key={s.label} style={{ background:"rgba(255,255,255,0.03)", borderRadius:14, padding:14, border:"0.5px solid rgba(255,255,255,0.06)" }} data-testid={`stat-${s.label.toLowerCase().replace(/\s/g,"-")}`}>
              <div style={{ fontSize:18, marginBottom:4 }}>{s.icon}</div>
              <div style={{ fontSize:20, fontWeight:900, color:s.color, lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:10, color:"rgba(255,255,255,0.3)", fontWeight:600, marginTop:4, textTransform:"uppercase", letterSpacing:"0.06em" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Badge Gallery */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", paddingInline:4, marginBottom:4 }}>
        <h3 style={{ fontSize:12, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.15em", color:"rgba(255,255,255,0.4)" }}>Badge Gallery</h3>
        <span style={{ fontSize:12, fontWeight:700, color:"#a78bfa" }}>{(gam?.badges ?? []).length} earned</span>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }} data-testid="badge-gallery">
        {STATIC_BADGES.map((b, i) => {
          const unlocked = earnedBadgeKeys.size > 0 ? earnedBadgeKeys.has(b.key) : deliveries > (i * 3);
          return (
            <div key={b.key} className="cp-glass cp-animate badge-item" style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:8, padding:16, opacity:unlocked?1:0.35, animationDelay:`${0.22 + i * 0.04}s`, borderColor:unlocked&&b.color?`${b.color}33`:undefined }} data-testid={`badge-${b.key}`}>
              <div style={{ width:52, height:52, borderRadius:"50%", background:b.bg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:unlocked?22:16 }}>
                {unlocked ? b.emoji : "🔒"}
              </div>
              <span style={{ fontSize:9, fontWeight:700, textAlign:"center", lineHeight:1.3, color:unlocked?(b.color??"#fff"):"rgba(255,255,255,0.3)", textTransform:"uppercase", letterSpacing:"0.06em" }}>{b.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Bottom Nav Icons ──────────────────────────────────────────── */
const IconHome = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>;
const IconJobs = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>;
const IconMap  = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>;
const IconUser = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>;
const IconTrophy = () => <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 21h8m-4-4v4m-7-4a5 5 0 01-1-3V6a1 1 0 011-1h12a1 1 0 011 1v8a5 5 0 01-1 3M3 6l1 4m17-4l-1 4"/></svg>;

/* ─── Main Page ─────────────────────────────────────────────────── */
export default function ContractorProfile() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"profile" | "achievements">("achievements");
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = CSS;
    document.head.appendChild(el);
    return () => { try { document.head.removeChild(el); } catch {} };
  }, []);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/contractor/profile", {
        method:"PUT", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(data), credentials:"include",
      });
      if (!res.ok) throw new Error("Failed to update profile");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey:["auth-user"] });
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2500);
    },
  });

  const initials = `${user?.firstName?.[0]??""}${user?.lastName?.[0]??""}`.toUpperCase() || "??";

  return (
    <div className="cp-root">
      {/* Toast */}
      <div className={`cp-toast${toastVisible ? " show" : ""}`}>✅ Profile saved successfully</div>

      {/* Ambient gradient */}
      <div style={{ position:"fixed", inset:0, pointerEvents:"none", background:"radial-gradient(ellipse at 50% 0%,rgba(59,130,246,0.06) 0%,transparent 60%)" }} />

      <div style={{ maxWidth:430, margin:"0 auto", minHeight:"100vh", display:"flex", flexDirection:"column" }}>

        {/* Header */}
        <header style={{ position:"relative", zIndex:10, padding:"56px 20px 16px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div style={{ display:"flex", alignItems:"center", gap:16 }}>
              <div className="cp-avatar-ring">
                <div style={{ width:48, height:48, borderRadius:"50%", background:"#0d0f1a", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, fontWeight:700, color:"#60a5fa" }}>
                  {initials}
                </div>
              </div>
              <div>
                <h1 style={{ fontSize:20, fontWeight:900, color:"#fff", letterSpacing:"-0.02em" }}>Profile</h1>
                <p style={{ fontSize:12, color:"rgba(255,255,255,0.3)", fontWeight:500 }}>Manage your account settings</p>
              </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 12px", borderRadius:99, background:"rgba(52,211,153,0.12)", border:"0.5px solid rgba(52,211,153,0.3)" }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:"#34d399", animation:"pulse 2s infinite" }} />
              <span style={{ fontSize:10, fontWeight:700, color:"#34d399", textTransform:"uppercase", letterSpacing:"0.1em" }}>Online</span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main style={{ position:"relative", zIndex:10, flex:1, padding:"0 16px 120px", display:"flex", flexDirection:"column", gap:16 }}>
          {tab === "profile"
            ? <ProfileTab user={user} updateMutation={updateMutation} onSaved={() => {}} />
            : <AchievementsTab />
          }
        </main>

        {/* Bottom Nav */}
        <nav style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:430, zIndex:50, background:"rgba(14,16,26,0.94)", borderTop:"0.5px solid rgba(255,255,255,0.08)", backdropFilter:"blur(20px)" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-around", padding:"8px 0 max(10px, env(safe-area-inset-bottom))" }}>

            {/* Home */}
            <button className="cp-nav-item" onClick={() => navigate("/app")} data-testid="link-nav-home">
              <IconHome />
              <span style={{ fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>Home</span>
            </button>

            {/* Jobs */}
            <button className="cp-nav-item" onClick={() => navigate("/app/jobs")} data-testid="link-nav-jobs">
              <IconJobs />
              <span style={{ fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>Jobs</span>
            </button>

            {/* Map */}
            <button className="cp-nav-item" onClick={() => navigate("/app/leaderboard")} data-testid="link-nav-ranks">
              <IconMap />
              <span style={{ fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>Ranks</span>
            </button>

            {/* Profile (active — toggles view) */}
            <button className={`cp-nav-item${tab === "profile" ? " active" : ""}`} onClick={() => setTab("profile")} data-testid="link-nav-profile" style={{ position:"relative" }}>
              {tab === "profile" && <div style={{ position:"absolute", top:-2, width:24, height:3, borderRadius:99, background:"#3b82f6" }} />}
              <IconUser />
              <span style={{ fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>Profile</span>
            </button>

            {/* Achievements (toggles view) */}
            <button className={`cp-nav-item${tab === "achievements" ? " active" : ""}`} onClick={() => setTab("achievements")} data-testid="link-nav-achievements" style={{ position:"relative" }}>
              {tab === "achievements" && <div style={{ position:"absolute", top:-2, width:24, height:3, borderRadius:99, background:"#3b82f6" }} />}
              <IconTrophy />
              <span style={{ fontSize:9, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.08em" }}>Achieve</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
