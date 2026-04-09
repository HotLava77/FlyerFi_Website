import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { Link } from "wouter";

/* ─── CSS from compete.html ─────────────────────────────────────── */
const CSS = `
  .cmp-page { font-family:'Inter',system-ui,sans-serif; background:#0a0e1a; min-height:100vh; color:#fff; padding:16px 32px 48px; }
  .glass-card { background:rgba(15,23,42,0.6); backdrop-filter:blur(12px); border:1px solid rgba(255,255,255,0.08); border-radius:20px; }
  .glass-card-sm { background:rgba(15,23,42,0.6); backdrop-filter:blur(12px); border:1px solid rgba(255,255,255,0.08); border-radius:16px; }
  @keyframes fadeInUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes shimmer { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
  .afu { animation:fadeInUp 0.5s ease-out forwards; }
  .d1{animation-delay:0.06s;opacity:0} .d2{animation-delay:0.12s;opacity:0} .d3{animation-delay:0.18s;opacity:0}
  .d4{animation-delay:0.24s;opacity:0} .d5{animation-delay:0.30s;opacity:0} .d6{animation-delay:0.36s;opacity:0} .d7{animation-delay:0.42s;opacity:0}
  .progress-shimmer { background:linear-gradient(90deg,#3b82f6,#8b5cf6,#2dd4bf,#3b82f6); background-size:200% 100%; animation:shimmer 2s linear infinite; }
  .tab-btn { transition:all 0.2s ease; padding:8px 16px; border-radius:8px; font-size:14px; font-weight:500; border:none; cursor:pointer; background:transparent; color:rgba(254,254,253,0.6); font-family:inherit; }
  .tab-btn:hover { background:rgba(255,255,255,0.06); color:#fefefd; }
  .tab-btn.active { background:rgba(112,139,252,0.18); color:#fefefd; }
  .badge-card { transition:transform 0.2s ease, box-shadow 0.2s ease; }
  .badge-card:hover { transform:scale(1.03); }
  .lb-row { transition:background 0.2s ease; }
  .lb-row:hover { background:rgba(255,255,255,0.04) !important; }
`;

/* ─── Types ──────────────────────────────────────────────────────── */
interface Stats { totalCampaigns:number; totalHomesReached:number; totalScans:number; totalLeads:number; avgRoi:number; rank:number; }
interface LBEntry { rank:number; businessName:string; totalCampaigns:number; totalScans:number; totalLeads:number; avgRoi:number; isCurrentUser?:boolean; }
interface Achievement { id:string; name:string; description:string; icon:string; tier:string; }
type Period = "all_time"|"monthly"|"weekly";

/* ─── Badge catalog (mirrors compete.html) ───────────────────────── */
const BADGES = [
  { name:"First Campaign", icon:"🎯", desc:"Create your first campaign",             tier:"bronze"   },
  { name:"Century",        icon:"💯", desc:"Reach 100 homes in a single campaign",   tier:"silver"   },
  { name:"Viral",          icon:"📊", desc:"Get 50+ QR scans on one campaign",       tier:"silver"   },
  { name:"5-Star Client",  icon:"🌟", desc:"Maintain 5.0 average contractor rating", tier:"gold"     },
  { name:"Hot Streak",     icon:"🔥", desc:"3 successful campaigns in a row",        tier:"gold"     },
  { name:"Top 10",         icon:"👑", desc:"Reach top 10 on the leaderboard",        tier:"platinum" },
];

