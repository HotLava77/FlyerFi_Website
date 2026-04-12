import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";

/* ─── Scoped CSS ─────────────────────────────────────────────────── */
const CSS = `
  .ag-root { min-height:100vh; background:#0a0e1a; font-family:'Inter',system-ui,sans-serif; color:#fff; }
  .ag-root *, .ag-root *::before, .ag-root *::after { box-sizing:border-box; }
  ::-webkit-scrollbar{width:6px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.08);border-radius:3px}

  @keyframes ag-fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes ag-slideRight { from{width:0} }
  @keyframes ag-dotPulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
  @keyframes ag-pulseGlow { 0%,100%{box-shadow:0 0 20px rgba(59,130,246,0.15)} 50%{box-shadow:0 0 35px rgba(59,130,246,0.25)} }

  .ag-fade-up { animation:ag-fadeUp 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .ag-d1 { animation-delay:0.08s; }
  .ag-d2 { animation-delay:0.16s; }
  .ag-d3 { animation-delay:0.24s; }
  .ag-d4 { animation-delay:0.32s; }

  .ag-glass {
    background:rgba(15,23,42,0.6);
    border:0.5px solid rgba(255,255,255,0.08);
    border-radius:20px;
    backdrop-filter:blur(12px);
    -webkit-backdrop-filter:blur(12px);
  }

  .ag-stat-card {
    position:relative; overflow:hidden;
    transition:transform 0.25s cubic-bezier(0.22,1,0.36,1),box-shadow 0.25s ease;
  }
  .ag-stat-card:hover { transform:translateY(-2px); box-shadow:0 8px 32px rgba(0,0,0,0.3); }
  .ag-stat-card::before {
    content:''; position:absolute; top:0; left:0; right:0; height:1px;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,0.1),transparent);
  }

  .ag-tab-btn {
    position:relative; padding:10px 20px; font-size:13px; font-weight:700;
    letter-spacing:0.5px; color:rgba(255,255,255,0.4); background:transparent;
    border:0.5px solid transparent; border-radius:12px; cursor:pointer;
    transition:all 0.25s ease; white-space:nowrap; font-family:inherit;
  }
  .ag-tab-btn:hover { color:rgba(255,255,255,0.65); background:rgba(255,255,255,0.03); }
  .ag-tab-btn.ag-tab-active {
    color:#fff; background:rgba(59,130,246,0.12);
    border-color:rgba(59,130,246,0.3); box-shadow:0 0 20px rgba(59,130,246,0.1);
  }

  .ag-lb-row {
    border:0.5px solid rgba(255,255,255,0.04); border-radius:14px;
    padding:14px 18px; transition:all 0.2s ease; position:relative; overflow:hidden;
  }
  .ag-lb-row:hover {
    border-color:rgba(255,255,255,0.1) !important;
    background:rgba(255,255,255,0.03) !important;
    transform:translateX(4px);
  }
  .ag-lb-row::after {
    content:''; position:absolute; right:0; top:0; bottom:0; width:3px;
    border-radius:0 14px 14px 0; opacity:0; transition:opacity 0.2s;
  }
  .ag-lb-row:hover::after { opacity:1; }
  .ag-lb-row.ag-r1::after { background:#ffb800; }
  .ag-lb-row.ag-r2::after { background:#94a3b8; }
  .ag-lb-row.ag-r3::after { background:#cd7f32; }
  .ag-lb-row.ag-ro::after { background:#3b82f6; }

  .ag-progress-track { height:4px; border-radius:2px; background:rgba(255,255,255,0.06); overflow:hidden; }
  .ag-progress-fill { height:100%; border-radius:2px; animation:ag-slideRight 1s cubic-bezier(0.22,1,0.36,1) both; }

  .ag-tier-pill {
    display:inline-flex; align-items:center; gap:4px;
    padding:2px 8px; border-radius:20px; font-size:10px; font-weight:800;
    letter-spacing:0.5px; text-transform:uppercase; border:0.5px solid transparent;
  }

  .ag-nav-item {
    display:flex; align-items:center; gap:12px; padding:10px 14px;
    border-radius:12px; font-size:13px; font-weight:600;
    color:rgba(255,255,255,0.4); cursor:pointer; transition:all 0.2s;
    text-decoration:none; border:none; background:none; width:100%; font-family:inherit;
  }
  .ag-nav-item:hover { color:rgba(255,255,255,0.7); background:rgba(255,255,255,0.04); }
  .ag-nav-item.ag-nav-active { color:#fff; background:rgba(59,130,246,0.12); }

  .ag-bg-grid {
    background-image:linear-gradient(rgba(255,255,255,0.02) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.02) 1px,transparent 1px);
    background-size:40px 40px;
  }

  .ag-badge-card {
    background:rgba(15,23,42,0.5); border:0.5px solid rgba(255,255,255,0.06);
    border-radius:16px; padding:20px; display:flex; flex-direction:column; align-items:center;
    gap:10px; transition:all 0.2s ease;
  }
  .ag-badge-card:hover { border-color:rgba(255,255,255,0.12); transform:translateY(-2px); }
  .ag-badge-card.locked { opacity:0.4; }

  .ag-stat-row { display:flex; justify-content:space-between; align-items:center; }
`;

