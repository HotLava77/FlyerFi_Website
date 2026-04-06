import { useState, useEffect, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usePushNotifications } from "@/hooks/usePushNotifications";

const HUNT_CSS = `
  :root { --bg: #0a0e1a; --card: rgba(15,23,42,0.6); --border: rgba(255,255,255,0.08); }
  .hunt-page { font-family:"Inter",system-ui,sans-serif; background:var(--bg); color:#fefefd; min-height:100vh; }
  .hunt-page h1,.hunt-page h2,.hunt-page h3,.hunt-page h4 { font-family:"Space Grotesk","Inter",sans-serif; }
  .glass-card { background:var(--card); backdrop-filter:blur(14px); border:1px solid var(--border); border-radius:16px; }
  .pill { background:rgba(59,130,246,0.12); color:#93c5fd; font-size:0.7rem; font-weight:700; letter-spacing:0.12em; text-transform:uppercase; padding:6px 12px; border-radius:999px; border:1px solid rgba(59,130,246,0.3); display:inline-block; }
  .tab-button { padding:8px 18px; border-radius:999px; font-size:0.85rem; font-weight:700; color:rgba(255,255,255,0.6); border:1px solid rgba(255,255,255,0.08); background:rgba(255,255,255,0.04); transition:all 0.2s ease; cursor:pointer; }
  .tab-button.active { color:#fefefd; border-color:rgba(59,130,246,0.4); background:rgba(59,130,246,0.2); box-shadow:0 0 18px rgba(59,130,246,0.3); }
  .stamp { width:48px; height:48px; border-radius:12px; border:1px dashed rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; color:rgba(255,255,255,0.3); font-weight:700; font-size:0.85rem; background:rgba(255,255,255,0.02); }
  .stamp.filled { border:1px solid rgba(16,185,129,0.4); background:rgba(16,185,129,0.12); color:#10b981; box-shadow:0 0 12px rgba(16,185,129,0.35); }
  .mission-card { background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:16px; }
  .leader-row { background:rgba(255,255,255,0.02); border-radius:12px; padding:14px 16px; border:1px solid transparent; }
  .leader-row.top1 { background:rgba(251,191,36,0.1); border-color:rgba(251,191,36,0.2); }
  .leader-row.top2 { background:rgba(192,192,192,0.1); border-color:rgba(192,192,192,0.2); }
  .leader-row.top3 { background:rgba(205,127,50,0.1); border-color:rgba(205,127,50,0.2); }
  .modal-backdrop { background:rgba(0,0,0,0.7); backdrop-filter:blur(8px); }
  .prize-card { border-radius:16px; overflow:hidden; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.1); transition:transform 0.3s ease, box-shadow 0.3s ease; }
  .prize-card:hover { transform:translateY(-4px); box-shadow:0 12px 40px rgba(0,0,0,0.4); }
  .prize-body { padding:20px; }
  .hunt-input { width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:12px 16px; color:#ffffff; font-size:0.95rem; outline:none; transition:border-color 0.2s, box-shadow 0.2s; box-sizing:border-box; }
  .hunt-input:focus { border-color:rgba(59,130,246,0.5); box-shadow:0 0 0 1px rgba(59,130,246,0.3); }
  .hunt-input::placeholder { color:rgba(255,255,255,0.35); }
  .section-title { color:#fefefd; font-size:1.5rem; font-weight:800; }
  .glow-btn { display:inline-block; padding:13px 36px; border-radius:14px; background:linear-gradient(135deg,#1a0533,#0d1a4a,#0a0e1a); border:1px solid rgba(120,80,255,0.5); color:#fff; font-weight:800; font-size:1rem; font-style:italic; letter-spacing:0.04em; cursor:pointer; font-family:inherit; text-shadow:0 0 10px rgba(255,255,255,0.5); animation:button-glow 3s ease-in-out infinite; }
  .glow-btn.secondary { background:transparent; border:1px solid rgba(255,255,255,0.15); color:rgba(255,255,255,0.7); font-style:normal; text-shadow:none; animation:none; }
  .glow-btn.secondary:hover { border-color:rgba(255,255,255,0.4); color:#fff; }
  .button-container { position:relative; display:inline-block; }
  .corner { position:absolute; width:14px; height:14px; border:2px solid rgba(255,255,255,0.5); box-shadow:0 0 12px rgba(120,80,255,0.35); }
  .corner.tl { top:-6px; left:-6px; border-right:none; border-bottom:none; }
  .corner.tr { top:-6px; right:-6px; border-left:none; border-bottom:none; }
  .corner.bl { bottom:-6px; left:-6px; border-right:none; border-top:none; }
  .corner.br { bottom:-6px; right:-6px; border-left:none; border-top:none; }
  .button-inner-border { border-radius:16px; padding:3px; background:linear-gradient(135deg,rgba(255,255,255,0.3),rgba(120,80,255,0.4),rgba(255,50,180,0.3)); }
  .advertise-button { background:linear-gradient(135deg,#1a0533,#0d1a4a,#0a0e1a); border-radius:14px; font-weight:800; letter-spacing:0.04em; color:#fff; text-shadow:0 0 10px rgba(255,255,255,0.5),0 0 20px rgba(100,200,255,0.3); font-style:italic; padding:var(--btn-pad,12px 32px); font-size:var(--btn-size,1rem); animation:button-glow 3s ease-in-out infinite; border:none; cursor:pointer; width:100%; }
  @keyframes button-glow { 0%{box-shadow:0 0 12px rgba(99,102,241,0.35)} 50%{box-shadow:0 0 24px rgba(236,72,153,0.5)} 100%{box-shadow:0 0 12px rgba(99,102,241,0.35)} }
`;

