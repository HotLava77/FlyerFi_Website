import { useState, useEffect, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { GlowButton } from "@/components/shared/GlowButton";
import { useAuth } from "@/lib/auth";

const PROFILE_CSS = `
  .prof-glass {
    background: rgba(14,17,28,0.75);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border: 0.5px solid rgba(255,255,255,0.08);
    border-radius: 20px;
    transition: border-color 0.3s ease, box-shadow 0.3s ease;
  }
  .prof-glass:hover {
    border-color: rgba(255,255,255,0.12);
    box-shadow: 0 8px 32px rgba(0,0,0,0.2);
  }
  .prof-progress-bar { background: rgba(255,255,255,0.06); border-radius: 99px; overflow: hidden; }
  .prof-progress-fill {
    border-radius: 99px;
    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
    transition: width 1s cubic-bezier(0.34,1.56,0.64,1);
  }
  .prof-input {
    width: 100%;
    background: rgba(255,255,255,0.04);
    border: 0.5px solid rgba(255,255,255,0.1);
    border-radius: 14px;
    color: #fff;
    height: 48px;
    padding: 0 16px;
    font-size: 0.875rem;
    font-weight: 500;
    outline: none;
    transition: all 0.2s ease;
  }
  .prof-input:focus {
    border-color: rgba(59,130,246,0.5);
    box-shadow: 0 0 0 3px rgba(59,130,246,0.12);
    background: rgba(255,255,255,0.06);
  }
  .prof-input::placeholder { color: rgba(255,255,255,0.2); }
  .prof-input.readonly { opacity: 0.5; cursor: not-allowed; }

  .prof-chip {
    background: rgba(255,255,255,0.03);
    border: 0.5px solid rgba(255,255,255,0.08);
    border-radius: 14px;
    transition: all 0.2s ease;
    cursor: pointer;
    user-select: none;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px;
  }
  .prof-chip:hover { background: rgba(255,255,255,0.06); }
  .prof-chip.active {
    background: rgba(59,130,246,0.12);
    border-color: rgba(59,130,246,0.35);
    box-shadow: 0 0 12px rgba(59,130,246,0.15);
  }
  .prof-checkbox {
    width: 20px; height: 20px; border-radius: 6px;
    border: 1.5px solid rgba(255,255,255,0.18);
    background: rgba(255,255,255,0.04);
    display: flex; align-items: center; justify-content: center;
    transition: all 0.2s ease; flex-shrink: 0;
  }
  .prof-chip.active .prof-checkbox {
    background: linear-gradient(135deg,#3b82f6,#1d4ed8);
    border-color: #3b82f6;
  }
  .prof-switch {
    width: 48px; height: 26px; border-radius: 99px;
    background: rgba(255,255,255,0.1);
    transition: background 0.25s ease;
    cursor: pointer; position: relative; flex-shrink: 0;
  }
  .prof-switch.on { background: linear-gradient(135deg,#3b82f6,#1d4ed8); }
  .prof-switch-thumb {
    width: 20px; height: 20px; border-radius: 50%; background: #fff;
    position: absolute; top: 3px; left: 3px;
    transition: transform 0.25s cubic-bezier(0.34,1.56,0.64,1);
    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
  }
  .prof-switch.on .prof-switch-thumb { transform: translateX(22px); }

  .prof-save-btn {
    width: 100%; height: 56px; border-radius: 16px;
    background: linear-gradient(135deg,#3b82f6,#1d4ed8);
    border: 0.5px solid rgba(255,255,255,0.2);
    box-shadow: 0 4px 24px rgba(59,130,246,0.35);
    color: #fff; font-weight: 800; font-size: 15px; letter-spacing: 0.04em;
    cursor: pointer; transition: all 0.25s ease;
  }
  .prof-save-btn:hover { box-shadow: 0 6px 32px rgba(59,130,246,0.5); transform: translateY(-1px); }
  .prof-save-btn:active { transform: translateY(0); }
  .prof-save-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

  .prof-toast {
    position: fixed; top: 20px; left: 50%; transform: translateX(-50%) translateY(-100px);
    background: rgba(16,185,129,0.16); color: #10b981;
    border: 0.5px solid rgba(16,185,129,0.4); border-radius: 14px;
    padding: 10px 20px; font-weight: 700; font-size: 13px; z-index: 9999;
    transition: transform 0.4s cubic-bezier(0.34,1.56,0.64,1);
    backdrop-filter: blur(12px); white-space: nowrap;
  }
  .prof-toast.show { transform: translateX(-50%) translateY(0); }

  .prof-avatar-ring {
    background: linear-gradient(135deg,#3b82f6,#8b5cf6);
    padding: 2px; border-radius: 50%;
    display: inline-flex;
  }

  @keyframes prof-fade-in {
    from { opacity: 0; transform: translateY(12px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .prof-animate { animation: prof-fade-in 0.5s cubic-bezier(0.34,1.56,0.64,1) backwards; }
`;

const TRANSPORT_OPTIONS = ["Walking", "Bicycle", "E-Bike", "Scooter", "Car"];

const BADGES_DATA = [
  { emoji: "🚀", label: "EARLY ADOPTER", color: "#3b82f6", bg: "rgba(59,130,246,0.1)", unlocked: true },
  { emoji: "⚡", label: "SPEED DEMON",   color: "#a855f7", bg: "rgba(168,85,247,0.1)",  unlocked: true },
  { emoji: "💎", label: "PERFECT WEEK",  color: "#ffb800", bg: "rgba(255,184,0,0.1)",   unlocked: true },
  { emoji: "🔒", label: "NIGHT OWL",     color: null,      bg: "rgba(255,255,255,0.05)", unlocked: false },
  { emoji: "🔒", label: "MARATHON",      color: null,      bg: "rgba(255,255,255,0.05)", unlocked: false },
  { emoji: "🔒", label: "LEGENDARY",     color: null,      bg: "rgba(255,255,255,0.05)", unlocked: false },
];

function SectionLabel({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
      {icon}
      <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.35)", textTransform: "uppercase", letterSpacing: "0.12em" }}>{text}</span>
    </div>
  );
}