function tierBorder(t:string){ return t==="bronze"?"rgba(205,127,50,0.19)":t==="silver"?"rgba(192,192,192,0.19)":t==="gold"?"rgba(255,215,0,0.19)":"rgba(167,139,250,0.19)"; }
function tierGlow(t:string){ return t==="bronze"?"0 0 24px rgba(205,127,50,0.12)":t==="silver"?"0 0 24px rgba(192,192,192,0.12)":t==="gold"?"0 0 24px rgba(255,215,0,0.12)":"0 0 24px rgba(167,139,250,0.12)"; }
function tierColor(t:string){ return t==="bronze"?"#CD7F32":t==="silver"?"#C0C0C0":t==="gold"?"#FFD700":"#a78bfa"; }
function rankMedal(r:number){ return r===1?"🥇":r===2?"🥈":r===3?"🥉":String(r); }
function rankBg(r:number,me?:boolean){ if(me) return "rgba(59,130,246,0.12)"; if(r===1) return "rgba(251,191,36,0.1)"; if(r===2) return "rgba(192,192,192,0.1)"; if(r===3) return "rgba(205,127,50,0.1)"; return "rgba(255,255,255,0.025)"; }
function rankBadge(r:number){ if(r===1) return {bg:"rgba(251,191,36,0.2)",c:"#FCD34D"}; if(r===2) return {bg:"rgba(192,192,192,0.2)",c:"#E5E7EB"}; if(r===3) return {bg:"rgba(205,127,50,0.2)",c:"#CD7F32"}; return {bg:"rgba(255,255,255,0.05)",c:"#fefefd"}; }