interface HuntParticipant {
  name: string; totalPoints: number; totalScans: number;
  uniqueBusinesses: number; tier: string; rank?: number;
}

interface HuntPrize {
  id: string; name: string; description: string; tier: string;
  pointsRequired: number; prizeValue: string;
  totalAvailable?: number; totalClaimed: number;
}

interface UserProgress {
  name: string; email: string; totalPoints: number; totalScans: number;
  uniqueBusinesses: number; tier: string; nextTierPoints: number;
  rank: number; xpTotal: number; level: number;
  currentStreak: number; longestStreak: number;
  stampBoard: { filled: number; total: number; completedCount: number; boardNumber: number };
  dailyMissions: Array<{
    code: string; title: string; description: string;
    progress: number; goal: number; completed: boolean;
    rewardPoints: number; rewardXp: number;
  }>;
}

function tierInfo(tier: string) {
  switch (tier) {
    case "platinum": return { label: "Platinum Explorer", color: "#E5E4E2", nextPts: 1000 };
    case "gold":     return { label: "Gold Explorer",     color: "#FFD700", nextPts: 500 };
    case "silver":   return { label: "Silver Explorer",   color: "#C0C0C0", nextPts: 250 };
    case "bronze":   return { label: "Bronze Explorer",   color: "#CD7F32", nextPts: 0 };
    default:         return { label: "Explorer",          color: "#708bfc", nextPts: 0 };
  }
}

function tierEmoji(tier: string) {
  switch (tier) {
    case "platinum": return "💎";
    case "gold":     return "🏆";
    case "silver":   return "🥈";
    case "bronze":   return "🎖️";
    default:         return "🎯";
  }
}

function missionAccent(idx: number) {
  return ["#10b981","#a855f7","#facc15","#3b82f6","#f97316"][idx % 5];
}

function tierGradient(tier: string) {
  switch (tier) {
    case "platinum": return "linear-gradient(135deg,#3d3d3d,#b0aeb0,#e5e4e2)";
    case "gold":     return "linear-gradient(135deg,#3d2a00,#b8860b,#ffd700)";
    case "silver":   return "linear-gradient(135deg,#1a1a1a,#707070,#c0c0c0)";
    case "bronze":   return "linear-gradient(135deg,#2a1200,#7d4a1a,#cd7f32)";
    default:         return "linear-gradient(135deg,#0d1a4a,#1a0533,#3b1f6b)";
  }
}