function ProfileForm({ user, updateMutation, onSaved }: {
  user: any;
  updateMutation: any;
  onSaved: () => void;
}) {
  const [profileData, setProfileData] = useState({
    city: user?.contractor?.city || "",
    state: user?.contractor?.state || "",
    zipCode: user?.contractor?.zipCode || "",
    transportTypes: (user?.contractor?.transportTypes || []) as string[],
    isAvailable: user?.contractor?.isAvailable || false,
  });

  const { logout } = useAuth();

  const toggleTransport = (type: string) => {
    setProfileData(prev => ({
      ...prev,
      transportTypes: prev.transportTypes.includes(type)
        ? prev.transportTypes.filter(t => t !== type)
        : [...prev.transportTypes, type],
    }));
  };

  const handleSave = () => {
    updateMutation.mutate(profileData, { onSuccess: onSaved });
  };

  const score = user?.contractor?.reliabilityScore ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Reliability Score */}
      <div className="prof-glass prof-animate" style={{ animationDelay: "0.05s", padding: 20, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,rgba(59,130,246,0.08) 0%,rgba(139,92,246,0.05) 50%,transparent 100%)", pointerEvents: "none" }} />
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(245,158,11,0.14)", border: "0.5px solid rgba(245,158,11,0.25)" }}>
                ⭐
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.5)", textTransform: "uppercase", letterSpacing: "0.12em" }}>Reliability Score</span>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
              <span style={{ fontSize: 24, fontWeight: 900, background: "linear-gradient(90deg,#60a5fa,#a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{score}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: "rgba(255,255,255,0.3)" }}>%</span>
            </div>
          </div>
          <div className="prof-progress-bar" style={{ height: 8 }}>
            <div className="prof-progress-fill" style={{ height: "100%", width: `${score}%` }} />
          </div>
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 10, lineHeight: 1.5 }}>
            Keep your reliability score high by completing accepted campaigns on time.
          </p>
        </div>
      </div>

      {/* Personal Details */}
      <div className="prof-glass prof-animate" style={{ animationDelay: "0.1s", padding: 20 }}>
        <SectionLabel icon={<span>👤</span>} text="Personal Details" />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Full Name</label>
            <input
              className="prof-input readonly"
              readOnly
              value={`${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() || "—"}
              data-testid="input-name-readonly"
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>City</label>
              <input
                className="prof-input"
                placeholder="City"
                value={profileData.city}
                onChange={e => setProfileData(prev => ({ ...prev, city: e.target.value }))}
                data-testid="input-city"
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>State</label>
              <input
                className="prof-input"
                placeholder="State"
                value={profileData.state}
                onChange={e => setProfileData(prev => ({ ...prev, state: e.target.value }))}
                data-testid="input-state"
              />
            </div>
          </div>
          <div>
            <label style={{ display: "block", fontSize: 10, fontWeight: 600, color: "rgba(255,255,255,0.3)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}>Zip Code</label>
            <input
              className="prof-input"
              placeholder="Zip Code"
              value={profileData.zipCode}
              onChange={e => setProfileData(prev => ({ ...prev, zipCode: e.target.value }))}
              data-testid="input-zip"
            />
          </div>
        </div>
      </div>

      {/* Transport Method */}
      <div className="prof-glass prof-animate" style={{ animationDelay: "0.15s", padding: 20 }}>
        <SectionLabel icon={<span>🚗</span>} text="Transport Method" />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {TRANSPORT_OPTIONS.map((type, i) => {
            const active = profileData.transportTypes.includes(type);
            const isCar = type === "Car";
            return (
              <div
                key={type}
                className={`prof-chip${active ? " active" : ""}`}
                style={isCar ? { gridColumn: "span 2" } : undefined}
                onClick={() => toggleTransport(type)}
                data-testid={`checkbox-transport-${type.toLowerCase()}`}
              >
                <div className="prof-checkbox">
                  {active && (
                    <svg width="12" height="12" fill="none" stroke="white" strokeWidth="3" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{type}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Active Status */}
      <div className="prof-glass prof-animate" style={{ animationDelay: "0.2s" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(59,130,246,0.12)", border: "0.5px solid rgba(59,130,246,0.25)", fontSize: 18 }}>
              ⚙️
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>Active Status</p>
              <p style={{ fontSize: 11, color: "rgba(255,255,255,0.3)", marginTop: 2 }}>Appear on map for job offers</p>
            </div>
          </div>
          <div
            className={`prof-switch${profileData.isAvailable ? " on" : ""}`}
            onClick={() => setProfileData(prev => ({ ...prev, isAvailable: !prev.isAvailable }))}
            data-testid="toggle-availability-profile"
          >
            <div className="prof-switch-thumb" />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="prof-animate" style={{ display: "flex", flexDirection: "column", gap: 12, animationDelay: "0.25s" }}>
        <GlowButton
          fullWidth
          onClick={handleSave}
          disabled={updateMutation.isPending}
          data-testid="button-save-profile"
          padding="14px 32px"
          fontSize="15px"
        >
          {updateMutation.isPending ? "Saving..." : "Save Changes"}
        </GlowButton>
        <button
          onClick={() => logout.mutate()}
          data-testid="button-logout"
          style={{
            width: "100%", height: 48, borderRadius: 16,
            background: "transparent", border: "0.5px solid rgba(239,68,68,0.12)",
            color: "#f87171", fontWeight: 700, fontSize: 14,
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            cursor: "pointer", transition: "background 0.2s ease",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(239,68,68,0.08)")}
          onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
        >
          <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign Out
        </button>
      </div>
    </div>
  );
}

function AchievementsView({ user }: { user: any }) {
  const streak = user?.contractor?.currentStreak ?? 18;
  const level = user?.contractor?.level ?? 42;
  const xp = user?.contractor?.xpTotal ?? 2450;
  const xpTarget = 3000;
  const xpPct = Math.min((xp / xpTarget) * 100, 100);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Tier header */}
      <div style={{ paddingTop: 8 }}>
        <p style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.3em", color: "rgba(255,255,255,0.4)" }}>Progression</p>
        <h2 style={{ fontSize: 24, fontWeight: 900, color: "#fff", marginTop: 2 }}>Achievements</h2>
      </div>

      {/* Platinum Card */}
      <div style={{ borderRadius: 24, border: "1px solid rgba(167,139,250,0.3)", background: "linear-gradient(135deg,rgba(88,28,135,0.4),rgba(15,23,42,0.8))", padding: 24, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -16, top: -16, fontSize: 80, fontWeight: 900, fontStyle: "italic", color: "rgba(167,139,250,0.1)", userSelect: "none" }}>PLATINUM</div>
        <div style={{ position: "relative" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 48, height: 48, borderRadius: 16, background: "rgba(167,139,250,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, border: "1px solid rgba(167,139,250,0.4)" }}>
                👑
              </div>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>Platinum Tier</h3>
                <p style={{ fontSize: 10, color: "rgba(167,139,250,0.6)", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase" }}>TOP 3% OF CONTRACTORS</p>
              </div>
            </div>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#a78bfa" }}>LEVEL {level}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.4)" }}>Next Reward: Pro Badge</span>
            <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em", color: "rgba(255,255,255,0.4)" }}>{xp.toLocaleString()} / {xpTarget.toLocaleString()} XP</span>
          </div>
          <div style={{ height: 10, borderRadius: 99, background: "rgba(88,28,135,0.5)", padding: 2, border: "1px solid rgba(167,139,250,0.2)" }}>
            <div style={{ height: "100%", width: `${xpPct}%`, borderRadius: 99, background: "linear-gradient(90deg,#7c3aed,#a855f7,#818cf8)" }} />
          </div>
        </div>
      </div>

      {/* Streak Card */}
      <div className="prof-glass" style={{ padding: 20, position: "relative", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 28 }}>🔥</span>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{streak}-Day Streak</h3>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>Keep it up! 2 days to Gold Bonus</p>
            </div>
          </div>
          <span style={{ fontSize: 22, fontWeight: 900, color: "#ffb800" }}>+20%</span>
        </div>
        <div style={{ marginTop: 16, height: 6, borderRadius: 99, background: "rgba(255,255,255,0.05)" }}>
          <div style={{ height: "100%", width: "90%", borderRadius: 99, background: "linear-gradient(90deg,#ffb800,#f97316)" }} />
        </div>
      </div>

      {/* Badges */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 4, marginBottom: 4 }}>
        <h3 style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "rgba(255,255,255,0.4)" }}>Unlocked Badges</h3>
        <span style={{ fontSize: 12, fontWeight: 700, color: "#60a5fa" }}>View All</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16 }}>
        {BADGES_DATA.map((badge, i) => (
          <div
            key={i}
            className="prof-glass"
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, padding: 16, opacity: badge.unlocked ? 1 : 0.4, borderColor: badge.color ? `${badge.color}33` : undefined }}
          >
            <div style={{ width: 56, height: 56, borderRadius: "50%", background: badge.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: badge.unlocked ? 24 : 16, color: badge.unlocked ? badge.color ?? "#fff" : "rgba(255,255,255,0.3)" }}>
              {badge.emoji}
            </div>
            <span style={{ fontSize: 10, fontWeight: 700, textAlign: "center", lineHeight: 1.3, color: badge.unlocked ? "#fff" : "rgba(255,255,255,0.4)" }}>{badge.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ContractorProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"profile" | "achievements">("profile");
  const [toastVisible, setToastVisible] = useState(false);

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = PROFILE_CSS;
    document.head.appendChild(el);
    return () => { try { document.head.removeChild(el); } catch {} };
  }, []);

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/contractor/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update profile");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth-user"] });
      setToastVisible(true);
      setTimeout(() => setToastVisible(false), 2500);
    },
  });

  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? ""}`.toUpperCase() || "??";

  return (
    <ContractorLayout>
      {/* Toast */}
      <div className={`prof-toast${toastVisible ? " show" : ""}`}>✅ Profile saved successfully</div>

      <div style={{ paddingBottom: 32 }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div className="prof-avatar-ring">
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#0d0f1a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: "#60a5fa" }}>
                {initials}
              </div>
            </div>
            <div>
              <h1 style={{ fontSize: 20, fontWeight: 900, color: "#fff", letterSpacing: "-0.02em" }}>Profile</h1>
              <p style={{ fontSize: 12, color: "rgba(255,255,255,0.3)", fontWeight: 500 }}>Manage your account settings</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 99, background: "rgba(52,211,153,0.12)", border: "0.5px solid rgba(52,211,153,0.3)" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399", animation: "pulse 2s infinite" }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: "#34d399", textTransform: "uppercase", letterSpacing: "0.1em" }}>Online</span>
          </div>
        </div>

        {/* Tab Switcher — exact styles from spec */}
        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          <button
            onClick={() => setActiveTab("profile")}
            style={{
              flex: 1, padding: "10px", borderRadius: 12, fontWeight: 800,
              fontSize: 13, border: "0.5px solid",
              background: activeTab === "profile" ? "rgba(59,130,246,0.15)" : "rgba(255,255,255,0.04)",
              borderColor: activeTab === "profile" ? "rgba(59,130,246,0.4)" : "rgba(255,255,255,0.08)",
              color: activeTab === "profile" ? "#60a5fa" : "rgba(255,255,255,0.4)",
              cursor: "pointer",
            }}
          >Profile</button>
          <button
            onClick={() => setActiveTab("achievements")}
            style={{
              flex: 1, padding: "10px", borderRadius: 12, fontWeight: 800,
              fontSize: 13, border: "0.5px solid",
              background: activeTab === "achievements" ? "rgba(167,139,250,0.15)" : "rgba(255,255,255,0.04)",
              borderColor: activeTab === "achievements" ? "rgba(167,139,250,0.4)" : "rgba(255,255,255,0.08)",
              color: activeTab === "achievements" ? "#a78bfa" : "rgba(255,255,255,0.4)",
              cursor: "pointer",
            }}
          >Achievements</button>
        </div>

        {activeTab === "profile" && (
          <ProfileForm
            user={user}
            updateMutation={updateProfileMutation}
            onSaved={() => {}}
          />
        )}
        {activeTab === "achievements" && (
          <AchievementsView user={user} />
        )}
      </div>
    </ContractorLayout>
  );
}
