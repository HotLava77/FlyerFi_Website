import { useState, useEffect, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

const HUNT_CSS = `
  :root { --bg: #070a1a; --card: rgba(15,23,42,0.6); --border: rgba(255,255,255,0.08); }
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
  .prize-img { width:100%; height:180px; object-fit:cover; display:block; }
  .prize-body { padding:20px; }
  .hunt-input { width:100%; background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:12px; padding:12px 16px; color:#ffffff; font-size:0.95rem; outline:none; transition:border-color 0.2s, box-shadow 0.2s; box-sizing:border-box; }
  .hunt-input:focus { border-color:rgba(59,130,246,0.5); box-shadow:0 0 0 1px rgba(59,130,246,0.3); }
  .hunt-input::placeholder { color:rgba(255,255,255,0.35); }
  .section-title { color:#fefefd; font-size:1.5rem; font-weight:800; }
  .glow-btn { display:inline-block; padding:13px 36px; border-radius:14px; background:linear-gradient(135deg,#1a0533,#0d1a4a,#0a0e1a); border:1px solid rgba(120,80,255,0.5); color:#fff; font-weight:800; font-size:1rem; font-style:italic; letter-spacing:0.04em; cursor:pointer; font-family:inherit; text-shadow:0 0 10px rgba(255,255,255,0.5); animation:button-glow 3s ease-in-out infinite; white-space:nowrap; }
  .glow-btn.secondary { background:transparent; border:1px solid rgba(255,255,255,0.15); color:rgba(255,255,255,0.7); font-style:normal; text-shadow:none; animation:none; }
  .glow-btn.secondary:hover { border-color:rgba(255,255,255,0.4); color:#fff; }
  .button-container { position:relative; display:inline-block; }
  .corner { position:absolute; width:14px; height:14px; border:2px solid rgba(255,255,255,0.5); box-shadow:0 0 12px rgba(120,80,255,0.35); }
  .corner.tl { top:-6px; left:-6px; border-right:none; border-bottom:none; }
  .corner.tr { top:-6px; right:-6px; border-left:none; border-bottom:none; }
  .corner.bl { bottom:-6px; left:-6px; border-right:none; border-top:none; }
  .corner.br { bottom:-6px; right:-6px; border-left:none; border-top:none; }
  .button-inner-border { border-radius:16px; padding:3px; background:linear-gradient(135deg,rgba(255,255,255,0.3),rgba(120,80,255,0.4),rgba(255,50,180,0.3)); }
  .advertise-button { background:linear-gradient(135deg,#1a0533,#0d1a4a,#0a0e1a); border-radius:14px; font-weight:800; letter-spacing:0.04em; color:#fff; text-shadow:0 0 10px rgba(255,255,255,0.5),0 0 20px rgba(100,200,255,0.3); font-style:italic; padding:var(--btn-pad,12px 32px); font-size:var(--btn-size,1rem); animation:button-glow 3s ease-in-out infinite; border:none; cursor:pointer; font-family:inherit; }
  .advertise-button:disabled { opacity:0.5; cursor:not-allowed; animation:none; }
  @keyframes button-glow { 0%{box-shadow:0 0 12px rgba(99,102,241,0.35)} 50%{box-shadow:0 0 24px rgba(236,72,153,0.5)} 100%{box-shadow:0 0 12px rgba(99,102,241,0.35)} }
  @keyframes spin { to { transform:rotate(360deg); } }
`;

interface HuntParticipant {
  name: string;
  totalPoints: number;
  totalScans: number;
  uniqueBusinesses: number;
  tier: string;
  rank?: number;
}

interface HuntPrize {
  id: string;
  name: string;
  description: string;
  tier: string;
  pointsRequired: number;
  prizeValue: string;
  totalAvailable?: number;
  totalClaimed: number;
  imageUrl?: string;
}

interface UserProgress {
  name: string;
  email: string;
  totalPoints: number;
  totalScans: number;
  uniqueBusinesses: number;
  tier: string;
  nextTierPoints: number;
  rank: number;
  xpTotal: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  stampBoard: {
    filled: number;
    total: number;
    completedCount: number;
    boardNumber: number;
  };
  dailyMissions: Array<{
    code: string;
    title: string;
    description: string;
    progress: number;
    goal: number;
    completed: boolean;
    rewardPoints: number;
    rewardXp: number;
  }>;
}

function tierInfo(tier: string) {
  switch (tier) {
    case "platinum":
      return { label: "Platinum Explorer", color: "#E5E4E2", nextPts: 1000 };
    case "gold":
      return { label: "Gold Explorer", color: "#FFD700", nextPts: 500 };
    case "silver":
      return { label: "Silver Explorer", color: "#C0C0C0", nextPts: 250 };
    case "bronze":
      return { label: "Bronze Explorer", color: "#CD7F32", nextPts: 100 };
    default:
      return { label: "Explorer", color: "#708bfc", nextPts: 50 };
  }
}

function tierEmoji(tier: string) {
  switch (tier) {
    case "platinum":
      return "💎";
    case "gold":
      return "🏆";
    case "silver":
      return "🥈";
    case "bronze":
      return "🎖️";
    default:
      return "🎯";
  }
}

function missionAccent(idx: number) {
  return ["#10b981", "#a855f7", "#facc15", "#3b82f6", "#f97316"][idx % 5];
}

/** Corner-accent button — join form CTA and Preview Reward ONLY. Auto-width. */
function AccentBtn({
  children,
  onClick,
  disabled,
  pad = "12px 32px",
  size = "0.95rem",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  pad?: string;
  size?: string;
}) {
  return (
    <div
      className="button-container"
      style={{ "--btn-pad": pad, "--btn-size": size } as React.CSSProperties}
    >
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />
      <div className="button-inner-border">
        <button
          className="advertise-button"
          onClick={onClick}
          disabled={disabled}
        >
          {children}
        </button>
      </div>
    </div>
  );
}

export default function ScavengerHuntPage() {
  const queryClient = useQueryClient();
  const storedEmail =
    typeof window !== "undefined" ? localStorage.getItem("hunt_email") : null;
  const { subscribe, isSubscribed, isSupported } = usePushNotifications();

  const [tab, setTab] = useState<"join" | "joined">(
    storedEmail ? "joined" : "join",
  );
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
    return () => {
      try {
        document.head.removeChild(el);
      } catch {}
    };
  }, []);

  const { data: leaderboard, isLoading: leaderboardLoading } = useQuery<
    HuntParticipant[]
  >({
    queryKey: ["hunt-leaderboard"],
    queryFn: async () => {
      const r = await fetch("/api/public/hunt/leaderboard");
      if (!r.ok) return [];
      return r.json();
    },
  });

  const { data: prizes } = useQuery<HuntPrize[]>({
    queryKey: ["hunt-prizes"],
    queryFn: async () => {
      const r = await fetch("/api/public/hunt/prizes");
      if (!r.ok) return [];
      return r.json();
    },
  });

  const { data: userProgress } = useQuery<UserProgress>({
    queryKey: ["hunt-progress", storedEmail],
    queryFn: async () => {
      const r = await fetch(`/api/public/hunt/progress?email=${storedEmail}`);
      if (!r.ok) throw new Error("Not found");
      return r.json();
    },
    enabled: !!storedEmail,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/public/hunt/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      if (!r.ok) throw new Error("Failed to join");
      return r.json();
    },
    onSuccess: () => {
      if (typeof window !== "undefined")
        localStorage.setItem("hunt_email", email);
      setTab("joined");
      queryClient.invalidateQueries({ queryKey: ["hunt-progress"] });
      queryClient.invalidateQueries({ queryKey: ["hunt-leaderboard"] });
      if (isSupported && !isSubscribed) setShowPushBanner(true);
    },
  });

  const scanMutation = useMutation({
    mutationFn: async (payload: { email: string; campaignId: string }) => {
      const r = await fetch("/api/public/hunt/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok || !data?.success)
        throw new Error(data?.message || "Scan failed");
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
    i === 0
      ? "leader-row top1"
      : i === 1
        ? "leader-row top2"
        : i === 2
          ? "leader-row top3"
          : "leader-row";

  const leaderBadge = (i: number, rank?: number) => {
    if (i === 0)
      return { bg: "rgba(251,191,36,0.2)", color: "#FCD34D", label: "🥇" };
    if (i === 1)
      return { bg: "rgba(229,231,235,0.2)", color: "#E5E7EB", label: "🥈" };
    if (i === 2)
      return { bg: "rgba(205,127,50,0.2)", color: "#CD7F32", label: "🥉" };
    return {
      bg: "rgba(255,255,255,0.05)",
      color: "#fefefd",
      label: String(rank ?? i + 1),
    };
  };

  // Placeholder prizes with real images from screen-to-code mockup
  // When real prizes are added to DB, add imageUrl field to the prize record
  const placeholderPrizes: HuntPrize[] = [
    {
      id: "ph1",
      name: "VIP Coffee Pass",
      tier: "gold",
      pointsRequired: 500,
      prizeValue: "$25",
      totalClaimed: 0,
      description: "Unlimited brew upgrades for a week at any partner café.",
      imageUrl:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80", // coffee
    },
    {
      id: "ph2",
      name: "City Ride Credit",
      tier: "silver",
      pointsRequired: 250,
      prizeValue: "$10",
      totalClaimed: 0,
      description: "$10 off e-bike or scooter rentals around the city.",
      imageUrl:
        "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&q=80", // scooter
    },
    {
      id: "ph3",
      name: "Street Food Duo",
      tier: "bronze",
      pointsRequired: 150,
      prizeValue: "$12",
      totalClaimed: 0,
      description: "Two free signature tacos from local food trucks.",
      imageUrl:
        "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80", // tacos
    },
  ];
  const displayPrizes =
    prizes && prizes.length > 0 ? prizes : placeholderPrizes;

  return (
    <div className="hunt-page">
      <SiteNav />
      {/* ── HERO ── no corner accent buttons here */}
      <section
        style={{
          position: "relative",
          overflow: "hidden",
          minHeight: 500,
          paddingTop: 88,
          backgroundImage:
            "url('https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1600&q=80')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to bottom,rgba(10,14,26,0.6),rgba(10,14,26,0.4),#0a0e1a)",
          }}
        />
        <div
          style={{
            position: "relative",
            maxWidth: 960,
            margin: "0 auto",
            padding: "80px 24px 96px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: "0.7rem",
              textTransform: "uppercase",
              letterSpacing: "0.3em",
              color: "rgba(255,255,255,0.45)",
              marginBottom: 16,
            }}
          >
            FlyerFi Hunt Mode
          </div>
          <h1
            style={{
              fontSize: "clamp(2rem,5vw,3.5rem)",
              fontWeight: 900,
              marginBottom: 12,
              lineHeight: 1.1,
            }}
          >
            🎯 The Great Business Hunt
          </h1>
          <p style={{ fontSize: "1.2rem", color: "#eeabf9", marginBottom: 8 }}>
            Discover Local Businesses. Earn Points. Win Prizes!
          </p>
          <p
            style={{
              fontSize: "1rem",
              color: "rgba(255,255,255,0.65)",
              marginBottom: 40,
            }}
          >
            Scan QR codes on flyers to collect points and climb the leaderboard
          </p>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <button
              className="glow-btn"
              data-testid="hero-start-hunting"
              onClick={() =>
                document
                  .getElementById("hunt-join")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Start Hunting
            </button>
            <button
              className="glow-btn secondary"
              data-testid="hero-view-leaderboard"
              onClick={() =>
                document
                  .getElementById("hunt-leaderboard")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              View Leaderboard
            </button>
          </div>
        </div>
      </section>

      <div
        style={{
          maxWidth: 960,
          margin: "0 auto",
          padding: "40px 24px",
          display: "flex",
          flexDirection: "column",
          gap: 32,
        }}
      >
        {/* ── PUSH BANNER ── */}
        {showPushBanner && (
          <div
            data-testid="banner-push-hunt"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "14px 16px",
              borderRadius: 16,
              background: "rgba(168,85,247,0.12)",
              border: "0.5px solid rgba(168,85,247,0.35)",
              backdropFilter: "blur(10px)",
            }}
          >
            <span style={{ fontSize: 20, flexShrink: 0 }}>🎉</span>
            <p
              style={{
                flex: 1,
                fontSize: 13,
                fontWeight: 600,
                color: "rgba(255,255,255,0.85)",
                lineHeight: 1.4,
              }}
            >
              Get notified about bonus coin events!
            </p>
            <button
              data-testid="button-push-enable-hunt"
              disabled={pushSubscribing}
              onClick={async () => {
                setPushSubscribing(true);
                await subscribe("resident");
                setPushSubscribing(false);
                setShowPushBanner(false);
              }}
              style={{
                padding: "7px 14px",
                borderRadius: 10,
                background: "linear-gradient(135deg,#a855f7,#7c3aed)",
                border: "none",
                color: "#fff",
                fontSize: 12,
                fontWeight: 700,
                cursor: pushSubscribing ? "not-allowed" : "pointer",
                opacity: pushSubscribing ? 0.6 : 1,
                flexShrink: 0,
              }}
            >
              {pushSubscribing ? "…" : "Enable"}
            </button>
            <button
              data-testid="button-push-dismiss-hunt"
              aria-label="Dismiss"
              onClick={() => setShowPushBanner(false)}
              style={{
                background: "none",
                border: "none",
                color: "rgba(255,255,255,0.35)",
                fontSize: 20,
                cursor: "pointer",
                padding: 0,
                lineHeight: 1,
                flexShrink: 0,
              }}
            >
              ×
            </button>
          </div>
        )}

        {/* ── TAB HEADER ── */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div>
            <span className="pill">Scavenger Hunt HQ</span>
            <h2 className="section-title" style={{ marginTop: 8 }}>
              Your mission control center
            </h2>
          </div>
          <div
            style={{
              display: "flex",
              gap: 6,
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 999,
              padding: 4,
            }}
          >
            <button
              data-testid="tab-join"
              className={"tab-button" + (tab === "join" ? " active" : "")}
              onClick={() => setTab("join")}
            >
              Join
            </button>
            <button
              data-testid="tab-joined"
              className={"tab-button" + (tab === "joined" ? " active" : "")}
              onClick={() => setTab("joined")}
            >
              Joined
            </button>
          </div>
        </div>

        {/* ── JOIN / PROGRESS ── */}
        <div id="hunt-join">
          {tab === "join" && (
            <div className="glass-card" style={{ padding: "32px" }}>
              <h3
                style={{ fontSize: "1.4rem", fontWeight: 800, marginBottom: 8 }}
              >
                Join the Hunt
              </h3>
              <p style={{ color: "rgba(255,255,255,0.65)", marginBottom: 28 }}>
                Enter your details to start earning points. You'll get a unique
                tracker that works across all participating businesses.
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 20,
                  marginBottom: 28,
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.85rem",
                      marginBottom: 8,
                      color: "#fefefd",
                    }}
                  >
                    Your Name
                  </label>
                  <input
                    className="hunt-input"
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    data-testid="input-hunt-name"
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.85rem",
                      marginBottom: 8,
                      color: "#fefefd",
                    }}
                  >
                    Email Address
                  </label>
                  <input
                    className="hunt-input"
                    type="email"
                    placeholder="john@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-testid="input-hunt-email"
                  />
                </div>
              </div>
              {/* AccentBtn is auto-width — centered — NOT full width */}
              <div style={{ display: "flex", justifyContent: "center" }}>
                <AccentBtn
                  pad="13px 48px"
                  size="1rem"
                  onClick={() => joinMutation.mutate()}
                  disabled={!name || !email || joinMutation.isPending}
                >
                  {joinMutation.isPending ? "Joining..." : "Start Hunting! 🎯"}
                </AccentBtn>
              </div>
            </div>
          )}

          {tab === "joined" && userProgress && (
            <>
              <div
                className="glass-card"
                style={{ padding: "28px 32px", marginBottom: 20 }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: 16,
                    marginBottom: 28,
                  }}
                >
                  <div>
                    <h3
                      style={{
                        fontSize: "1.4rem",
                        fontWeight: 800,
                        marginBottom: 4,
                      }}
                    >
                      Welcome back, {userProgress.name}
                    </h3>
                    <p style={{ color: "rgba(255,255,255,0.55)" }}>
                      {tierInfo(userProgress.tier).label} •{" "}
                      {userProgress.currentStreak}-day scan streak
                    </p>
                  </div>
                  <AccentBtn
                    pad="10px 24px"
                    size="0.9rem"
                    onClick={() => setRewardModalOpen(true)}
                  >
                    Preview Reward
                  </AccentBtn>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4,1fr)",
                    gap: 20,
                    marginBottom: 28,
                  }}
                >
                  {[
                    {
                      icon: tierEmoji(userProgress.tier),
                      label: "Your Tier",
                      value: tierInfo(userProgress.tier).label,
                      color: tierInfo(userProgress.tier).color,
                    },
                    {
                      icon: "👑",
                      label: "Your Rank",
                      value:
                        userProgress.totalScans > 0
                          ? `#${userProgress.rank}`
                          : "—",
                      color: "#fefefd",
                    },
                    {
                      icon: "⚡",
                      label: "Total Points",
                      value: String(userProgress.totalPoints),
                      color: "#fefefd",
                    },
                    {
                      icon: "📍",
                      label: "Businesses Found",
                      value: String(userProgress.uniqueBusinesses),
                      color: "#fefefd",
                    },
                  ].map((s) => (
                    <div key={s.label} style={{ textAlign: "center" }}>
                      <div style={{ fontSize: "1.6rem", marginBottom: 8 }}>
                        {s.icon}
                      </div>
                      <p
                        style={{
                          fontSize: "0.72rem",
                          color: "rgba(255,255,255,0.45)",
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          marginBottom: 4,
                        }}
                      >
                        {s.label}
                      </p>
                      <p
                        style={{
                          fontSize: "1.3rem",
                          fontWeight: 800,
                          color: s.color,
                        }}
                      >
                        {s.value}
                      </p>
                    </div>
                  ))}
                </div>
                <div
                  style={{
                    borderTop: "1px solid rgba(255,255,255,0.08)",
                    paddingTop: 20,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 8,
                    }}
                  >
                    <p
                      style={{
                        fontSize: "0.85rem",
                        color: "rgba(255,255,255,0.65)",
                      }}
                    >
                      {userProgress.tier === "platinum"
                        ? "Max tier reached! 💎"
                        : `Progress to ${userProgress.tier === "bronze" ? "Silver" : userProgress.tier === "silver" ? "Gold" : "Platinum"} Explorer`}
                    </p>
                    <p style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                      {userProgress.totalPoints} /{" "}
                      {userProgress.nextTierPoints ||
                        tierInfo(userProgress.tier).nextPts}{" "}
                      points
                    </p>
                  </div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.08)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        borderRadius: 999,
                        background: "linear-gradient(to right,#3b82f6,#a855f7)",
                        transition: "width 1s ease",
                        width: `${Math.min((userProgress.totalPoints / (userProgress.nextTierPoints || tierInfo(userProgress.tier).nextPts || 1)) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="glass-card" style={{ padding: "20px 28px" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4,1fr)",
                    gap: 20,
                  }}
                >
                  {[
                    {
                      bg: "rgba(99,102,241,0.2)",
                      icon: "⭐",
                      label: "Level",
                      value: String(userProgress.level),
                    },
                    {
                      bg: "rgba(16,185,129,0.2)",
                      icon: "🔥",
                      label: "Streak",
                      value: `${userProgress.currentStreak} days`,
                    },
                    {
                      bg: "rgba(245,158,11,0.2)",
                      icon: "⚡",
                      label: "XP Total",
                      value: userProgress.xpTotal.toLocaleString(),
                    },
                    {
                      bg: "rgba(59,130,246,0.2)",
                      icon: "🪙",
                      label: "Points",
                      value: String(userProgress.totalPoints),
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      style={{ display: "flex", alignItems: "center", gap: 12 }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 14,
                          background: s.bg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "1.2rem",
                          flexShrink: 0,
                        }}
                      >
                        {s.icon}
                      </div>
                      <div>
                        <p
                          style={{
                            fontSize: "0.65rem",
                            textTransform: "uppercase",
                            letterSpacing: "0.1em",
                            color: "rgba(255,255,255,0.4)",
                            marginBottom: 2,
                          }}
                        >
                          {s.label}
                        </p>
                        <p style={{ fontSize: "1.2rem", fontWeight: 800 }}>
                          {s.value}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === "joined" && !userProgress && (
            <div
              className="glass-card"
              style={{ padding: 48, textAlign: "center" }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  border: "3px solid transparent",
                  borderTopColor: "#3b82f6",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                  margin: "0 auto 16px",
                }}
              />
              <p style={{ color: "rgba(255,255,255,0.55)" }}>
                Loading your progress...
              </p>
            </div>
          )}
        </div>

        {/* ── STAMP BOARD + DAILY MISSIONS ── */}
        {tab === "joined" && userProgress && (
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}
          >
            <div className="glass-card" style={{ padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 6,
                }}
              >
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>
                  Stamp Board
                </h3>
                <span
                  style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)" }}
                >
                  Board {userProgress.stampBoard.boardNumber} •{" "}
                  {userProgress.stampBoard.filled}/
                  {userProgress.stampBoard.total}
                </span>
              </div>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "rgba(255,255,255,0.45)",
                  marginBottom: 20,
                }}
              >
                Scan a business QR to earn a stamp. Complete the board to unlock
                a prize.
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4,1fr)",
                  gap: 10,
                  marginBottom: 20,
                }}
              >
                {Array.from({ length: userProgress.stampBoard.total }).map(
                  (_, i) => (
                    <div
                      key={i}
                      className={
                        "stamp" +
                        (i < userProgress.stampBoard.filled ? " filled" : "")
                      }
                    >
                      {i < userProgress.stampBoard.filled ? "✓" : i + 1}
                    </div>
                  ),
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  borderTop: "1px solid rgba(255,255,255,0.06)",
                  paddingTop: 16,
                }}
              >
                <p
                  style={{
                    fontSize: "0.85rem",
                    color: "rgba(255,255,255,0.6)",
                  }}
                >
                  Completed boards
                </p>
                <p style={{ fontWeight: 700 }}>
                  {userProgress.stampBoard.completedCount}
                </p>
              </div>
            </div>
            <div className="glass-card" style={{ padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 6,
                }}
              >
                <h3 style={{ fontSize: "1.1rem", fontWeight: 800 }}>
                  Daily Missions
                </h3>
                <span
                  style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.5)" }}
                >
                  Resets daily
                </span>
              </div>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "rgba(255,255,255,0.45)",
                  marginBottom: 20,
                }}
              >
                Complete today's missions for bonus XP.
              </p>
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                {(userProgress.dailyMissions.length > 0
                  ? userProgress.dailyMissions
                  : [
                      {
                        code: "first-scan",
                        title: "First Scan",
                        description: "Scan any business QR today",
                        progress: 0,
                        goal: 1,
                        completed: false,
                        rewardPoints: 10,
                        rewardXp: 25,
                      },
                    ]
                ).map((m, i) => {
                  const accent = missionAccent(i);
                  const pct =
                    m.goal > 0 ? Math.min((m.progress / m.goal) * 100, 100) : 0;
                  return (
                    <div key={m.code} className="mission-card">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: 8,
                        }}
                      >
                        <div>
                          <p style={{ fontWeight: 700, fontSize: "0.9rem" }}>
                            {m.title}
                          </p>
                          <p
                            style={{
                              fontSize: "0.78rem",
                              color: "rgba(255,255,255,0.55)",
                            }}
                          >
                            {m.description}
                          </p>
                        </div>
                        <span
                          style={{
                            fontSize: "0.78rem",
                            fontWeight: 700,
                            color: accent,
                            flexShrink: 0,
                          }}
                        >
                          +{m.rewardXp} XP
                        </span>
                      </div>
                      <div
                        style={{
                          height: 6,
                          borderRadius: 999,
                          background: "rgba(255,255,255,0.08)",
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            borderRadius: 999,
                            width: `${pct}%`,
                            background: accent,
                            transition: "width 0.8s ease",
                          }}
                        />
                      </div>
                      {m.completed && (
                        <p
                          style={{
                            fontSize: "0.75rem",
                            color: "#10b981",
                            marginTop: 6,
                          }}
                        >
                          ✓ Completed
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── HOW IT WORKS ── */}
        <div className="glass-card" style={{ padding: "32px" }}>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: 4 }}>
            How It Works
          </h3>
          <p
            style={{
              fontSize: "0.85rem",
              color: "rgba(255,255,255,0.45)",
              marginBottom: 28,
            }}
          >
            Here's how the hunt works
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 24,
            }}
          >
            {[
              {
                icon: "📱",
                bg: "rgba(59,130,246,0.12)",
                step: "1. Scan QR Codes",
                desc: "Find FlyerFi flyers around town and scan the QR codes.",
              },
              {
                icon: "⚡",
                bg: "rgba(245,158,11,0.12)",
                step: "2. Earn Points",
                desc: "Get 10 points per scan + bonus points for streaks and milestones.",
              },
              {
                icon: "🎁",
                bg: "rgba(16,185,129,0.12)",
                step: "3. Win Prizes",
                desc: "Redeem points for discounts, freebies, and exclusive rewards.",
              },
            ].map((s) => (
              <div key={s.step} style={{ textAlign: "center" }}>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    margin: "0 auto 16px",
                    borderRadius: "50%",
                    background: s.bg,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.6rem",
                  }}
                >
                  {s.icon}
                </div>
                <h4 style={{ fontWeight: 800, marginBottom: 8 }}>{s.step}</h4>
                <p
                  style={{
                    fontSize: "0.85rem",
                    color: "rgba(255,255,255,0.6)",
                    lineHeight: 1.6,
                  }}
                >
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ── LEADERBOARD ── */}
        <div
          className="glass-card"
          id="hunt-leaderboard"
          style={{ padding: "32px" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 24,
            }}
          >
            <h3 style={{ fontSize: "1.2rem", fontWeight: 800 }}>
              🏆 Top Hunters
            </h3>
            <span
              style={{ fontSize: "0.8rem", color: "rgba(255,255,255,0.4)" }}
            >
              Updated live
            </span>
          </div>
          {leaderboardLoading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "40px 0",
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  border: "3px solid transparent",
                  borderTopColor: "#3b82f6",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
            </div>
          ) : !leaderboard || leaderboard.length === 0 ? (
            <p
              style={{
                textAlign: "center",
                padding: "40px 0",
                color: "rgba(255,255,255,0.45)",
              }}
            >
              No participants yet. Be the first!
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {leaderboard.slice(0, 10).map((p, i) => {
                const badge = leaderBadge(i, p.rank);
                const ti = tierInfo(p.tier);
                return (
                  <div
                    key={i}
                    className={leaderRowClass(i)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 16 }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: "50%",
                          background: badge.bg,
                          color: badge.color,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 800,
                          fontSize: "1.1rem",
                          flexShrink: 0,
                        }}
                      >
                        {badge.label}
                      </div>
                      <div>
                        <p style={{ fontWeight: 700, marginBottom: 4 }}>
                          {p.name}
                        </p>
                        <div
                          style={{
                            display: "flex",
                            gap: 12,
                            fontSize: "0.8rem",
                          }}
                        >
                          <span style={{ color: ti.color }}>{ti.label}</span>
                          <span style={{ color: "rgba(255,255,255,0.45)" }}>
                            {p.uniqueBusinesses} businesses
                          </span>
                        </div>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <p
                        style={{
                          fontSize: "1.4rem",
                          fontWeight: 900,
                          color: "#F59E0B",
                        }}
                      >
                        {p.totalPoints}
                      </p>
                      <p
                        style={{
                          fontSize: "0.7rem",
                          color: "rgba(255,255,255,0.4)",
                        }}
                      >
                        points
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── PRIZES — always visible, real images via prize-img class ── */}
        <div className="glass-card" style={{ padding: "32px" }}>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, marginBottom: 6 }}>
            🎁 Available Prizes
          </h3>
          <p
            style={{
              fontSize: "0.85rem",
              color: "rgba(255,255,255,0.45)",
              marginBottom: 28,
            }}
          >
            Earn points to unlock local rewards
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 20,
            }}
          >
            {displayPrizes.map((prize) => {
              const ti = tierInfo(prize.tier);
              const canRedeem =
                userProgress &&
                userProgress.totalPoints >= prize.pointsRequired;
              const isAvailable =
                !prize.totalAvailable ||
                prize.totalClaimed < prize.totalAvailable;
              const remaining = prize.totalAvailable
                ? prize.totalAvailable - prize.totalClaimed
                : null;
              return (
                <div
                  key={prize.id}
                  className="prize-card"
                  style={{
                    borderColor: `${ti.color}4d`,
                    opacity: isAvailable ? 1 : 0.5,
                  }}
                >
                  <div style={{ position: "relative" }}>
                    {/* Real image if available, blank placeholder otherwise */}
                    {prize.imageUrl ? (
                      <img
                        src={prize.imageUrl}
                        alt={prize.name}
                        className="prize-img"
                      />
                    ) : (
                      <div
                        style={{
                          height: 180,
                          background: "rgba(255,255,255,0.04)",
                        }}
                      />
                    )}
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        background:
                          "linear-gradient(to top,#0a0e1a 0%,transparent 60%)",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        top: 12,
                        right: 12,
                        padding: "5px 11px",
                        borderRadius: 999,
                        fontSize: "0.75rem",
                        fontWeight: 700,
                        background: "rgba(0,0,0,0.6)",
                        backdropFilter: "blur(8px)",
                        color: ti.color,
                        border: `1px solid ${ti.color}4d`,
                      }}
                    >
                      🪙 {prize.pointsRequired} pts
                    </div>
                  </div>
                  <div className="prize-body">
                    <h4
                      style={{
                        fontWeight: 800,
                        fontSize: "1rem",
                        marginBottom: 6,
                      }}
                    >
                      {prize.name}
                    </h4>
                    <p
                      style={{
                        fontSize: "0.82rem",
                        color: "rgba(255,255,255,0.55)",
                        marginBottom: 16,
                        lineHeight: 1.5,
                      }}
                    >
                      {prize.description}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <p
                        style={{
                          fontSize: "1.1rem",
                          fontWeight: 800,
                          color: "#34d399",
                        }}
                      >
                        {prize.prizeValue}
                        <span
                          style={{
                            fontSize: "0.75rem",
                            fontWeight: 400,
                            color: "rgba(255,255,255,0.35)",
                            marginLeft: 4,
                          }}
                        >
                          value
                        </span>
                      </p>
                      {remaining !== null && (
                        <span
                          style={{
                            fontSize: "0.75rem",
                            color: "rgba(255,255,255,0.4)",
                          }}
                        >
                          ⏱ {remaining} left
                        </span>
                      )}
                    </div>
                    {!isAvailable ? (
                      <p
                        style={{
                          fontSize: "0.82rem",
                          textAlign: "center",
                          color: "#f87171",
                        }}
                      >
                        Sold Out
                      </p>
                    ) : canRedeem ? (
                      <div
                        style={{ display: "flex", justifyContent: "center" }}
                      >
                        <AccentBtn
                          pad="10px 28px"
                          size="0.85rem"
                          onClick={() => {}}
                        >
                          Redeem Now
                        </AccentBtn>
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: "10px",
                          borderRadius: 12,
                          border: "1px solid rgba(255,255,255,0.08)",
                          textAlign: "center",
                          fontSize: "0.82rem",
                          color: "rgba(255,255,255,0.45)",
                        }}
                      >
                        🔒 Need{" "}
                        {prize.pointsRequired -
                          (userProgress?.totalPoints || 0)}{" "}
                        more points
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── REWARD MODAL ── */}
      {rewardModalOpen && (
        <div
          className="modal-backdrop"
          style={{
            position: "fixed",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
            padding: 20,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setRewardModalOpen(false);
          }}
        >
          <div
            className="glass-card"
            style={{
              width: "100%",
              maxWidth: 400,
              padding: "32px 24px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "3rem", marginBottom: 16 }}>🎉</div>
            <h3
              style={{
                fontSize: "1.4rem",
                fontWeight: 800,
                color: "#34d399",
                marginBottom: 8,
              }}
            >
              Reward Unlocked!
            </h3>
            <p style={{ color: "rgba(255,255,255,0.65)", marginBottom: 20 }}>
              {scanReward?.message ??
                "You scanned a flyer. Enjoy your bonus reward!"}
            </p>
            {scanReward?.code && (
              <>
                <div
                  style={{
                    borderRadius: 12,
                    padding: "12px 20px",
                    marginBottom: 12,
                    fontFamily: "monospace",
                    fontSize: "1.1rem",
                    fontWeight: 700,
                    letterSpacing: "0.15em",
                    background: "rgba(59,130,246,0.1)",
                    border: "1px solid rgba(96,165,250,0.4)",
                    color: "#93c5fd",
                  }}
                >
                  {scanReward.code}
                </div>
                <p
                  style={{
                    fontSize: "0.82rem",
                    color: "rgba(255,255,255,0.5)",
                    marginBottom: 24,
                  }}
                >
                  Show this code to redeem · Expires in 24h
                </p>
              </>
            )}
            <button
              onClick={() => setRewardModalOpen(false)}
              style={{
                width: "100%",
                padding: "13px",
                borderRadius: 12,
                border: "none",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.95rem",
                color: "#fff",
                background: "linear-gradient(to right,#3b82f6,#a855f7)",
                fontFamily: "inherit",
              }}
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
      <SiteFooter />
    </div>
  );
}