function AccentBtn({ children, onClick, disabled, pad = "12px 32px", size = "0.95rem", fullWidth = false }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean;
  pad?: string; size?: string; fullWidth?: boolean;
}) {
  return (
    <div
      className="button-container"
      style={{ "--btn-pad": pad, "--btn-size": size, display: fullWidth ? "block" : "inline-block", width: fullWidth ? "100%" : undefined } as React.CSSProperties}
    >
      <span className="corner tl" /><span className="corner tr" />
      <span className="corner bl" /><span className="corner br" />
      <div className="button-inner-border">
        <button
          className="advertise-button"
          onClick={onClick}
          disabled={disabled}
          style={{ opacity: disabled ? 0.5 : 1, cursor: disabled ? "not-allowed" : "pointer", width: fullWidth ? "100%" : undefined }}
        >{children}</button>
      </div>
    </div>
  );
}

export default function ScavengerHuntPage() {
  const queryClient = useQueryClient();
  const storedEmail = typeof window !== "undefined" ? localStorage.getItem("hunt_email") : null;
  const { subscribe, isSubscribed, isSupported } = usePushNotifications();

  const [tab, setTab] = useState<"join" | "joined">(storedEmail ? "joined" : "join");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const [scanReward, setScanReward] = useState<any>(null);
  const [showPushBanner, setShowPushBanner] = useState(false);
  const [pushSubscribing, setPushSubscribing] = useState(false);

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = HUNT_CSS;
    document.head.appendChild(el);
    return () => { try { document.head.removeChild(el); } catch {} };
  }, []);

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<HuntParticipant[]>({
    queryKey: ["hunt-leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/public/hunt/leaderboard");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: prizes } = useQuery<HuntPrize[]>({
    queryKey: ["hunt-prizes"],
    queryFn: async () => {
      const res = await fetch("/api/public/hunt/prizes");
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: userProgress } = useQuery<UserProgress>({
    queryKey: ["hunt-progress", storedEmail],
    queryFn: async () => {
      const res = await fetch(`/api/public/hunt/progress?email=${storedEmail}`);
      if (!res.ok) throw new Error("Not found");
      return res.json();
    },
    enabled: !!storedEmail,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/public/hunt/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      if (!res.ok) throw new Error("Failed to join");
      return res.json();
    },
    onSuccess: () => {
      if (typeof window !== "undefined") localStorage.setItem("hunt_email", email);
      setTab("joined");
      queryClient.invalidateQueries({ queryKey: ["hunt-progress"] });
      queryClient.invalidateQueries({ queryKey: ["hunt-leaderboard"] });
      if (isSupported && !isSubscribed) setShowPushBanner(true);
    },
  });

  const scanMutation = useMutation({
    mutationFn: async (payload: { email: string; campaignId: string }) => {
      const res = await fetch("/api/public/hunt/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) throw new Error(data?.message || "Scan failed");
      return data;
    },
    onSuccess: (data) => {
      setScanReward(data.reward);
      setRewardModalOpen(true);
      queryClient.invalidateQueries({ queryKey: ["hunt-progress"] });
      queryClient.invalidateQueries({ queryKey: ["hunt-leaderboard"] });
    },
  });

  const leaderRowClass = (i: number) =>
    i === 0 ? "leader-row top1" : i === 1 ? "leader-row top2" : i === 2 ? "leader-row top3" : "leader-row";

  const leaderBadge = (i: number, rank?: number) => {
    if (i === 0) return { bg: "rgba(251,191,36,0.2)", color: "#FCD34D", label: "🥇" };
    if (i === 1) return { bg: "rgba(229,231,235,0.2)", color: "#E5E7EB", label: "🥈" };
    if (i === 2) return { bg: "rgba(205,127,50,0.2)", color: "#CD7F32", label: "🥉" };
    return { bg: "rgba(255,255,255,0.05)", color: "#fefefd", label: String(rank ?? i + 1) };
  };

  const placeholderPrizes: HuntPrize[] = [
    { id: "ph1", name: "VIP Coffee Pass", description: "Unlimited brew upgrades for a week at any partner café.", tier: "gold", pointsRequired: 500, prizeValue: "$25", totalClaimed: 0 },
    { id: "ph2", name: "City Ride Credit", description: "$10 off e-bike or scooter rentals around the city.", tier: "silver", pointsRequired: 250, prizeValue: "$10", totalClaimed: 0 },
    { id: "ph3", name: "Street Food Duo", description: "Two free signature tacos from local food trucks.", tier: "bronze", pointsRequired: 150, prizeValue: "$12", totalClaimed: 0 },
  ];
  const displayPrizes = prizes && prizes.length > 0 ? prizes : placeholderPrizes;

  return (
    <div className="hunt-page">

      {/* HERO */}
      <section style={{ position:"relative", overflow:"hidden", backgroundImage:"url('https://replicate.delivery/xezq/UBFQSIraf22dKypQkgVDS1D00NqJoGckjkIMuvY1XnGA8BMLA/out.png')", backgroundSize:"cover", backgroundPosition:"center" }}>
        <div className="absolute inset-0" style={{ background:"linear-gradient(to bottom,rgba(10,14,26,0.6),rgba(10,14,26,0.4),#0a0e1a)" }} />
        <div className="relative max-w-6xl mx-auto px-4 py-20 text-center">
          <div style={{ display:"inline-flex", alignItems:"center", gap:8, fontSize:"0.75rem", textTransform:"uppercase", letterSpacing:"0.3em", color:"rgba(255,255,255,0.5)", marginBottom:16 }}>
            FlyerFi Hunt Mode
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4">🎯 The Great Business Hunt</h1>
          <p className="text-xl md:text-2xl mb-2" style={{ color:"#eeabf9" }}>Discover Local Businesses. Earn Points. Win Prizes!</p>
          <p className="text-lg" style={{ color:"rgba(255,255,255,0.7)" }}>Scan QR codes on flyers to collect points and climb the leaderboard</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button className="glow-btn" data-testid="hero-start-hunting"
              onClick={() => document.getElementById("hunt-join")?.scrollIntoView({ behavior:"smooth" })}>
              Start Hunting
            </button>
            <button className="glow-btn secondary" data-testid="hero-view-leaderboard"
              onClick={() => document.getElementById("hunt-leaderboard")?.scrollIntoView({ behavior:"smooth" })}>
              View Leaderboard
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">

        {/* PUSH BANNER */}
        {showPushBanner && (
          <div data-testid="banner-push-hunt" style={{ display:"flex", alignItems:"center", gap:12, padding:"14px 16px", borderRadius:16, background:"rgba(168,85,247,0.12)", border:"0.5px solid rgba(168,85,247,0.35)", backdropFilter:"blur(10px)" }}>
            <span style={{ fontSize:20, flexShrink:0 }}>🎉</span>
            <p style={{ flex:1, fontSize:13, fontWeight:600, color:"rgba(255,255,255,0.85)", lineHeight:1.4 }}>Get notified about bonus coin events!</p>
            <button data-testid="button-push-enable-hunt" disabled={pushSubscribing}
              onClick={async () => { setPushSubscribing(true); await subscribe("resident"); setPushSubscribing(false); setShowPushBanner(false); }}
              style={{ padding:"7px 14px", borderRadius:10, background:"linear-gradient(135deg,#a855f7,#7c3aed)", border:"none", color:"#fff", fontSize:12, fontWeight:700, cursor:pushSubscribing?"not-allowed":"pointer", opacity:pushSubscribing?0.6:1, flexShrink:0, whiteSpace:"nowrap" }}>
              {pushSubscribing ? "…" : "Enable"}
            </button>
            <button data-testid="button-push-dismiss-hunt" aria-label="Dismiss"
              onClick={() => setShowPushBanner(false)}
              style={{ background:"none", border:"none", color:"rgba(255,255,255,0.35)", fontSize:18, cursor:"pointer", padding:0, lineHeight:1, flexShrink:0 }}>
              ×
            </button>
          </div>
        )}

        {/* TAB HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="pill">Scavenger Hunt HQ</p>
            <h2 className="section-title mt-2">Your mission control center</h2>
          </div>
          <div className="flex items-center gap-2 rounded-full p-1" style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)" }}>
            <button data-testid="tab-join" className={"tab-button" + (tab === "join" ? " active" : "")} onClick={() => setTab("join")}>Join</button>
            <button data-testid="tab-joined" className={"tab-button" + (tab === "joined" ? " active" : "")} onClick={() => setTab("joined")}>Joined</button>
          </div>
        </div>

        {/* JOIN / PROGRESS */}
        <div id="hunt-join">
          {tab === "join" && (
            <section className="glass-card">
              <div className="p-6 md:p-8">
                <h3 className="text-2xl font-bold mb-2">Join the Hunt</h3>
                <p className="mb-6" style={{ color:"rgba(255,255,255,0.7)" }}>Enter your details to start earning points. You'll get a unique tracker that works across all participating businesses.</p>
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm mb-2" style={{ color:"#fefefd" }}>Your Name</label>
                    <input className="hunt-input" type="text" placeholder="John Doe" value={name} onChange={e => setName(e.target.value)} data-testid="input-hunt-name" />
                  </div>
                  <div>
                    <label className="block text-sm mb-2" style={{ color:"#fefefd" }}>Email Address</label>
                    <input className="hunt-input" type="email" placeholder="john@example.com" value={email} onChange={e => setEmail(e.target.value)} data-testid="input-hunt-email" />
                  </div>
                </div>
                <div className="mt-6">
                  <AccentBtn fullWidth pad="12px 32px" size="0.95rem"
                    onClick={() => joinMutation.mutate()}
                    disabled={!name || !email || joinMutation.isPending}>
                    {joinMutation.isPending ? "Joining..." : "Start Hunting! 🎯"}
                  </AccentBtn>
                </div>
              </div>
            </section>
          )}

          {tab === "joined" && userProgress && (
            <>
              <section className="glass-card">
                <div className="p-6 md:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-2xl font-bold">Welcome back, {userProgress.name}</h3>
                      <p style={{ color:"rgba(255,255,255,0.6)" }}>{tierInfo(userProgress.tier).label} • {userProgress.currentStreak}-day scan streak</p>
                    </div>
                    <AccentBtn pad="10px 28px" size="0.9rem" onClick={() => setRewardModalOpen(true)}>Preview Reward</AccentBtn>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
                    <div className="text-center">
                      <div className="inline-flex p-4 rounded-full mb-3" style={{ background: tierInfo(userProgress.tier).color + "33" }}>
                        <span className="text-2xl">{tierEmoji(userProgress.tier)}</span>
                      </div>
                      <p className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Your Tier</p>
                      <p className="text-xl font-bold" style={{ color:tierInfo(userProgress.tier).color }}>{tierInfo(userProgress.tier).label}</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl mb-3">👑</div>
                      <p className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Your Rank</p>
                      <p className="text-3xl font-bold">#{userProgress.rank}</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl mb-3">⚡</div>
                      <p className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Total Points</p>
                      <p className="text-3xl font-bold">{userProgress.totalPoints}</p>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl mb-3">📍</div>
                      <p className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Businesses Found</p>
                      <p className="text-3xl font-bold">{userProgress.uniqueBusinesses}</p>
                    </div>
                  </div>
                  <div className="mt-6 pt-6 border-t" style={{ borderColor:"rgba(255,255,255,0.1)" }}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm" style={{ color:"rgba(255,255,255,0.7)" }}>
                        {userProgress.tier === "platinum" ? "Max tier reached!" : `Progress to ${userProgress.tier === "bronze" ? "Silver" : userProgress.tier === "silver" ? "Gold" : "Platinum"} Explorer`}
                      </p>
                      <p className="text-sm font-medium">{userProgress.totalPoints} / {userProgress.nextTierPoints} points</p>
                    </div>
                    <div className="h-3 rounded-full overflow-hidden" style={{ background:"rgba(255,255,255,0.1)" }}>
                      <div className="h-full rounded-full" style={{ width:`${userProgress.nextTierPoints > 0 ? Math.min((userProgress.totalPoints / userProgress.nextTierPoints) * 100, 100) : 100}%`, background:"linear-gradient(to right,#3b82f6,#a855f7)" }} />
                    </div>
                  </div>
                </div>
              </section>

              <section className="glass-card mt-6">
                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl" style={{ background:"rgba(99,102,241,0.2)" }}>⭐</div>
                    <div><p className="text-xs uppercase" style={{ color:"rgba(255,255,255,0.4)" }}>Level</p><p className="text-2xl font-bold">{userProgress.level}</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl" style={{ background:"rgba(16,185,129,0.2)" }}>🔥</div>
                    <div><p className="text-xs uppercase" style={{ color:"rgba(255,255,255,0.4)" }}>Streak</p><p className="text-2xl font-bold">{userProgress.currentStreak} days</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl" style={{ background:"rgba(245,158,11,0.2)" }}>⚡</div>
                    <div><p className="text-xs uppercase" style={{ color:"rgba(255,255,255,0.4)" }}>XP Total</p><p className="text-2xl font-bold">{userProgress.xpTotal.toLocaleString()}</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl" style={{ background:"rgba(59,130,246,0.2)" }}>🪙</div>
                    <div><p className="text-xs uppercase" style={{ color:"rgba(255,255,255,0.4)" }}>Points</p><p className="text-2xl font-bold">{userProgress.totalPoints}</p></div>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === "joined" && !userProgress && (
            <div className="glass-card p-8 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-4" />
              <p style={{ color:"rgba(255,255,255,0.6)" }}>Loading your progress...</p>
            </div>
          )}
        </div>

        {/* STAMP BOARD + DAILY MISSIONS */}
        {tab === "joined" && userProgress && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="glass-card p-6 md:p-8">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-bold">Stamp Board</h3>
                <span className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Board {userProgress.stampBoard.boardNumber} • {userProgress.stampBoard.filled}/{userProgress.stampBoard.total} filled</span>
              </div>
              <p className="text-sm mb-5" style={{ color:"rgba(255,255,255,0.5)" }}>Scan a business QR to earn a stamp. Complete the board to unlock a prize.</p>
              <div className="grid grid-cols-4 gap-3 mb-6">
                {Array.from({ length: userProgress.stampBoard.total }).map((_, i) => (
                  <div key={i} className={"stamp" + (i < userProgress.stampBoard.filled ? " filled" : "")}>
                    {i < userProgress.stampBoard.filled ? "✓" : i + 1}
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <p style={{ color:"rgba(255,255,255,0.7)" }}>Completed boards</p>
                <p className="text-lg font-semibold">{userProgress.stampBoard.completedCount}</p>
              </div>
            </div>

            <div className="glass-card p-6 md:p-8">
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-xl font-bold">Daily Missions</h3>
                <span className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>Resets daily</span>
              </div>
              <p className="text-sm mb-5" style={{ color:"rgba(255,255,255,0.5)" }}>Complete today's missions for bonus XP.</p>
              <div className="space-y-4">
                {(userProgress.dailyMissions.length > 0 ? userProgress.dailyMissions : [
                  { code:"first-scan", title:"First Scan", description:"Scan any business QR today", progress:0, goal:1, completed:false, rewardPoints:10, rewardXp:25 }
                ]).map((m, i) => {
                  const accent = missionAccent(i);
                  const pct = m.goal > 0 ? Math.min((m.progress / m.goal) * 100, 100) : 0;
                  return (
                    <div key={m.code} className="mission-card">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-semibold">{m.title}</p>
                          <p className="text-sm" style={{ color:"rgba(255,255,255,0.6)" }}>{m.description}</p>
                        </div>
                        <span className="text-xs font-semibold" style={{ color:accent }}>+{m.rewardXp} XP</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ background:"rgba(255,255,255,0.1)" }}>
                        <div className="h-full rounded-full" style={{ width:`${pct}%`, background:accent }} />
                      </div>
                      {m.completed && <p className="text-xs mt-2" style={{ color:"#10b981" }}>Completed</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* HOW IT WORKS */}
        <section className="glass-card">
          <div className="p-6 md:p-8">
            <h3 className="text-xl font-bold mb-1">How It Works</h3>
            <p className="text-sm mb-6" style={{ color:"rgba(255,255,255,0.5)" }}>Here's how the hunt works</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl" style={{ background:"rgba(59,130,246,0.1)" }}>📱</div>
                <h4 className="text-lg font-bold mb-2">1. Scan QR Codes</h4>
                <p style={{ color:"rgba(255,255,255,0.6)" }}>Find FlyerFi flyers around town and scan the QR codes.</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl" style={{ background:"rgba(245,158,11,0.1)" }}>⚡</div>
                <h4 className="text-lg font-bold mb-2">2. Earn Points</h4>
                <p style={{ color:"rgba(255,255,255,0.6)" }}>Get 10 points per scan + bonus points for streaks and milestones.</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full flex items-center justify-center text-2xl" style={{ background:"rgba(16,185,129,0.1)" }}>🎁</div>
                <h4 className="text-lg font-bold mb-2">3. Win Prizes</h4>
                <p style={{ color:"rgba(255,255,255,0.6)" }}>Redeem points for discounts, freebies, and exclusive rewards.</p>
              </div>
            </div>
          </div>
        </section>

        {/* LEADERBOARD */}
        <section className="glass-card" id="hunt-leaderboard">
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold">🏆 Top Hunters</h3>
              <span className="text-sm" style={{ color:"rgba(255,255,255,0.5)" }}>Updated live</span>
            </div>
            {leaderboardLoading ? (
              <div className="flex items-center justify-center h-32"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" /></div>
            ) : !leaderboard || leaderboard.length === 0 ? (
              <p className="text-center py-8" style={{ color:"rgba(255,255,255,0.5)" }}>No participants yet. Be the first!</p>
            ) : (
              <div className="space-y-3">
                {leaderboard.slice(0, 10).map((p, i) => {
                  const badge = leaderBadge(i, p.rank);
                  const ti = tierInfo(p.tier);
                  return (
                    <div key={i} className={leaderRowClass(i) + " flex items-center justify-between"}>
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg" style={{ background:badge.bg, color:badge.color }}>{badge.label}</div>
                        <div>
                          <p className="font-bold">{p.name}</p>
                          <div className="flex items-center gap-3 text-sm mt-1">
                            <span style={{ color:ti.color }}>{ti.label}</span>
                            <span style={{ color:"rgba(255,255,255,0.5)" }}>{p.uniqueBusinesses} businesses</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-2xl" style={{ color:"#F59E0B" }}>{p.totalPoints}</p>
                        <p className="text-xs" style={{ color:"rgba(255,255,255,0.5)" }}>points</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* PRIZES — always visible */}
        <section className="glass-card">
          <div className="p-6 md:p-8">
            <h3 className="text-xl font-bold mb-6">🎁 Available Prizes</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayPrizes.map((prize) => {
                const ti = tierInfo(prize.tier);
                const canRedeem = userProgress && userProgress.totalPoints >= prize.pointsRequired;
                const isAvailable = !prize.totalAvailable || prize.totalClaimed < prize.totalAvailable;
                const remaining = prize.totalAvailable ? prize.totalAvailable - prize.totalClaimed : null;
                return (
                  <div key={prize.id} className="prize-card" style={{ borderColor:`${ti.color}4d`, opacity:isAvailable?1:0.5 }}>
                    <div style={{ position:"relative" }}>
                      <div style={{ height:180, background:tierGradient(prize.tier), display:"flex", alignItems:"center", justifyContent:"center", position:"relative" }}>
                        <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.35)" }} />
                        <p style={{ position:"relative", fontSize:"1.4rem", fontWeight:800, color:"#fff", textAlign:"center", padding:"0 16px", textShadow:"0 2px 8px rgba(0,0,0,0.6)", fontFamily:"'Space Grotesk',sans-serif" }}>{prize.name}</p>
                      </div>
                      <div style={{ position:"absolute", inset:0, background:"linear-gradient(to top,#0a0e1a 0%,transparent 60%)" }} />
                      <div style={{ position:"absolute", top:12, right:12, padding:"6px 12px", borderRadius:999, fontSize:"0.75rem", fontWeight:700, background:"rgba(0,0,0,0.6)", backdropFilter:"blur(8px)", color:ti.color, border:`1px solid ${ti.color}4d` }}>
                        🪙 {prize.pointsRequired} pts
                      </div>
                    </div>
                    <div className="prize-body">
                      <h4 className="font-bold text-lg mb-1">{prize.name}</h4>
                      <p className="text-sm mb-3" style={{ color:"rgba(255,255,255,0.6)" }}>{prize.description}</p>
                      <div className="flex items-center justify-between mb-4">
                        <p className="text-xl font-bold" style={{ color:"#34d399" }}>{prize.prizeValue} <span className="text-sm font-normal" style={{ color:"rgba(255,255,255,0.4)" }}>value</span></p>
                        {remaining !== null && <div className="text-xs" style={{ color:"rgba(255,255,255,0.4)" }}>⏱ {remaining} left</div>}
                      </div>
                      {!isAvailable ? (
                        <p className="text-xs text-center" style={{ color:"#f87171" }}>Sold Out</p>
                      ) : canRedeem ? (
                        <AccentBtn fullWidth pad="10px 16px" size="0.85rem" onClick={() => {}}>Redeem Now</AccentBtn>
                      ) : (
                        <div className="w-full py-3 rounded-xl text-center" style={{ border:"1px solid rgba(255,255,255,0.1)" }}>
                          <p className="text-sm" style={{ color:"rgba(255,255,255,0.5)" }}>🔒 Need {prize.pointsRequired - (userProgress?.totalPoints || 0)} more points</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

      </div>

      {/* REWARD MODAL */}
      {rewardModalOpen && (
        <div className="fixed inset-0 flex items-center justify-center modal-backdrop z-50"
          onClick={e => { if (e.target === e.currentTarget) setRewardModalOpen(false); }}>
          <div className="glass-card w-full max-w-md p-6 text-center mx-4">
            <div className="text-5xl mb-4">🎉</div>
            <h3 className="text-2xl font-bold mb-2" style={{ color:"#34d399" }}>Reward Unlocked!</h3>
            <p className="mb-4" style={{ color:"rgba(255,255,255,0.7)" }}>{scanReward?.message ?? "You scanned a flyer. Enjoy your bonus reward!"}</p>
            {scanReward?.code && (
              <>
                <div className="rounded-xl py-3 mb-4 text-lg font-mono tracking-widest" style={{ background:"rgba(59,130,246,0.1)", border:"1px solid rgba(96,165,250,0.4)", color:"#93c5fd" }}>{scanReward.code}</div>
                <p className="text-sm mb-6" style={{ color:"rgba(255,255,255,0.6)" }}>Show this code to redeem · Expires in 24h</p>
              </>
            )}
            <button onClick={() => setRewardModalOpen(false)} className="w-full py-3 rounded-xl font-semibold transition"
              style={{ background:"linear-gradient(to right,#3b82f6,#a855f7)", cursor:"pointer", border:"none", color:"#fff" }}>
              Awesome!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