export default function CompetePage() {
  const [period, setPeriod] = useState<Period>("all_time");
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    if (document.getElementById("cmp-css")) return;
    const s = document.createElement("style");
    s.id = "cmp-css";
    s.textContent = CSS;
    document.head.appendChild(s);
    return () => { try { document.head.removeChild(s); } catch {} };
  }, []);

  const isClient = !authLoading && user?.role === "client";

  const { data: stats } = useQuery<Stats>({
    queryKey: ["client-gamification-stats"],
    enabled: isClient,
    queryFn: async () => {
      const r = await fetch("/api/client/gamification-stats", { credentials:"include" });
      if (!r.ok) throw new Error("stats");
      return r.json();
    },
  });

  const { data: leaderboard } = useQuery<LBEntry[]>({
    queryKey: ["client-leaderboard", period],
    enabled: isClient,
    queryFn: async () => {
      const r = await fetch(`/api/client/leaderboard?period=${period}`, { credentials:"include" });
      if (!r.ok) return [];
      return r.json();
    },
  });

  const { data: achievements } = useQuery<Achievement[]>({
    queryKey: ["client-achievements"],
    enabled: isClient,
    queryFn: async () => {
      const r = await fetch("/api/client/achievements", { credentials:"include" });
      if (!r.ok) return [];
      return r.json();
    },
  });

  const earned = useMemo(() => new Set((achievements??[]).map(a=>a.name)), [achievements]);
  const meIdx = useMemo(() => (leaderboard??[]).findIndex(e=>e.isCurrentUser), [leaderboard]);
  const me = meIdx >= 0 ? leaderboard![meIdx] : null;
  const above = meIdx > 0 ? leaderboard![meIdx-1] : null;
  const below = meIdx >= 0 && meIdx < (leaderboard?.length??0)-1 ? leaderboard![meIdx+1] : null;

  const nextBestMove = useMemo(() => {
    if (!stats || stats.totalCampaigns===0) return "Create your first campaign to unlock your first badge and enter the leaderboard.";
    if (stats.totalScans < 50) return "Your fastest win is more scans — improve flyer CTA and QR placement.";
    if (stats.avgRoi < 3) return "Your biggest opportunity is ROI. Refine targeting and offer quality.";
    if (stats.rank > 10) return "You're outside the Top 10. A stronger campaign run can push you into prestige territory.";
    return "Protect your rank and chase premium badges by keeping campaign quality high.";
  }, [stats]);

  const challenge = useMemo(() => {
    if (!stats || stats.totalCampaigns===0) return { title:"Launch Your First Campaign", desc:"Start competing by creating your first campaign this week.", prog:"0 / 1 campaigns", pct:0 };
    if (stats.totalScans < 50) return { title:"Push for 50 Scans", desc:"Your next visibility milestone is 50 total QR scans.", prog:`${stats.totalScans} / 50 scans`, pct:Math.min(Math.round((stats.totalScans/50)*100),100) };
    if (stats.avgRoi < 3) return { title:"Boost ROI to 3.0x", desc:"Optimize campaign targeting and creative to raise conversion efficiency.", prog:`${stats.avgRoi.toFixed(1)} / 3.0x ROI`, pct:Math.min(Math.round((stats.avgRoi/3)*100),100) };
    return { title:"Climb Into the Top 10", desc:"You're in performance mode now. Push harder and move up the board.", prog:`Current rank: #${stats.rank}`, pct:stats.rank<=10?100:Math.max(10,100-stats.rank*3) };
  }, [stats]);

  const unlockedCount = achievements?.length ?? 0;
  const nextBadge = BADGES.find(b => !earned.has(b.name));

  if (authLoading) {
    return (
      <div style={{ minHeight:"100vh", background:"#0a0e1a", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <div style={{ width:32, height:32, border:"3px solid rgba(59,130,246,0.3)", borderTopColor:"#3b82f6", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  if (!user || user.role !== "client") {
    return (
      <div style={{ minHeight:"100vh", background:"#0a0e1a", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Inter,sans-serif" }}>
        <div style={{ maxWidth:420, textAlign:"center", padding:"40px 32px", background:"rgba(15,23,42,0.7)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:20 }}>
          <div style={{ fontSize:48, marginBottom:16 }}>🔒</div>
          <h2 style={{ color:"#fefefd", fontWeight:700, fontSize:22, marginBottom:8 }}>Client Access Only</h2>
          <p style={{ color:"rgba(254,254,253,0.6)", fontSize:14, marginBottom:24, lineHeight:1.6 }}>
            {!user
              ? "You need to sign in with a client account to view the Compete page."
              : `You're signed in as a ${user.role}. The Compete page requires a client account.`}
          </p>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {!user
              ? <Link href="/login"><a style={{ display:"block", padding:"12px 24px", borderRadius:10, background:"linear-gradient(135deg,#3b82f6,#6366f1)", color:"#fff", fontWeight:600, textDecoration:"none", fontSize:14 }}>Sign In</a></Link>
              : <Link href="/logout"><a style={{ display:"block", padding:"12px 24px", borderRadius:10, background:"linear-gradient(135deg,#3b82f6,#6366f1)", color:"#fff", fontWeight:600, textDecoration:"none", fontSize:14 }}>Switch Account</a></Link>
            }
            <Link href="/register"><a style={{ display:"block", padding:"11px 24px", borderRadius:10, border:"1px solid rgba(255,255,255,0.12)", color:"rgba(254,254,253,0.7)", fontWeight:500, textDecoration:"none", fontSize:14 }}>Create Client Account</a></Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cmp-page">
      <div style={{ maxWidth:1280, margin:"0 auto" }}>

        {/* ── HEADER ── */}
        <div className="afu" style={{ position:"relative", overflow:"hidden", borderRadius:24, border:"1px solid rgba(255,255,255,0.1)", padding:"24px 32px", background:"rgba(255,255,255,0.03)", marginBottom:32 }}>
          <div style={{ position:"absolute", inset:0, opacity:0.2, pointerEvents:"none", background:"radial-gradient(circle at top right,rgba(112,139,252,0.35),transparent 35%),radial-gradient(circle at bottom left,rgba(16,185,129,0.18),transparent 35%)" }} />
          <div style={{ position:"relative", display:"flex", flexWrap:"wrap", alignItems:"flex-end", justifyContent:"space-between", gap:24 }}>
            <div>
              <div style={{ display:"inline-flex", alignItems:"center", gap:8, padding:"4px 12px", borderRadius:999, marginBottom:16, background:"rgba(59,130,246,0.1)", border:"1px solid rgba(59,130,246,0.2)" }}>
                <span style={{ fontSize:14, color:"#93c5fd", fontWeight:500 }}>✨ Client Competition Mode</span>
              </div>
              <h1 style={{ fontSize:42, fontWeight:900, color:"#fefefd", margin:0, marginBottom:8 }}>Compete & Achieve</h1>
              <p style={{ fontSize:17, color:"rgba(254,254,253,0.68)", margin:0, maxWidth:560 }}>Measure your business momentum, unlock prestige badges, and compete against other FlyerFi businesses.</p>
            </div>
            <div style={{ borderRadius:16, border:"1px solid rgba(255,255,255,0.1)", padding:"16px 20px", minWidth:260, background:"rgba(255,255,255,0.03)", flexShrink:0 }}>
              <p style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.1em", color:"rgba(255,255,255,0.5)", margin:"0 0 4px" }}>Next Best Move</p>
              <p style={{ fontSize:14, lineHeight:1.6, color:"rgba(255,255,255,0.85)", margin:0 }}>{nextBestMove}</p>
            </div>
          </div>
        </div>

        {/* ── STAT CARDS ── */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:16, marginBottom:32 }}>
          {[
            { label:"Your Rank",     value:stats?`#${stats.rank}`:"—",                           color:"#FFD700", bg:"rgba(255,215,0,0.09)",    border:"rgba(255,215,0,0.13)",    icon:"🏆" },
            { label:"Campaigns",     value:stats?.totalCampaigns??"—",                            color:"#708bfc", bg:"rgba(112,139,252,0.09)", border:"rgba(112,139,252,0.13)", icon:"🚩" },
            { label:"Homes Reached", value:stats?stats.totalHomesReached.toLocaleString():"—",   color:"#10B981", bg:"rgba(16,185,129,0.09)",   border:"rgba(16,185,129,0.13)",   icon:"👥" },
            { label:"Total Scans",   value:stats?.totalScans??"—",                               color:"#F59E0B", bg:"rgba(245,158,11,0.09)",   border:"rgba(245,158,11,0.13)",   icon:"⚡" },
            { label:"Avg ROI",       value:stats?`${stats.avgRoi.toFixed(1)}x`:"—",              color:"#34D399", bg:"rgba(52,211,153,0.09)",   border:"rgba(52,211,153,0.13)",   icon:"📈" },
          ].map((s,i) => {
            const testId = `stat-card-${s.label.toLowerCase().replace(/\s+/g,"-")}`;
            return (
            <div key={s.label} className={`glass-card-sm afu d${i+1}`} style={{ padding:20 }} data-testid={testId}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:44, height:44, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, background:s.bg, border:`1px solid ${s.border}`, flexShrink:0 }}>{s.icon}</div>
                <div>
                  <p style={{ fontSize:13, color:"rgba(254,254,253,0.6)", margin:"0 0 2px" }}>{s.label}</p>
                  <p style={{ fontSize:24, fontWeight:700, color:"#fefefd", margin:0 }} data-testid={`value-${testId}`}>{s.value}</p>
                </div>
              </div>
            </div>
            );
          })}
        </div>

        {/* ── STRATEGY ROW ── */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:24, marginBottom:32 }}>

          {/* Rival Watch */}
          <div className="glass-card afu d3" style={{ padding:24 }} data-testid="card-rival-watch">
            <h2 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:"0 0 20px" }}>Rival Watch</h2>
            {!me ? (
              <p style={{ color:"rgba(254,254,253,0.6)", fontSize:14 }}>Once you appear on the leaderboard, this panel will show who you need to catch and who is chasing you.</p>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
                <div style={{ borderRadius:12, padding:16, background:"rgba(59,130,246,0.1)", border:"1px solid rgba(59,130,246,0.2)" }} data-testid="rival-your-position">
                  <p style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.1em", color:"#93c5fd", margin:"0 0 4px" }}>Your Position</p>
                  <p style={{ fontSize:28, fontWeight:700, color:"#fff", margin:"0 0 4px" }}>#{me.rank}</p>
                  <p style={{ fontSize:13, color:"rgba(255,255,255,0.7)", margin:0 }}>{me.totalCampaigns} campaigns · {me.totalScans} scans · {me.avgRoi.toFixed(1)}x ROI</p>
                </div>
                {above ? (
                  <div style={{ borderRadius:12, padding:16, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.1)" }} data-testid="rival-above">
                    <p style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.1em", color:"rgba(255,255,255,0.5)", margin:"0 0 4px" }}>Above You — Catch Them</p>
                    <p style={{ fontWeight:700, color:"#fff", margin:"0 0 2px" }} data-testid="rival-above-name">{above.businessName}</p>
                    <p style={{ fontSize:13, color:"rgba(255,255,255,0.65)", margin:"0 0 8px" }}>Rank #{above.rank} · {above.totalScans} scans · {above.avgRoi.toFixed(1)}x ROI</p>
                    <div style={{ height:6, borderRadius:999, background:"rgba(255,255,255,0.08)", overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${Math.min(Math.round((me.totalScans/Math.max(above.totalScans,1))*100),100)}%`, background:"linear-gradient(90deg,#3b82f6,#8b5cf6)", borderRadius:999 }} />
                    </div>
                  </div>
                ) : (
                  <div style={{ borderRadius:12, padding:16, background:"rgba(234,179,8,0.1)", border:"1px solid rgba(234,179,8,0.2)" }} data-testid="rival-at-top">
                    <p style={{ fontWeight:600, color:"#fde68a", margin:"0 0 4px" }}>You're at the top! 🏆</p>
                    <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", margin:0 }}>Maintain campaign quality to protect your lead.</p>
                  </div>
                )}
                {below && (
                  <div style={{ borderRadius:12, padding:16, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.1)" }} data-testid="rival-below">
                    <p style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.1em", color:"rgba(255,255,255,0.5)", margin:"0 0 4px" }}>Behind You — Stay Ahead</p>
                    <p style={{ fontWeight:700, color:"#fff", margin:"0 0 2px" }} data-testid="rival-below-name">{below.businessName}</p>
                    <p style={{ fontSize:13, color:"rgba(255,255,255,0.65)", margin:0 }}>Rank #{below.rank} · {below.totalScans} scans · {below.avgRoi.toFixed(1)}x ROI</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Weekly Focus Challenge */}
          <div className="glass-card afu d4" style={{ padding:24 }} data-testid="card-challenge">
            <h2 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:"0 0 20px" }}>Weekly Focus Challenge</h2>
            <p style={{ fontSize:20, fontWeight:700, color:"#fff", margin:"0 0 8px" }}>{challenge.title}</p>
            <p style={{ fontSize:13, color:"rgba(255,255,255,0.65)", margin:"0 0 20px" }}>{challenge.desc}</p>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
              <span style={{ fontSize:13, color:"rgba(255,255,255,0.65)" }}>Progress</span>
              <span style={{ fontSize:13, fontWeight:500, color:"#fff" }}>{challenge.prog}</span>
            </div>
            <div style={{ height:12, borderRadius:999, background:"rgba(255,255,255,0.1)", overflow:"hidden", marginBottom:16 }} data-testid="progress-bar-challenge">
              <div className="progress-shimmer" style={{ height:"100%", width:`${challenge.pct}%`, borderRadius:999 }} />
            </div>
            <div style={{ borderRadius:12, padding:16, background:"rgba(16,185,129,0.1)", border:"1px solid rgba(16,185,129,0.2)" }}>
              <p style={{ fontSize:13, fontWeight:500, color:"#6ee7b7", margin:"0 0 4px" }}>Why it matters</p>
              <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", margin:0 }}>The faster you improve scans and ROI, the more likely you are to move up the leaderboard and unlock premium recognition badges.</p>
            </div>
          </div>

          {/* Badge Progress */}
          <div className="glass-card afu d5" style={{ padding:24 }}>
            <h2 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:"0 0 20px" }}>Badge Progress</h2>
            <div style={{ marginBottom:16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
                <span style={{ fontSize:13, color:"rgba(255,255,255,0.65)" }}>Unlocked</span>
                <span style={{ fontSize:13, fontWeight:500, color:"#fff" }}>{unlockedCount} / {BADGES.length}</span>
              </div>
              <div style={{ height:12, borderRadius:999, background:"rgba(255,255,255,0.1)", overflow:"hidden" }}>
                <div style={{ height:"100%", width:`${Math.min((unlockedCount/BADGES.length)*100,100)}%`, background:"linear-gradient(90deg,#facc15,#fb923c)", borderRadius:999, transition:"width 0.8s ease" }} />
              </div>
            </div>
            {nextBadge ? (
              <div style={{ borderRadius:12, padding:16, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.1)" }}>
                <p style={{ fontSize:11, textTransform:"uppercase", letterSpacing:"0.1em", color:"rgba(255,255,255,0.5)", margin:"0 0 8px" }}>Next Achievement</p>
                <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <span style={{ fontSize:28 }}>{nextBadge.icon}</span>
                  <div>
                    <p style={{ fontWeight:600, color:"#fff", margin:"0 0 2px" }}>{nextBadge.name}</p>
                    <p style={{ fontSize:13, color:"rgba(255,255,255,0.65)", margin:0 }}>{nextBadge.desc}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ borderRadius:12, padding:16, background:"rgba(234,179,8,0.1)", border:"1px solid rgba(234,179,8,0.2)" }}>
                <p style={{ fontWeight:600, color:"#fde68a", margin:"0 0 4px" }}>All core badges unlocked!</p>
                <p style={{ fontSize:13, color:"rgba(255,255,255,0.75)", margin:0 }}>Time to dominate the leaderboard.</p>
              </div>
            )}
          </div>
        </div>

        {/* ── ACHIEVEMENTS + BADGE GALLERY ── */}
        <div className="glass-card afu d6" style={{ padding:24, marginBottom:32 }}>
          <h2 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:"0 0 24px" }}>Your Achievements</h2>

          {/* Earned achievements */}
          {achievements && achievements.length > 0 ? (
            <div style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:16, marginBottom:32 }}>
              {achievements.map(a => (
                <div key={a.id} className="badge-card" style={{ padding:16, borderRadius:20, textAlign:"center", background:"rgba(255,255,255,0.05)", border:`2px solid ${tierBorder(a.tier)}`, boxShadow:tierGlow(a.tier) }}>
                  <div style={{ fontSize:40, marginBottom:8, filter:`drop-shadow(0 0 10px ${tierColor(a.tier)})` }}>{a.icon}</div>
                  <p style={{ fontWeight:700, fontSize:13, color:"#fefefd", margin:"0 0 4px" }}>{a.name}</p>
                  <p style={{ fontSize:11, color:"rgba(254,254,253,0.62)", margin:"0 0 10px" }}>{a.description}</p>
                  <span style={{ display:"inline-block", padding:"2px 8px", borderRadius:4, fontSize:11, fontWeight:500, background:`${tierColor(a.tier)}22`, color:tierColor(a.tier) }}>{a.tier}</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign:"center", padding:"40px 0 32px", marginBottom:16 }}>
              <div style={{ fontSize:48, marginBottom:12, opacity:0.3 }}>🏆</div>
              <p style={{ fontSize:16, color:"rgba(254,254,253,0.7)", margin:"0 0 6px" }}>No achievements yet</p>
              <p style={{ fontSize:13, color:"rgba(254,254,253,0.45)", margin:0 }}>Create campaigns and improve performance to start unlocking prestige badges.</p>
            </div>
          )}

          {/* Badge Gallery */}
          <div style={{ paddingTop:24, borderTop:"1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:16 }}>
              <span style={{ fontSize:18 }}>📊</span>
              <h3 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:0 }}>Badge Gallery</h3>
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }} data-testid="badge-gallery">
              {BADGES.map((b,i) => {
                const unlocked = earned.has(b.name);
                return (
                  <div key={i} data-testid={`badge-item-${i}`} style={{ display:"flex", alignItems:"center", gap:12, padding:16, borderRadius:12, transition:"all 0.2s", background:unlocked?"rgba(255,255,255,0.04)":"rgba(255,255,255,0.025)", border:`1px solid ${unlocked?`${tierColor(b.tier)}35`:"rgba(255,255,255,0.08)"}`, opacity:unlocked?1:0.72 }}>
                    <span style={{ fontSize:28, flexShrink:0, filter:unlocked?`drop-shadow(0 0 8px ${tierColor(b.tier)})`:"grayscale(100%) opacity(0.6)" }}>{b.icon}</span>
                    <div style={{ flex:1, minWidth:0 }}>
                      <p style={{ fontWeight:500, fontSize:13, color:"#fefefd", margin:"0 0 2px" }}>{b.name}</p>
                      <p style={{ fontSize:11, color:"rgba(254,254,253,0.55)", margin:0 }}>{b.desc}</p>
                    </div>
                    {unlocked
                      ? <span style={{ fontSize:11, color:"#4ade80", fontWeight:500, flexShrink:0 }} data-testid={`badge-unlocked-${i}`}>✓ Unlocked</span>
                      : <span style={{ fontSize:11, color:"rgba(255,255,255,0.4)", flexShrink:0 }} data-testid={`badge-locked-${i}`}>Locked</span>
                    }
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── LEADERBOARD ── */}
        <div className="glass-card afu d7" style={{ padding:24 }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16, marginBottom:24 }}>
            <h2 style={{ fontSize:17, fontWeight:700, color:"#fefefd", margin:0 }}>Top Businesses</h2>
            <div style={{ display:"inline-flex", borderRadius:12, padding:4, background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)" }}>
              {(["all_time","monthly","weekly"] as Period[]).map(p => (
                <button key={p} className={`tab-btn${period===p?" active":""}`} onClick={() => setPeriod(p)}>
                  {p==="all_time"?"All Time":p==="monthly"?"Monthly":"Weekly"}
                </button>
              ))}
            </div>
          </div>

          {!leaderboard || leaderboard.length === 0 ? (
            <p style={{ textAlign:"center", padding:"40px 0", color:"rgba(254,254,253,0.5)" }}>No leaderboard data yet</p>
          ) : (
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {leaderboard.map((e,i) => {
                const medal = rankMedal(e.rank);
                const badge = rankBadge(e.rank);
                return (
                  <div key={i} className="lb-row" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:16, padding:16, borderRadius:20, background:rankBg(e.rank,e.isCurrentUser), border:e.isCurrentUser?"1px solid rgba(59,130,246,0.35)":"1px solid rgba(255,255,255,0.06)" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                      <div style={{ width:48, height:48, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:e.rank<=3?20:15, background:badge.bg, color:badge.c, flexShrink:0 }}>{medal}</div>
                      <div>
                        <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:8, marginBottom:4 }}>
                          <p style={{ fontWeight:700, color:"#fefefd", margin:0 }}>{e.businessName}</p>
                          {e.isCurrentUser && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"rgba(59,130,246,0.2)", color:"#60a5fa", border:"1px solid rgba(59,130,246,0.2)" }}>You</span>}
                          {e.rank<=10 && <span style={{ fontSize:11, padding:"2px 8px", borderRadius:4, background:"rgba(245,158,11,0.15)", color:"#fcd34d", border:"1px solid rgba(245,158,11,0.2)" }}>Top 10</span>}
                        </div>
                        <div style={{ display:"flex", flexWrap:"wrap", gap:16, fontSize:13, color:"rgba(254,254,253,0.55)" }}>
                          <span>{e.totalCampaigns} campaigns</span>
                          <span>{e.totalScans} scans</span>
                          <span>{e.totalLeads} leads</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(3,80px)", gap:10 }}>
                      {[{l:"ROI",v:`${e.avgRoi.toFixed(1)}x`,c:"#10B981"},{l:"Scans",v:String(e.totalScans),c:"#F59E0B"},{l:"Leads",v:String(e.totalLeads),c:"#708bfc"}].map(m => (
                        <div key={m.l} style={{ borderRadius:12, padding:"10px 12px", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)" }}>
                          <p style={{ fontSize:11, color:"rgba(254,254,253,0.48)", margin:"0 0 4px" }}>{m.l}</p>
                          <p style={{ fontWeight:700, color:m.c, margin:0 }}>{m.v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ marginTop:24, borderRadius:12, padding:16, border:"1px solid rgba(255,255,255,0.1)", background:"rgba(255,255,255,0.03)" }}>
            <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
              <span style={{ color:"#4ade80" }}>↑</span>
              <p style={{ fontWeight:500, color:"#fff", margin:0 }}>How to climb faster</p>
            </div>
            <p style={{ fontSize:13, color:"rgba(255,255,255,0.7)", margin:0 }}>Businesses rise faster when campaigns generate stronger scans and stronger ROI — not just more volume. Better creative, better offers, and better targeting win.</p>
          </div>
        </div>

      </div>
    </div>
  );
}