/* ─── Types ─────────────────────────────────────────────────────── */
interface GamStats {
  contractors: { totalActive:number; withAchievements:number; avgAchievementsPerContractor:number; longestStreak:number; };
  clients:     { totalActive:number; withAchievements:number; avgCampaignsPerClient:number; };
  residents:   { totalParticipants:number; totalScans:number; avgPointsPerParticipant:number; prizesRedeemed:number; };
}
interface LBEntry { rank:number; name:string; score:number; tier?:string; }
interface GameHealth { dauCount:number; wauCount:number; totalResidents:number; retentionRate:number; avgResidentStreak:number; avgContractorStreak:number; totalScansToday:number; activeContractors:number; }
interface FraudAlert { id:string; deviceId:string; businessId:string|null; reason:string; distanceM:number|null; createdAt:string; severity:"high"|"medium"; }
type TabId = "contractors" | "clients" | "residents" | "achievements" | "fraud";

/* ─── Helpers ────────────────────────────────────────────────────── */
function rankColors(r:number){ if(r===1) return {bg:"rgba(255,184,0,0.08)",border:"rgba(255,184,0,0.15)",badge:"rgba(255,184,0,0.15)",badgeText:"#ffb800",scoreColor:"#ffb800",bar:"linear-gradient(90deg,#ffb800,#fde68a)"}; if(r===2) return {bg:"rgba(148,163,184,0.06)",border:"rgba(148,163,184,0.12)",badge:"rgba(148,163,184,0.12)",badgeText:"#94a3b8",scoreColor:"#cbd5e1",bar:"linear-gradient(90deg,#64748b,#94a3b8)"}; if(r===3) return {bg:"rgba(205,127,50,0.06)",border:"rgba(205,127,50,0.12)",badge:"rgba(205,127,50,0.12)",badgeText:"#cd7f32",scoreColor:"#cd7f32",bar:"linear-gradient(90deg,#92400e,#cd7f32)"}; return {bg:"rgba(255,255,255,0.01)",border:"rgba(255,255,255,0.04)",badge:"rgba(255,255,255,0.05)",badgeText:"rgba(255,255,255,0.5)",scoreColor:"rgba(255,255,255,0.7)",bar:"linear-gradient(90deg,rgba(59,130,246,0.5),rgba(59,130,246,0.25))"}; }
function tierStyle(t?:string){ const s=(t??"").toLowerCase(); if(s==="diamond"||s==="legend") return {bg:"rgba(139,92,246,0.12)",color:"#a78bfa",border:"rgba(139,92,246,0.25)"}; if(s==="platinum"||s==="elite"||s==="enterprise") return {bg:"rgba(59,130,246,0.12)",color:"#60a5fa",border:"rgba(59,130,246,0.25)"}; if(s==="gold"||s==="pro") return {bg:"rgba(255,184,0,0.1)",color:"#ffb800",border:"rgba(255,184,0,0.2)"}; if(s==="growth"||s==="rising") return {bg:"rgba(16,185,129,0.1)",color:"#34d399",border:"rgba(16,185,129,0.2)"}; return {bg:"rgba(255,255,255,0.04)",color:"rgba(255,255,255,0.45)",border:"rgba(255,255,255,0.08)"}; }
function medal(r:number):string{ return r===1?"🥇":r===2?"🥈":r===3?"🥉":String(r); }

function StatRow({ label, val, color }:{ label:string; val:ReactNode; color?:string }){
  return <div className="ag-stat-row"><span style={{fontSize:12,color:"rgba(255,255,255,0.4)",fontWeight:500}}>{label}</span><span style={{fontSize:14,fontWeight:800,color:color??"#fff"}}>{val}</span></div>;
}
function ProgBar({ pct, gradient }:{ pct:number; gradient:string }){
  return <div className="ag-progress-track" style={{marginTop:4}}><div className="ag-progress-fill" style={{width:`${Math.min(100,Math.max(2,pct))}%`,background:gradient}}/></div>;
}

function LBRows({ data, scoreLabel }:{ data?:LBEntry[]; scoreLabel:string }){
  if(!data||data.length===0) return <div style={{textAlign:"center",padding:"48px 0"}}><div style={{fontSize:32,marginBottom:12,opacity:0.3}}>🏆</div><p style={{color:"rgba(255,255,255,0.3)",fontSize:13,fontWeight:500}}>No data available</p></div>;
  const max = data[0]?.score||1;
  return (
    <div style={{display:"flex",flexDirection:"column",gap:8}}>
      {data.map((e,i)=>{
        const rc=rankColors(e.rank); const ts=tierStyle(e.tier);
        const bw=Math.max(8,(e.score/max)*100);
        const cls=e.rank<=3?`ag-lb-row ag-r${e.rank}`:"ag-lb-row ag-ro";
        return (
          <div key={e.rank} className={`${cls} ag-fade-up`} style={{background:rc.bg,borderColor:rc.border,animationDelay:`${i*0.05}s`}} data-testid={`lb-row-${e.rank}`}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{display:"flex",alignItems:"center",gap:14}}>
                <div style={{width:38,height:38,borderRadius:12,background:rc.badge,display:"flex",alignItems:"center",justifyContent:"center",fontSize:e.rank<=3?18:14,fontWeight:800,color:rc.badgeText,flexShrink:0}}>{medal(e.rank)}</div>
                <div>
                  <div style={{fontSize:14,fontWeight:700,color:"#fff",lineHeight:1.2}}>{e.name}</div>
                  {e.tier&&<span className="ag-tier-pill" style={{background:ts.bg,color:ts.color,borderColor:ts.border,marginTop:4}}>{e.tier}</span>}
                </div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontSize:20,fontWeight:900,color:rc.scoreColor,lineHeight:1}}>{e.score.toLocaleString()}</div>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontWeight:600,marginTop:2}}>{scoreLabel}</div>
              </div>
            </div>
            <div className="ag-progress-track" style={{marginTop:10}}>
              <div className="ag-progress-fill" style={{width:`${bw}%`,background:rc.bar,animationDelay:`${i*0.08+0.2}s`}}/>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ─── Achievements Tab ───────────────────────────────────────────── */
const SYSTEM_BADGES = [
  { emoji:"🚀", label:"Early Adopter",  desc:"First 100 users",      color:"#3b82f6",  bg:"rgba(59,130,246,0.12)",  border:"rgba(59,130,246,0.2)",  count:87,  unlocked:true  },
  { emoji:"⚡", label:"Speed Demon",    desc:"<5min delivery avg",   color:"#a855f7",  bg:"rgba(168,85,247,0.12)", border:"rgba(168,85,247,0.2)", count:34,  unlocked:true  },
  { emoji:"💎", label:"Perfect Week",   desc:"7-day streak",         color:"#ffb800",  bg:"rgba(255,184,0,0.12)",  border:"rgba(255,184,0,0.2)",  count:21,  unlocked:true  },
  { emoji:"🔥", label:"On Fire",        desc:"50+ scans in a week",  color:"#f97316",  bg:"rgba(249,115,22,0.12)", border:"rgba(249,115,22,0.2)", count:12,  unlocked:true  },
  { emoji:"🌙", label:"Night Owl",      desc:"Jobs after midnight",  color:null,       bg:"rgba(255,255,255,0.05)",border:"rgba(255,255,255,0.08)",count:0,   unlocked:false },
  { emoji:"🏃", label:"Marathon",       desc:"100 jobs lifetime",    color:null,       bg:"rgba(255,255,255,0.05)",border:"rgba(255,255,255,0.08)",count:0,   unlocked:false },
  { emoji:"👑", label:"Legendary",      desc:"Diamond tier 90 days", color:null,       bg:"rgba(255,255,255,0.05)",border:"rgba(255,255,255,0.08)",count:0,   unlocked:false },
  { emoji:"🎯", label:"Sharpshooter",   desc:"95% accuracy rate",    color:null,       bg:"rgba(255,255,255,0.05)",border:"rgba(255,255,255,0.08)",count:0,   unlocked:false },
];

function AchievementsPanel(){
  const unlockedTotal = SYSTEM_BADGES.filter(b=>b.unlocked).reduce((s,b)=>s+b.count,0);
  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
        <h3 style={{fontSize:18,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>System Badges</h3>
        <span className="ag-tier-pill" style={{background:"rgba(167,139,250,0.1)",color:"#a78bfa",borderColor:"rgba(167,139,250,0.2)",fontSize:11,padding:"4px 12px"}}>🏅 {unlockedTotal} Awarded</span>
      </div>

      {/* Summary row */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12,marginBottom:24}}>
        {[
          {label:"Badges Active",  val:SYSTEM_BADGES.filter(b=>b.unlocked).length,  color:"#60a5fa"},
          {label:"Total Awarded",  val:unlockedTotal,                                color:"#ffb800"},
          {label:"Coming Soon",    val:SYSTEM_BADGES.filter(b=>!b.unlocked).length,  color:"rgba(255,255,255,0.4)"},
        ].map(s=>(
          <div key={s.label} style={{background:"rgba(15,23,42,0.5)",border:"0.5px solid rgba(255,255,255,0.06)",borderRadius:14,padding:16,textAlign:"center"}}>
            <div style={{fontSize:24,fontWeight:900,color:s.color}}>{s.val}</div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.35)",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",marginTop:4}}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Badge grid */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        {SYSTEM_BADGES.map((b,i)=>(
          <div key={i} className={`ag-badge-card${b.unlocked?"":" locked"}`} style={{borderColor:b.border}}>
            <div style={{width:52,height:52,borderRadius:"50%",background:b.bg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24}}>{b.emoji}</div>
            <div style={{textAlign:"center"}}>
              <div style={{fontSize:11,fontWeight:800,color:b.unlocked?(b.color??"#fff"):"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"0.06em"}}>{b.label}</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,0.3)",marginTop:3}}>{b.desc}</div>
            </div>
            {b.unlocked
              ? <span className="ag-tier-pill" style={{background:b.color?`${b.color}22`:"rgba(255,255,255,0.05)",color:b.color??"rgba(255,255,255,0.5)",borderColor:b.color?`${b.color}44`:"rgba(255,255,255,0.08)"}}>{b.count} earned</span>
              : <span style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:600}}>🔒 Locked</span>
            }
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Sidebar Nav ────────────────────────────────────────────────── */
function SidebarIcon({ path }:{ path:string }){
  const paths:Record<string,string> = {
    dashboard: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
    users:     "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
    campaigns: "M22 12h-4l-3 9L9 3l-3 9H2",
    trophy:    "M6 9H4.5a2.5 2.5 0 0 1 0-5C6 4 6 7 6 7M18 9h1.5a2.5 2.5 0 0 0 0-5C18 4 18 7 18 7M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z",
    settings:  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
  };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={paths[path]}/></svg>;
}

const NAV_ITEMS = [
  { key:"dashboard", label:"Dashboard",    href:"/admin" },
  { key:"users",     label:"Users",        href:"/admin/contractors" },
  { key:"campaigns", label:"Campaigns",    href:"/admin/campaigns" },
  { key:"trophy",    label:"Gamification", href:"/admin/gamification" },
  { key:"settings",  label:"Settings",     href:"/admin" },
] as const;

/* ─── Mockup fallback data ───────────────────────────────────────── */
const MOCK_CONTRACTOR_LB: LBEntry[] = [
  { rank:1, name:"Marcus Rivera",  score:247, tier:"Diamond"  },
  { rank:2, name:"Sarah Chen",     score:212, tier:"Diamond"  },
  { rank:3, name:"Jake Morrison",  score:198, tier:"Platinum" },
  { rank:4, name:"Aisha Patel",    score:176, tier:"Platinum" },
  { rank:5, name:"Tyler Brooks",   score:163, tier:"Gold"     },
  { rank:6, name:"Mia Johnson",    score:151, tier:"Gold"     },
  { rank:7, name:"David Kim",      score:142, tier:"Gold"     },
  { rank:8, name:"Elena Vasquez",  score:128, tier:"Silver"   },
];

const MOCK_CLIENT_LB: LBEntry[] = [
  { rank:1, name:"Tampa Bay Pizza Co.",  score:9420, tier:"Enterprise" },
  { rank:2, name:"Coastal Fitness",      score:8150, tier:"Pro"        },
  { rank:3, name:"Bay Auto Repair",      score:7300, tier:"Pro"        },
  { rank:4, name:"Sunset Salon",         score:6800, tier:"Growth"     },
  { rank:5, name:"Metro Grocers",        score:5900, tier:"Growth"     },
  { rank:6, name:"The Wine Bar",         score:5200, tier:"Starter"    },
  { rank:7, name:"Fresh Cuts Barber",    score:4800, tier:"Starter"    },
];

const MOCK_RESIDENT_LB: LBEntry[] = [
  { rank:1, name:"HuntMaster99",       score:2840, tier:"Legend" },
  { rank:2, name:"CoinCollector",      score:2310, tier:"Legend" },
  { rank:3, name:"TampaBayExplorer",   score:1950, tier:"Elite"  },
  { rank:4, name:"QRNinja",            score:1720, tier:"Elite"  },
  { rank:5, name:"RewardSeeker",       score:1480, tier:"Pro"    },
  { rank:6, name:"LocalHero23",        score:1260, tier:"Pro"    },
  { rank:7, name:"FlyerFanatic",       score:1100, tier:"Rising" },
  { rank:8, name:"ScanQueen",          score: 980, tier:"Rising" },
];

/* ─── Fraud Alerts Panel ─────────────────────────────────────────── */
function FraudAlertsPanel({ alerts }:{ alerts?:FraudAlert[] }){
  if(!alerts||alerts.length===0){
    return (
      <div style={{textAlign:"center",padding:"56px 0"}}>
        <div style={{fontSize:40,marginBottom:12}}>🛡️</div>
        <p style={{color:"rgba(255,255,255,0.5)",fontSize:14,fontWeight:700}}>No fraud alerts in the last 7 days</p>
        <p style={{color:"rgba(255,255,255,0.25)",fontSize:12,marginTop:4}}>System is clean</p>
      </div>
    );
  }
  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
        <h3 style={{fontSize:18,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>Suspicious Scan Patterns</h3>
        <span className="ag-tier-pill" style={{background:"rgba(239,68,68,0.1)",color:"#f87171",borderColor:"rgba(239,68,68,0.25)",fontSize:11,padding:"4px 12px"}}>⚠️ {alerts.length} Alerts</span>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {alerts.map((a,i)=>{
          const isHigh = a.severity==="high";
          const bg  = isHigh?"rgba(239,68,68,0.07)":"rgba(245,158,11,0.06)";
          const bc  = isHigh?"rgba(239,68,68,0.18)":"rgba(245,158,11,0.15)";
          const col = isHigh?"#f87171":"#fbbf24";
          const dt  = new Date(a.createdAt);
          const ago = Math.round((Date.now()-dt.getTime())/60000);
          const agoStr = ago<60?`${ago}m ago`:ago<1440?`${Math.round(ago/60)}h ago`:`${Math.round(ago/1440)}d ago`;
          return (
            <div key={a.id} style={{background:bg,border:`0.5px solid ${bc}`,borderRadius:14,padding:"14px 18px",animationDelay:`${i*0.05}s`}} className="ag-fade-up" data-testid={`alert-row-${i}`}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:8,height:8,borderRadius:"50%",background:col,flexShrink:0,boxShadow:`0 0 6px ${col}`}}/>
                  <span style={{fontSize:12,fontWeight:800,color:"#fff"}}>Device: {a.deviceId}</span>
                  <span className="ag-tier-pill" style={{background:isHigh?"rgba(239,68,68,0.12)":"rgba(245,158,11,0.1)",color:col,borderColor:bc,fontSize:9}}>{a.severity.toUpperCase()}</span>
                </div>
                <span style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontWeight:600}}>{agoStr}</span>
              </div>
              <p style={{fontSize:12,color:"rgba(255,255,255,0.6)",lineHeight:1.5,marginBottom:a.distanceM!==null?6:0}}>{a.reason}</p>
              {a.distanceM!==null&&(
                <div style={{display:"flex",gap:16}}>
                  <span style={{fontSize:10,color:"rgba(255,255,255,0.3)",fontWeight:600}}>
                    📍 Distance from QR: <span style={{color:isHigh?"#f87171":"#fbbf24"}}>{Math.round(a.distanceM)}m</span>
                  </span>
                  {a.businessId&&<span style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:600}}>Business: {a.businessId.slice(0,8)}…</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────────── */
const TABS: { id:TabId; label:string }[] = [
  { id:"contractors",  label:"👷 Contractor Leaderboard" },
  { id:"clients",      label:"🏢 Client Leaderboard" },
  { id:"residents",    label:"🎯 Scavenger Hunt" },
  { id:"achievements", label:"🏅 Achievements" },
  { id:"fraud",        label:"🚨 Fraud Alerts" },
];

export default function AdminGamificationPage(){
  const [tab, setTab] = useState<TabId>("contractors");
  const { user, isLoading: authLoading, logout } = useAuth();
  const [, navigate] = useLocation();

  useEffect(()=>{
    if (authLoading) return;
    if (!user) { navigate("/login"); return; }
    if (user.role !== "admin") { navigate("/login?denied=1"); return; }
  }, [authLoading, user, navigate]);

  useEffect(()=>{
    const el = document.createElement("style");
    el.textContent = CSS;
    document.head.appendChild(el);
    return ()=>{ try{ document.head.removeChild(el); }catch{} };
  },[]);

  const { data: stats } = useQuery<GamStats>({
    queryKey:["admin-gamification-stats"],
    queryFn: async ()=>{
      const r = await fetch("/api/admin/gamification/stats",{credentials:"include"});
      if(!r.ok) throw new Error("stats");
      return r.json();
    },
  });

  const { data: overview } = useQuery<{gameHealth:GameHealth; alerts:FraudAlert[]}>({
    queryKey:["admin-gamification-overview"],
    queryFn: async ()=>{
      const r = await fetch("/api/admin/gamification-overview",{credentials:"include"});
      if(!r.ok) throw new Error("overview");
      return r.json();
    },
  });
  const { data: contractorLB } = useQuery<LBEntry[]>({
    queryKey:["admin-contractor-leaderboard"],
    queryFn: async ()=>{
      const r = await fetch("/api/admin/gamification/contractor-leaderboard",{credentials:"include"});
      if(!r.ok) return MOCK_CONTRACTOR_LB;
      const data = await r.json();
      return data.length > 0 ? data : MOCK_CONTRACTOR_LB;
    },
  });
  const { data: clientLB } = useQuery<LBEntry[]>({
    queryKey:["admin-client-leaderboard"],
    queryFn: async ()=>{
      const r = await fetch("/api/admin/gamification/client-leaderboard",{credentials:"include"});
      if(!r.ok) return MOCK_CLIENT_LB;
      const data = await r.json();
      return data.length > 0 ? data : MOCK_CLIENT_LB;
    },
  });
  const { data: residentLB } = useQuery<LBEntry[]>({
    queryKey:["admin-resident-leaderboard"],
    queryFn: async ()=>{
      const r = await fetch("/api/admin/gamification/resident-leaderboard",{credentials:"include"});
      if(!r.ok) return MOCK_RESIDENT_LB;
      const data = await r.json();
      return data.length > 0 ? data : MOCK_RESIDENT_LB;
    },
  });

  const achRate  = stats ? Math.round((stats.contractors.withAchievements/Math.max(1,stats.contractors.totalActive))*100) : 0;
  const engRate  = stats ? Math.round((stats.clients.withAchievements/Math.max(1,stats.clients.totalActive))*100) : 0;
  const prizeRate = stats ? Math.round((stats.residents.prizesRedeemed/Math.max(1,stats.residents.totalParticipants))*100) : 0;

  return (
    <div className="ag-root ag-bg-grid">
      {/* Ambient orbs */}
      <div style={{position:"fixed",width:400,height:400,borderRadius:"50%",filter:"blur(80px)",background:"rgba(59,130,246,0.06)",top:-100,right:-100,pointerEvents:"none",zIndex:0}}/>
      <div style={{position:"fixed",width:300,height:300,borderRadius:"50%",filter:"blur(80px)",background:"rgba(139,92,246,0.05)",bottom:-50,left:-80,pointerEvents:"none",zIndex:0}}/>
      <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0,boxShadow:"inset 0 0 200px rgba(3,6,14,0.5)"}}/>

      <div style={{display:"flex",minHeight:"100vh",position:"relative",zIndex:1}}>

        {/* ── Sidebar ── */}
        <aside style={{width:240,flexShrink:0,borderRight:"0.5px solid rgba(255,255,255,0.06)",background:"rgba(10,14,26,0.95)",backdropFilter:"blur(12px)",padding:"24px 14px",display:"flex",flexDirection:"column",position:"sticky",top:0,height:"100vh",overflowY:"auto"}}>
          {/* Logo */}
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"0 8px 24px",borderBottom:"0.5px solid rgba(255,255,255,0.06)",marginBottom:20}}>
            <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#3b82f6,#8b5cf6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:900,animation:"ag-pulseGlow 3s infinite"}}>🎯</div>
            <div>
              <div style={{fontSize:15,fontWeight:900,letterSpacing:-0.3}}>FLYER<span style={{color:"#3b82f6"}}>FI</span></div>
              <div style={{fontSize:9,fontWeight:700,color:"rgba(255,255,255,0.25)",letterSpacing:2,textTransform:"uppercase"}}>Admin Panel</div>
            </div>
          </div>

          <div style={{fontSize:9,fontWeight:700,color:"rgba(255,255,255,0.2)",letterSpacing:2,textTransform:"uppercase",padding:"0 8px",marginBottom:8}}>Navigation</div>
          <nav style={{display:"flex",flexDirection:"column",gap:2}}>
            {NAV_ITEMS.map(item=>(
              <Link key={item.key} href={item.href}>
                <a className={`ag-nav-item${item.href==="/admin/gamification"?" ag-nav-active":""}`} data-testid={`link-nav-${item.key}`}>
                  <SidebarIcon path={item.key}/>
                  {item.label}
                </a>
              </Link>
            ))}
          </nav>

          {/* System status */}
          <div style={{marginTop:"auto",padding:14,borderRadius:14,background:"rgba(59,130,246,0.06)",border:"0.5px solid rgba(59,130,246,0.15)"}}>
            <div style={{fontSize:10,fontWeight:800,color:"rgba(255,255,255,0.3)",letterSpacing:1,textTransform:"uppercase",marginBottom:6}}>System Status</div>
            <div style={{display:"flex",alignItems:"center",gap:6}}>
              <div style={{width:6,height:6,borderRadius:"50%",background:"#10b981",animation:"ag-dotPulse 2s infinite"}}/>
              <span style={{fontSize:11,color:"rgba(255,255,255,0.5)",fontWeight:600}}>All systems operational</span>
            </div>
          </div>
        </aside>

        {/* ── Main ── */}
        <main style={{flex:1,padding:"32px 36px",overflowY:"auto",maxWidth:1200}}>

          {/* Page Header */}
          <div className="ag-fade-up" style={{marginBottom:32}}>
            <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:6}}>
              <div style={{width:44,height:44,borderRadius:14,background:"linear-gradient(135deg,rgba(255,184,0,0.15),rgba(245,158,11,0.08))",border:"0.5px solid rgba(255,184,0,0.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>🏆</div>
              <div>
                <h1 style={{fontSize:28,fontWeight:900,letterSpacing:-0.5,color:"#fff",lineHeight:1.1}}>Gamification Dashboard</h1>
                <p style={{fontSize:13,color:"rgba(255,255,255,0.38)",fontWeight:500,marginTop:4}}>Monitor achievements, leaderboards, and engagement across all user types</p>
              </div>
            </div>
          </div>

          {/* Game Health Dashboard */}
          <div className="ag-glass ag-fade-up ag-d1" style={{padding:0,marginBottom:28,overflow:"hidden"}}>
            <div style={{padding:"16px 20px",borderBottom:"0.5px solid rgba(255,255,255,0.04)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <div style={{width:32,height:32,borderRadius:10,background:"rgba(16,185,129,0.12)",border:"0.5px solid rgba(16,185,129,0.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>📊</div>
                <span style={{fontSize:14,fontWeight:800,color:"#fff",letterSpacing:-0.2}}>Game Health Dashboard</span>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <div style={{width:6,height:6,borderRadius:"50%",background:"#10b981",animation:"ag-dotPulse 2s infinite"}}/>
                <span style={{fontSize:11,color:"rgba(255,255,255,0.4)",fontWeight:600}}>Live</span>
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0}}>
              {[
                { label:"DAU",           val:overview?.gameHealth.dauCount??0,             suffix:"",   color:"#60a5fa", icon:"👥",   desc:"Active today" },
                { label:"7-Day Retention", val:overview?.gameHealth.retentionRate??0,     suffix:"%",  color:"#10b981", icon:"🔁",   desc:"Weekly retention" },
                { label:"Avg Resident Streak", val:overview?.gameHealth.avgResidentStreak??0, suffix:"d", color:"#ffb800", icon:"🔥", desc:"Hunt streak avg" },
                { label:"Scans Today",   val:overview?.gameHealth.totalScansToday??0,       suffix:"",  color:"#a78bfa", icon:"📲",   desc:"QR scans" },
              ].map((m,i)=>(
                <div key={m.label} style={{padding:"20px 20px",borderRight:i<3?"0.5px solid rgba(255,255,255,0.04)":undefined}} data-testid={`health-${m.label.toLowerCase().replace(/\s/g,"-")}`}>
                  <div style={{fontSize:22,marginBottom:6}}>{m.icon}</div>
                  <div style={{display:"flex",alignItems:"baseline",gap:2,marginBottom:4}}>
                    <span style={{fontSize:28,fontWeight:900,color:m.color,lineHeight:1}}>{m.val}</span>
                    <span style={{fontSize:14,fontWeight:700,color:"rgba(255,255,255,0.4)"}}>{m.suffix}</span>
                  </div>
                  <div style={{fontSize:11,fontWeight:700,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.08em"}}>{m.label}</div>
                  <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",marginTop:2}}>{m.desc}</div>
                </div>
              ))}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:0,borderTop:"0.5px solid rgba(255,255,255,0.04)"}}>
              {[
                { label:"Total Residents",       val:overview?.gameHealth.totalResidents??0,        color:"rgba(255,255,255,0.7)" },
                { label:"Active Contractors",     val:overview?.gameHealth.activeContractors??0,     color:"rgba(255,255,255,0.7)" },
                { label:"Avg Contractor Streak",  val:`${overview?.gameHealth.avgContractorStreak??0}d`, color:"#ffb800" },
              ].map((m,i)=>(
                <div key={m.label} style={{padding:"12px 20px",borderRight:i<2?"0.5px solid rgba(255,255,255,0.04)":undefined,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                  <span style={{fontSize:11,color:"rgba(255,255,255,0.35)",fontWeight:600}}>{m.label}</span>
                  <span style={{fontSize:14,fontWeight:800,color:m.color}}>{m.val}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Cards */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:18,marginBottom:28}}>

            {/* Contractors */}
            <div className="ag-glass ag-stat-card ag-fade-up ag-d1" style={{padding:0}}>
              <div style={{padding:"18px 20px 14px",borderBottom:"0.5px solid rgba(255,255,255,0.04)"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:10,background:"rgba(59,130,246,0.12)",border:"0.5px solid rgba(59,130,246,0.25)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  </div>
                  <span style={{fontSize:14,fontWeight:800,color:"#fff",letterSpacing:-0.2}}>Contractors</span>
                  <span className="ag-tier-pill" style={{marginLeft:"auto",background:"rgba(59,130,246,0.1)",color:"#60a5fa",borderColor:"rgba(59,130,246,0.25)"}}>Active</span>
                </div>
              </div>
              <div style={{padding:"16px 20px 20px",display:"flex",flexDirection:"column",gap:12}}>
                <StatRow label="Active Contractors" val={stats?.contractors.totalActive??"—"}/>
                <StatRow label="With Achievements" val={stats?.contractors.withAchievements??"—"}/>
                <StatRow label="Avg Achievements" val={stats?stats.contractors.avgAchievementsPerContractor.toFixed(1):"—"}/>
                <StatRow label="Longest Streak" val={stats?`${stats.contractors.longestStreak} days 🔥`:"—"} color="#ffb800"/>
                <ProgBar pct={achRate} gradient="linear-gradient(90deg,#3b82f6,#60a5fa)"/>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:600}}>{achRate}% achievement rate</div>
              </div>
            </div>

            {/* Clients */}
            <div className="ag-glass ag-stat-card ag-fade-up ag-d2" style={{padding:0}}>
              <div style={{padding:"18px 20px 14px",borderBottom:"0.5px solid rgba(255,255,255,0.04)"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:10,background:"rgba(16,185,129,0.12)",border:"0.5px solid rgba(16,185,129,0.25)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                  </div>
                  <span style={{fontSize:14,fontWeight:800,color:"#fff",letterSpacing:-0.2}}>Clients</span>
                  <span className="ag-tier-pill" style={{marginLeft:"auto",background:"rgba(16,185,129,0.1)",color:"#34d399",borderColor:"rgba(16,185,129,0.25)"}}>Growing</span>
                </div>
              </div>
              <div style={{padding:"16px 20px 20px",display:"flex",flexDirection:"column",gap:12}}>
                <StatRow label="Active Clients" val={stats?.clients.totalActive??"—"}/>
                <StatRow label="With Achievements" val={stats?.clients.withAchievements??"—"}/>
                <StatRow label="Avg Campaigns" val={stats?stats.clients.avgCampaignsPerClient.toFixed(1):"—"}/>
                <StatRow label="Engagement Rate" val={stats?`${engRate}%`:"—"} color="#10b981"/>
                <ProgBar pct={engRate} gradient="linear-gradient(90deg,#10b981,#34d399)"/>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:600}}>{engRate}% engagement rate</div>
              </div>
            </div>

            {/* Scavenger Hunt */}
            <div className="ag-glass ag-stat-card ag-fade-up ag-d3" style={{padding:0}}>
              <div style={{padding:"18px 20px 14px",borderBottom:"0.5px solid rgba(255,255,255,0.04)"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{width:34,height:34,borderRadius:10,background:"rgba(255,184,0,0.12)",border:"0.5px solid rgba(255,184,0,0.25)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffb800" strokeWidth="2"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5C6 4 6 7 6 7"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5C18 4 18 7 18 7"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
                  </div>
                  <span style={{fontSize:14,fontWeight:800,color:"#fff",letterSpacing:-0.2}}>Scavenger Hunt</span>
                  <span className="ag-tier-pill" style={{marginLeft:"auto",background:"rgba(255,184,0,0.1)",color:"#ffb800",borderColor:"rgba(255,184,0,0.25)"}}>Live</span>
                </div>
              </div>
              <div style={{padding:"16px 20px 20px",display:"flex",flexDirection:"column",gap:12}}>
                <StatRow label="Participants" val={stats?.residents.totalParticipants??"—"}/>
                <StatRow label="Total Scans" val={stats?.residents.totalScans.toLocaleString()??"—"}/>
                <StatRow label="Avg Points" val={stats?Math.round(stats.residents.avgPointsPerParticipant):"—"}/>
                <StatRow label="Prizes Redeemed" val={stats?.residents.prizesRedeemed??"—"} color="#10b981"/>
                <ProgBar pct={prizeRate} gradient="linear-gradient(90deg,#ffb800,#fde68a)"/>
                <div style={{fontSize:10,color:"rgba(255,255,255,0.25)",fontWeight:600}}>{prizeRate}% prize redemption rate</div>
              </div>
            </div>
          </div>

          {/* Leaderboard + Achievements panel */}
          <div className="ag-glass ag-fade-up ag-d4" style={{padding:0,overflow:"hidden"}}>
            {/* Tab bar */}
            <div style={{padding:"20px 24px 0",borderBottom:"0.5px solid rgba(255,255,255,0.04)"}}>
              <div style={{display:"flex",alignItems:"center",gap:6,paddingBottom:16,flexWrap:"wrap"}}>
                {TABS.map(t=>(
                  <button key={t.id} className={`ag-tab-btn${tab===t.id?" ag-tab-active":""}`} onClick={()=>setTab(t.id)} data-testid={`tab-${t.id}`}>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tab content */}
            <div style={{padding:24}}>
              {tab==="contractors"&&(
                <div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
                    <h3 style={{fontSize:18,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>Top Contractors</h3>
                    <span className="ag-tier-pill" style={{background:"rgba(59,130,246,0.1)",color:"#60a5fa",borderColor:"rgba(59,130,246,0.2)",fontSize:11,padding:"4px 12px"}}>🏅 Jobs Completed</span>
                  </div>
                  <LBRows data={contractorLB} scoreLabel="jobs"/>
                </div>
              )}
              {tab==="clients"&&(
                <div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
                    <h3 style={{fontSize:18,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>Top Clients</h3>
                    <span className="ag-tier-pill" style={{background:"rgba(16,185,129,0.1)",color:"#34d399",borderColor:"rgba(16,185,129,0.2)",fontSize:11,padding:"4px 12px"}}>📊 Campaign Score</span>
                  </div>
                  <LBRows data={clientLB} scoreLabel="score"/>
                </div>
              )}
              {tab==="residents"&&(
                <div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:18}}>
                    <h3 style={{fontSize:18,fontWeight:800,color:"#fff",letterSpacing:-0.3}}>Top Hunters</h3>
                    <span className="ag-tier-pill" style={{background:"rgba(255,184,0,0.1)",color:"#ffb800",borderColor:"rgba(255,184,0,0.2)",fontSize:11,padding:"4px 12px"}}>🪙 Points</span>
                  </div>
                  <LBRows data={residentLB} scoreLabel="pts"/>
                </div>
              )}
              {tab==="achievements"&&<AchievementsPanel/>}
              {tab==="fraud"&&<FraudAlertsPanel alerts={overview?.alerts}/> }
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
