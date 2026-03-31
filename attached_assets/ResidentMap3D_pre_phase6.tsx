/**
 * ResidentMap3D — FlyerFi Hunt Mode
 * Google Maps JS API Map3DElement (maps3d beta) with Places-integrated basemap.
 * Same FlyerFi overlay as the 2D map.
 */
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import jsQR from "jsqr";
import { useGeolocationWatch }  from "../hooks/useGeolocationWatch";
import { useHaptics }           from "../hooks/useHaptics";
import { useReturnToApp }       from "../hooks/useReturnToApp";
import { useRewardSounds }      from "../hooks/useRewardSounds";
import { useVisibilityState }   from "../hooks/useVisibilityState";
import { track } from "../services/analytics";
import { log }   from "../services/logger";

declare global {
  interface Window {
    google: any;
    __ffMap3DInit?: () => void;
  }
}

/* ── types ─────────────────────────────────────────────────────────── */
interface Business {
  id: string;
  name: string;
  icon: string;
  address: string;
  lat: number;
  lng: number;
  rewardText: string;
  category: string;
  coins: number;
  proxRadiusM: number;
  distanceM?: number;
}
interface ScanResult {
  success: boolean;
  reason?: string;
  message?: string;
  earned_coins?: number;
  total_coins?: number;
  reward?: { code: string; text: string; business: string; expires_at: string };
  business?: { name: string; icon: string; address: string };
}
type Tier = "primary" | "secondary" | "tertiary";

/* ── palette ─────────────────────────────────────────────────────── */
function bizPalette(cat: string, owned: boolean) {
  if (owned)
    return {
      top: "#1e3a8a",
      bot: "#3b82f6",
      txt: "#fff",
      ptr: "#3b82f6",
      bg: "#1e40af",
    };
  const c = cat?.toLowerCase() ?? "";
  if (c.includes("food") || c.includes("restaurant") || c.includes("cafe"))
    return {
      top: "#92400e",
      bot: "#fbbf24",
      txt: "#78350f",
      ptr: "#fbbf24",
      bg: "#92400e",
    };
  if (
    c.includes("fit") ||
    c.includes("yoga") ||
    c.includes("gym") ||
    c.includes("wellness")
  )
    return {
      top: "#5b21b6",
      bot: "#c4b5fd",
      txt: "#4c1d95",
      ptr: "#c4b5fd",
      bg: "#5b21b6",
    };
  if (
    c.includes("entertain") ||
    c.includes("social") ||
    c.includes("bar") ||
    c.includes("music")
  )
    return {
      top: "#1e40af",
      bot: "#93c5fd",
      txt: "#1e3a8a",
      ptr: "#93c5fd",
      bg: "#1e40af",
    };
  if (
    c.includes("retail") ||
    c.includes("shop") ||
    c.includes("style") ||
    c.includes("fashion")
  )
    return {
      top: "#065f46",
      bot: "#6ee7b7",
      txt: "#064e3b",
      ptr: "#6ee7b7",
      bg: "#065f46",
    };
  return {
    top: "#854d0e",
    bot: "#fde68a",
    txt: "#713f12",
    ptr: "#fde68a",
    bg: "#92400e",
  };
}

/* ── canvas marker image for Google Maps markers ─────────────────── */
function makeMarkerImage(biz: Business, tier: Tier, owned: boolean): string {
  const pal = bizPalette(biz.category, owned);
  const s = tier === "primary" ? 1 : tier === "secondary" ? 0.88 : 0.72;
  const W = Math.round(96 * s),
    topH = Math.round(24 * s),
    botH = Math.round(26 * s),
    ptrH = 9;
  const H = topH + botH + ptrH;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.globalAlpha = tier === "tertiary" ? 0.55 : 1;

  const r = 6 * s;
  ctx.fillStyle = pal.top;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(W - r, 0);
  ctx.arcTo(W, 0, W, r, r);
  ctx.lineTo(W, topH);
  ctx.lineTo(0, topH);
  ctx.arcTo(0, 0, r, 0, r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.font = `900 ${Math.round(13 * s)}px Inter,sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(owned ? `✓ ${biz.coins}` : `${biz.coins}🪙`, W / 2, topH / 2);

  ctx.fillStyle = pal.bot;
  ctx.beginPath();
  ctx.moveTo(0, topH);
  ctx.lineTo(W, topH);
  ctx.lineTo(W, topH + botH - r);
  ctx.arcTo(W, topH + botH, W - r, topH + botH, r);
  ctx.lineTo(r, topH + botH);
  ctx.arcTo(0, topH + botH, 0, topH + botH - r, r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.txt;
  ctx.font = `800 ${Math.round(10 * s)}px Inter,sans-serif`;
  ctx.fillText(
    owned ? "✓ Owned" : biz.name.slice(0, 13),
    W / 2,
    topH + botH / 2,
  );

  ctx.fillStyle = pal.ptr;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8 * s, topH + botH);
  ctx.lineTo(W / 2, topH + botH + ptrH);
  ctx.lineTo(W / 2 + 8 * s, topH + botH);
  ctx.closePath();
  ctx.fill();

  return cv.toDataURL();
}

/* ── categories ─────────────────────────────────────────────────────── */
const CATEGORIES = [
  {
    icon: "🍔",
    label: "Food",
    keywords: ["food", "restaurant", "cafe", "pizza", "sushi", "dining", "eat"],
  },
  {
    icon: "🚗",
    label: "Auto",
    keywords: ["auto", "car", "vehicle", "garage", "tire", "motor"],
  },
  {
    icon: "🛒",
    label: "Grocery",
    keywords: ["grocery", "market", "supermarket", "store", "deli"],
  },
  {
    icon: "✂️",
    label: "Service",
    keywords: [
      "service",
      "salon",
      "spa",
      "barber",
      "clean",
      "repair",
      "health",
      "medical",
      "dental",
    ],
  },
  {
    icon: "👕",
    label: "Style",
    keywords: ["style", "fashion", "retail", "clothing", "shop", "boutique"],
  },
  {
    icon: "🎉",
    label: "Social",
    keywords: [
      "social",
      "entertainment",
      "bar",
      "music",
      "club",
      "event",
      "fitness",
      "gym",
      "yoga",
      "wellness",
    ],
  },
];

function getCategoryTheme(label: string) {
  const key = label.toLowerCase();
  if (key === "food")
    return {
      tint: "#fb923c",
      bg: "rgba(249,115,22,0.18)",
      activeBg: "rgba(249,115,22,0.24)",
      glow: "0 0 15px rgba(249,115,22,0.28)",
    };
  if (key === "auto")
    return {
      tint: "#60a5fa",
      bg: "rgba(59,130,246,0.18)",
      activeBg: "rgba(59,130,246,0.24)",
      glow: "0 0 15px rgba(59,130,246,0.28)",
    };
  if (key === "grocery")
    return {
      tint: "#4ade80",
      bg: "rgba(34,197,94,0.18)",
      activeBg: "rgba(34,197,94,0.24)",
      glow: "0 0 15px rgba(34,197,94,0.30)",
    };
  if (key === "service")
    return {
      tint: "#c084fc",
      bg: "rgba(168,85,247,0.18)",
      activeBg: "rgba(168,85,247,0.24)",
      glow: "0 0 15px rgba(168,85,247,0.28)",
    };
  if (key === "style")
    return {
      tint: "#34d399",
      bg: "rgba(16,185,129,0.18)",
      activeBg: "rgba(16,185,129,0.24)",
      glow: "0 0 15px rgba(16,185,129,0.28)",
    };
  return {
    tint: "#f472b6",
    bg: "rgba(236,72,153,0.18)",
    activeBg: "rgba(236,72,153,0.24)",
    glow: "0 0 15px rgba(236,72,153,0.28)",
  };
}
function catMatchesBiz(cat: string, idx: number) {
  if (!cat || cat === "any") return true;
  return CATEGORIES[idx].keywords.some((k) => cat.toLowerCase().includes(k));
}
function getDeviceId() {
  let id = localStorage.getItem("ff_device_id");
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2);
    localStorage.setItem("ff_device_id", id);
  }
  return id;
}
function loadOwnedIds() {
  try {
    return new Set<string>(
      JSON.parse(localStorage.getItem("ff_owned") || "[]"),
    );
  } catch {
    return new Set<string>();
  }
}

/* ── Google Maps API URL ─────────────────────────────────────────── */
const MAPS_API_URL = (key: string) =>
  `https://maps.googleapis.com/maps/api/js?key=${key}&v=beta&loading=async&libraries=maps3d,marker`;

/* ── CSS ─────────────────────────────────────────────────────────── */
const css = `
@keyframes ffPop { from{transform:scale(0.85) translateX(-50%);opacity:0} to{transform:scale(1) translateX(-50%);opacity:1} }
@keyframes ldGlow { from{box-shadow:0 0 28px rgba(59,130,246,0.35)} to{box-shadow:0 0 48px rgba(139,92,246,0.45)} }
@keyframes setSlide { from{transform:translateY(-20px);opacity:0} to{transform:translateY(0);opacity:1} }
@keyframes ffPulse { 0%,100%{transform:translate(-50%,-100%) scale(1)} 50%{transform:translate(-50%,-100%) scale(1.06)} }
@keyframes ringPulse { 0%{transform:translate(-50%,-30%) scale(1);opacity:0.45} 100%{transform:translate(-50%,-30%) scale(1.5);opacity:0} }
@keyframes coinBurst { 0%{transform:translate(var(--tx),var(--ty)) scale(0);opacity:1} 100%{transform:translate(calc(var(--tx)*3),calc(var(--ty)*3)) scale(1);opacity:0} }
:root{--brand:#3b82f6;--gold:#ffb800}

/* Root */
.ff3d-root{position:fixed;inset:0;background:#07080e;font-family:'Inter',system-ui,sans-serif;color:rgba(255,255,255,0.92);overflow:hidden}
#ff3d-map{position:absolute;inset:0;width:100%;height:100%}
.ff3d-atmo{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 30%,rgba(59,130,246,0.06) 0%,transparent 70%);pointer-events:none;z-index:1}
.ff3d-vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 40%,rgba(0,0,0,0.55) 100%);pointer-events:none;z-index:1}

/* HUD */
.ff-hud{position:fixed;top:0;left:0;right:0;z-index:80;background:rgba(7,10,20,0.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:0.5px solid rgba(255,255,255,0.08)}
.ff-hud-row{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 6px;gap:10px}
.ff-hud-drop{background:#1a1000;border:0.5px solid rgba(255,184,0,0.3);border-radius:10px;padding:6px 12px;flex-shrink:0}
.ff-drop-val{color:#ffb800;font-weight:800;font-size:14px;line-height:1}
.ff-drop-sub{color:rgba(255,255,255,0.4);font-size:10px;margin-top:2px}
.ff-bal{text-align:center}
.ff-bal-lbl,.ff-set-lbl{color:rgba(255,255,255,0.38);font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase}
.ff-bal-val{color:#fff;font-size:18px;font-weight:900;line-height:1.1}
.ff-set-hud{text-align:right;padding-left:12px;border-left:0.5px solid rgba(255,255,255,0.1)}
.ff-set-val{color:#a78bfa;font-size:18px;font-weight:900;line-height:1.1}
.ff-event-bar{display:flex;gap:6px;padding:0 14px 8px;overflow:hidden}
.ff-ev-pill{background:rgba(245,158,11,0.15);color:#f59e0b;border:0.5px solid rgba(245,158,11,0.3);border-radius:20px;padding:3px 9px;font-size:10px;font-weight:800;white-space:nowrap}
.ff-set-pill{background:rgba(167,139,250,0.14);color:#a78bfa;border:0.5px solid rgba(167,139,250,0.28);border-radius:20px;padding:3px 9px;font-size:10px;font-weight:800;white-space:nowrap}
.ff-qa-badge{font-size:9px;padding:3px 8px;border-radius:20px;background:rgba(245,158,11,0.15);border:0.5px solid rgba(245,158,11,0.3);color:#f59e0b;font-weight:700}
.ff-2d-link{margin-left:auto;flex-shrink:0;background:rgba(59,130,246,0.15);color:#60a5fa;font-size:10px;font-weight:800;padding:3px 10px;border-radius:20px;border:0.5px solid rgba(59,130,246,0.3);text-decoration:none;letter-spacing:0.5px}

/* Arrival banner */
.ff-arrival-banner{position:fixed;top:86px;left:50%;transform:translateX(-50%);z-index:25;background:rgba(16,185,129,0.16);color:#10b981;border:0.5px solid rgba(16,185,129,0.4);border-radius:999px;padding:5px 13px;font-size:11px;font-weight:800;white-space:nowrap;backdrop-filter:blur(12px)}

/* Markers */
.ff-marker{position:absolute;display:flex;flex-direction:column;align-items:center;z-index:20;transform:translate(-50%,-100%);cursor:pointer}
.ff-marker.primary{animation:ffPulse 2s ease-in-out infinite}
.ff-m-val{border-radius:8px 8px 0 0;padding:3px 12px;font-weight:900;font-size:13px;font-family:inherit}
.ff-m-name{border-radius:0 0 8px 8px;padding:2px 10px 3px;font-weight:700;font-size:9px;color:rgba(255,255,255,0.9);max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:center}
.ff-m-tail{width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent}
.ff-m-ring{width:44px;height:44px;border:1.5px solid;border-radius:50%;position:absolute;top:50%;left:50%;transform:translate(-50%,-30%);animation:ringPulse 1.8s ease-out infinite}

/* Mission card */
.ff-card{position:fixed;bottom:68px;left:12px;right:12px;z-index:81;background:rgba(11,13,22,0.92);border:0.5px solid rgba(255,255,255,0.12);border-radius:20px;padding:12px 14px 11px;box-shadow:0 -2px 32px rgba(0,0,0,0.5);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);animation:ffPop 0.2s cubic-bezier(0.34,1.56,0.64,1)}
.ff-card-mission-lbl{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.ff-card-mission-txt{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:rgba(255,255,255,0.3)}
.ff-status-pill{border-radius:999px;padding:3px 8px;font-size:9px;font-weight:800;letter-spacing:1px;text-transform:uppercase}
.ff-status-idle{background:rgba(136,135,128,0.2);color:#888780;border:0.5px solid rgba(136,135,128,0.3)}
.ff-status-navigating{background:rgba(55,138,221,0.2);color:#378ADD;border:0.5px solid rgba(55,138,221,0.35)}
.ff-status-arrived{background:rgba(186,117,23,0.2);color:#BA7517;border:0.5px solid rgba(186,117,23,0.35)}
.ff-status-eligible{background:rgba(16,185,129,0.18);color:#10b981;border:0.5px solid rgba(16,185,129,0.35)}
.ff-status-claimed{background:rgba(127,119,221,0.2);color:#7F77DD;border:0.5px solid rgba(127,119,221,0.35)}
.ff-card-r1{display:flex;align-items:center;gap:6px;margin-bottom:6px}
.ff-card-coins{font-size:24px;font-weight:900;color:#ffb800;line-height:1;flex-shrink:0}
.ff-card-name{font-size:17px;font-weight:800;color:#fff;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ff-badge-rare{background:linear-gradient(135deg,#4c1d95,#6d28d9);color:#fff;font-size:9px;font-weight:900;padding:3px 8px;border-radius:6px;flex-shrink:0;text-transform:uppercase;box-shadow:0 0 10px rgba(109,40,217,0.4)}
.ff-badge-set{background:linear-gradient(135deg,#78350f,#fbbf24);color:#000;font-size:9px;font-weight:900;padding:3px 8px;border-radius:6px;flex-shrink:0}
.ff-badge-owned{background:rgba(59,130,246,0.2);color:#60a5fa;font-size:9px;font-weight:700;padding:3px 8px;border-radius:6px;border:0.5px solid rgba(59,130,246,0.4);flex-shrink:0}
.ff-card-r2{display:flex;align-items:center;gap:6px;font-size:12px;color:rgba(255,255,255,0.45);margin-bottom:6px}
.ff-card-r3{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,0.4);margin-bottom:8px}
.ff-card-prog{height:5px;border-radius:99px;background:rgba(255,255,255,0.08);overflow:hidden;display:flex;gap:2px;margin-bottom:8px}
.ff-card-prog-seg{flex:1;background:#f59e0b;height:100%}
.ff-card-prog-seg-empty{flex:1;background:rgba(255,255,255,0.18);height:100%}
.ff-card-motiv{font-size:11px;color:rgba(255,255,255,0.35);margin-bottom:10px;line-height:1.5}
.ff-go-btn{width:100%;background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#fff;font-weight:800;font-size:15px;padding:11px 16px;border-radius:14px;border:0.5px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;font-family:inherit;text-decoration:none;transition:transform 0.13s}
.ff-go-btn:active{transform:scale(0.97)}
.ff-scan-btn{width:100%;background:linear-gradient(180deg,#34d399,#059669);color:#fff;font-weight:800;font-size:15px;padding:11px 16px;border-radius:14px;border:0.5px solid rgba(255,255,255,0.25);box-shadow:0 4px 20px rgba(16,185,129,0.35);display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;font-family:inherit;transition:transform 0.13s}
.ff-scan-btn:active{transform:scale(0.97)}
.ff-go-btn-maps{width:22px;height:22px;border-radius:5px;box-shadow:0 2px 6px rgba(0,0,0,0.25);object-fit:cover;flex-shrink:0}

/* SET COMPLETE banner */
.ff-set-banner{position:fixed;top:86px;left:16px;right:16px;z-index:90;animation:setSlide 0.4s cubic-bezier(0.34,1.56,0.64,1)}
.ff-set-top{background:#edf2f7;color:#16233f;font-weight:900;font-size:16px;text-align:center;padding:10px;border-radius:14px 14px 0 0;border:1px solid #d7dce5}
.ff-set-bot{background:#16233f;color:#fff;text-align:center;padding:10px 14px 12px;border-radius:0 0 14px 14px;border:1px solid rgba(255,255,255,0.1);border-top:none}

/* Category rail */
.ff-cats{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 8px calc(10px + env(safe-area-inset-bottom,0px));background:rgba(14,16,26,0.94);border-top:0.5px solid rgba(255,255,255,0.08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);position:fixed;bottom:0;left:0;right:0;z-index:40}
.ff-cat{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:5px 4px;border-radius:11px;cursor:pointer;opacity:0.55;transition:all 0.2s ease}
.ff-cat.active{opacity:1;background:rgba(255,255,255,0.04);border:0.5px solid rgba(251,146,60,0.35)}
.ff-cat.active::after{content:"";position:absolute;bottom:3px;left:50%;transform:translateX(-50%);width:12px;height:2px;border-radius:999px;background:currentColor;box-shadow:0 0 6px currentColor}
.ff-cat-ic{width:30px;height:30px;border-radius:50%;border:0.5px solid rgba(255,255,255,0.12);background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;font-size:13px;transition:all 0.18s}
.ff-cat-lbl{font-size:8px;font-weight:800;text-transform:uppercase;color:rgba(255,255,255,0.45);letter-spacing:0.5px}
.ff-cat.active .ff-cat-lbl{color:#fb923c}

/* Scan modal */
.ff-scan-overlay{position:fixed;inset:0;z-index:200;background:rgba(0,0,0,0.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;backdrop-filter:blur(8px)}
.ff-video-wrap{position:relative;border-radius:20px;overflow:hidden;border:2px solid rgba(59,130,246,0.4)}
.ff-scan-box{width:200px;height:200px;border:3px solid rgba(59,130,246,0.7);border-radius:16px;box-shadow:0 0 0 9999px rgba(0,0,0,0.4)}
.ff-scan-cancel{width:220px;padding:13px;border-radius:12px;border:0.5px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.52);font-family:inherit;font-size:14px;cursor:pointer}

/* Result overlay */
.ff-result-overlay{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.78);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px)}
.ff-result-card{background:#0d0f1a;border-radius:24px;padding:28px 22px;width:100%;max-width:340px;text-align:center;animation:ffPop 0.4s cubic-bezier(0.34,1.56,0.64,1)}
.ff-reward-code{font-family:monospace;font-size:18px;font-weight:700;padding:10px 20px;border-radius:12px;background:rgba(59,130,246,0.12);border:0.5px solid rgba(59,130,246,0.3);color:#3b82f6;margin-bottom:18px;letter-spacing:2px}
.ff-result-coin{display:inline-flex;align-items:center;gap:6px;padding:8px 18px;border-radius:20px;background:rgba(245,158,11,0.15);border:0.5px solid rgba(245,158,11,0.3);color:#f59e0b;font-size:18px;font-weight:800;margin-bottom:18px}
.ff-result-ok{width:100%;padding:13px;border-radius:13px;border:none;cursor:pointer;font-family:inherit;font-size:14px;font-weight:700;color:#fff;background:linear-gradient(135deg,#3b82f6,#1d4ed8)}

/* Loading */
.ff-loading{position:fixed;inset:0;z-index:300;background:#07080e;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
.ff-ld-logo{width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:36px;margin:0 auto 18px;animation:ldGlow 2s ease-in-out infinite alternate}
.ff-ld-title{font-size:22px;font-weight:800;letter-spacing:4px;color:#fff}
.ff-ld-sub{font-size:12px;color:rgba(255,255,255,0.4);letter-spacing:2px}
.ff-ld-msg{font-size:12px;color:rgba(255,255,255,0.3)}
.ff-ld-track{width:160px;height:3px;border-radius:2px;background:rgba(255,255,255,0.06);margin:0 auto 20px;overflow:hidden}
.ff-ld-fill{height:100%;border-radius:2px;background:#3b82f6;transition:width 0.5s ease}
`;

function ensureGoogleMapsLoaded(apiKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.maps?.importLibrary) {
      resolve();
      return;
    }

    const existing = document.getElementById("ff-gmaps-bootstrap");
    if (existing) {
      const check = window.setInterval(() => {
        if (window.google?.maps?.importLibrary) {
          window.clearInterval(check);
          resolve();
        }
      }, 100);
      setTimeout(() => {
        window.clearInterval(check);
        reject(new Error("Google Maps bootstrap loader timed out"));
      }, 10000);
      return;
    }

    const script = document.createElement("script");
    script.id = "ff-gmaps-bootstrap";
    script.text = `
      (g=>{var h,a,k,p="The Google Maps JavaScript API",c="google",l="importLibrary",q="__ib__",m=document,b=window;
      b=b[c]||(b[c]={});var d=b.maps||(b.maps={}),r=new Set,e=new URLSearchParams,
      u=()=>h||(h=new Promise(async(f,n)=>{await (a=m.createElement("script"));
      e.set("libraries",[...r]+"");
      for(k in g)e.set(k.replace(/[A-Z]/g,t=>"_"+t[0].toLowerCase()),g[k]);
      e.set("callback",c+".maps."+q);
      a.src=\`https://maps.\${c}apis.com/maps/api/js?\`+e;
      d[q]=f;
      a.onerror=()=>h=n(Error(p+" could not load."));
      m.head.append(a)}));
      d[l]?console.warn(p+" only loads once. Ignoring:",g):
      d[l]=(f,...n)=>r.add(f)&&u().then(()=>d[l](f,...n))})
      ({ key: "${apiKey}", v: "beta" });
    `;
    document.head.appendChild(script);

    const check = window.setInterval(() => {
      if (window.google?.maps?.importLibrary) {
        window.clearInterval(check);
        resolve();
      }
    }, 100);
    setTimeout(() => {
      window.clearInterval(check);
      reject(new Error("Google Maps bootstrap loader timed out"));
    }, 10000);
  });
}

export default function ResidentMap3D() {
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const rAFLoopRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const deviceId = useRef(getDeviceId());

  const [loading, setLoading] = useState(true);
  const [loadMsg, setLoadMsg] = useState("Requesting location...");
  const [loadPct, setLoadPct] = useState(10);
  const [mapError, setMapError] = useState("");
  const [noKey, setNoKey] = useState(false);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(
    null,
  );
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [scanning, setScanning] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [chosenBiz, setChosenBiz] = useState<Business | null>(null);
  const [coins, setCoins] = useState(() =>
    parseInt(localStorage.getItem("ff_coins") || "0"),
  );
  const [ownedIds, setOwnedIds] = useState<Set<string>>(loadOwnedIds);
  const [activeCat, setActiveCat] = useState(-1);
  const [showSetBanner, setShowSetBanner] = useState(false);
  const [activeEvents, setActiveEvents] = useState<any[]>([]);
  const [env] = useState(
    () => new URLSearchParams(window.location.search).get("env") || "prod",
  );
  const isDemo =
    env === "qa" ||
    new URLSearchParams(window.location.search).get("demo") === "1";

  const setSize = Math.min(3, businesses.length);
  const setProgress = ownedIds.size % setSize;
  const setsCompleted = Math.floor(ownedIds.size / setSize);
  const fmtD = (d?: number) =>
    d == null
      ? "?"
      : d < 1000
        ? `${Math.round(d)}m`
        : `${(d / 1000).toFixed(1)}km`;

  const sorted = useMemo(
    () =>
      [...businesses].sort(
        (a, b) => (a.distanceM ?? 9999) - (b.distanceM ?? 9999),
      ),
    [businesses],
  );
  function getTier(biz: Business): Tier {
    if (chosenBiz && biz.id === chosenBiz.id) return "primary";
    const idx = sorted.findIndex((b) => b.id === biz.id);
    return idx <= 1 ? "secondary" : "tertiary";
  }

  /* inject CSS */
  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = css;
    document.head.appendChild(el);
    return () => {
      try {
        document.head.removeChild(el);
      } catch {}
    };
  }, []);

  /* active events */
  useEffect(() => {
    fetch("/api/public/ff/events")
      .then((r) => (r.ok ? r.json() : []))
      .then(setActiveEvents)
      .catch(() => {});
  }, []);

  /* Phase 4-6: haptics, sounds, return-to-app, visibility */
  const haptics = useHaptics();
  const sounds  = useRewardSounds();
  const isVisible = useVisibilityState();

  useReturnToApp({
    onReturn: useCallback(() => {
      track("return_to_app");
    }, []),
  });

  /* GPS + businesses — Phase 6: continuous watch, 8m threshold */
  const loadBiz = useCallback(async (lat?: number, lng?: number) => {
    try {
      const url = lat != null
        ? `/api/businesses?lat=${lat}&lng=${lng}&radius=50000&env=${env}`
        : `/api/businesses?env=${env}`;
      const r = await fetch(url);
      const data: Business[] = await r.json();
      setBusinesses(data);
      return data;
    } catch (e) {
      log("error", "fetch_businesses_failed", { error: String(e) });
      return [];
    }
  }, [env]);

  /* Initial position + business load */
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        setUserPos({ lat, lng });
        setLoadMsg("Finding businesses near you...");
        setLoadPct(45);
        await loadBiz(lat, lng);
        setLoadPct(70);
        track("app_open", { lat, lng });
      },
      async () => {
        const lat = isDemo ? 27.854 : 27.9506,
          lng = isDemo ? -82.317 : -82.4572;
        setUserPos({ lat, lng });
        await loadBiz();
        setLoadPct(70);
        track("app_open_no_gps", {});
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [env, isDemo, loadBiz]);

  /* Continuous GPS watch — Phase 6: fires only every 8m, battery-conscious */
  useGeolocationWatch({
    minDistanceM: 8,
    onPosition: useCallback((pos) => {
      setUserPos(pos);
    }, []),
  });

  /* load Google Maps and init once userPos is known */
  useEffect(() => {
    if (!userPos) return;
    console.log("[3D] userPos set", userPos);

    const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setNoKey(true);
      setLoading(false);
      return;
    }

    setLoadMsg("Loading Google Maps 3D...");
    setLoadPct(75);

    const timeoutId = window.setTimeout(() => {
      if (!mapRef.current) {
        setMapError(
          "3D map timed out. Check API key, Maps JavaScript API, and referrer restrictions.",
        );
        setLoading(false);
      }
    }, 12000);

    const handleLoad = async () => {
      console.log("[3D] script loaded / handleLoad fired");
      console.log("[3D] window.google =", window.google);
      console.log("[3D] window.google.maps =", window.google?.maps);
      console.log(
        "[3D] typeof importLibrary =",
        typeof window.google?.maps?.importLibrary,
      );
      console.log("[3D] maps3d namespace =", window.google?.maps?.maps3d);
      try {
        await buildMap(apiKey);
      } finally {
        window.clearTimeout(timeoutId);
      }
    };

    const handleError = () => {
      console.error("[3D] Google Maps script failed to load");
      setMapError(
        "Failed to load Google Maps. Check that the Maps JavaScript API is enabled for your key.",
      );
      setLoading(false);
      window.clearTimeout(timeoutId);
    };

    /* -- existing script check -- */
    const existingScript = document.getElementById("ff-gmap-script");

    if (existingScript) {
      if (window.google?.maps && !window.google.maps.importLibrary) {
        console.warn(
          "[3D] Existing Maps loaded WITHOUT importLibrary — removing stale script, re-injecting async loader",
        );
        existingScript.remove();
      } else if (window.google?.maps?.importLibrary) {
        console.log(
          "[3D] Maps already loaded with importLibrary — calling handleLoad directly",
        );
        handleLoad();
        return () => window.clearTimeout(timeoutId);
      } else {
        console.log(
          "[3D] Script in DOM but not yet loaded — attaching listeners",
        );
        existingScript.addEventListener("load", handleLoad, { once: true });
        existingScript.addEventListener("error", handleError, { once: true });
        return () => window.clearTimeout(timeoutId);
      }
    }

    const scriptSrc = MAPS_API_URL(apiKey);
    console.log("[3D] injecting script:", scriptSrc);
    const script = document.createElement("script");
    script.id = "ff-gmap-script";
    script.src = scriptSrc;
    script.defer = true;
    script.onload = handleLoad;
    script.onerror = handleError;
    document.head.appendChild(script);

    return () => window.clearTimeout(timeoutId);
  }, [userPos]);

  async function buildMap(_apiKey: string) {
    if (!mapDivRef.current || mapRef.current || !userPos) return;
    setLoadMsg("Building photorealistic 3D scene...");
    setLoadPct(88);
    try {
      mapDivRef.current.innerHTML = "";
      const map3d = document.createElement("gmp-map-3d") as any;
      map3d.setAttribute("center", `${userPos.lat},${userPos.lng},0`);
      map3d.setAttribute("range", "700");
      map3d.setAttribute("tilt", "67.5");
      map3d.setAttribute("heading", "15");
      map3d.setAttribute("mode", "HYBRID");
      map3d.style.cssText = "width:100%;height:100%;display:block;";
      mapDivRef.current.appendChild(map3d);
      mapRef.current = map3d;
      console.log("[3D] map appended");
      buildNativeMarkers(map3d, businesses, chosenBiz, ownedIds);
      setTimeout(() => {
        if (businesses.length > 0) {
          const b = businesses[0];
          setChosenBiz(b);
          map3d.setAttribute("center", `${b.lat},${b.lng},0`);
          map3d.setAttribute("range", "500");
          map3d.setAttribute("tilt", "55");
        }
      }, 800);
      setLoadPct(100);
      setTimeout(() => setLoading(false), 500);
    } catch (e: any) {
      console.error("[3D] buildMap error:", e);
      setMapError(e?.message || "Failed to initialize 3D map");
      setLoading(false);
    }
  }

  function buildNativeMarkers(
    map3d: any,
    bizList: Business[],
    chosen: Business | null,
    owned: Set<string>,
  ) {
    markersRef.current.forEach((m) => {
      try {
        m.remove();
      } catch {}
    });
    markersRef.current.clear();
    const pinColor = (cat: string) => {
      const c = cat?.toLowerCase() ?? "";
      if (c.includes("food") || c.includes("cafe") || c.includes("restaurant"))
        return "#f59e0b";
      if (c.includes("auto") || c.includes("car")) return "#3b82f6";
      if (c.includes("grocery") || c.includes("market") || c.includes("store"))
        return "#10b981";
      if (c.includes("service") || c.includes("salon") || c.includes("repair"))
        return "#8b5cf6";
      if (c.includes("style") || c.includes("fashion") || c.includes("retail"))
        return "#ec4899";
      if (c.includes("social") || c.includes("bar") || c.includes("event"))
        return "#f43f5e";
      return "#708bfc";
    };
    bizList.forEach((biz) => {
      const isOwned = owned.has(biz.id);
      const isChosen = chosen?.id === biz.id;
      const isRare = biz.coins >= 40;
      const bg = isChosen
        ? "#f59e0b"
        : isOwned
          ? "#3b82f6"
          : isRare
            ? "#f43f5e"
            : pinColor(biz.category);
      const scale = isChosen
        ? "1.5"
        : isRare
          ? "1.25"
          : isOwned
            ? "0.85"
            : "1.0";
      const marker = document.createElement("gmp-marker-3d") as any;
      marker.setAttribute("position", `${biz.lat},${biz.lng},0`);
      marker.setAttribute("altitude-mode", "clamp-to-ground");
      marker.setAttribute("title", biz.name);
      const pin = document.createElement("gmp-pin-element");
      pin.setAttribute("background", bg);
      pin.setAttribute("border-color", bg);
      pin.setAttribute("glyph", `$${biz.coins}`);
      pin.setAttribute("glyph-color", "#ffffff");
      pin.setAttribute("scale", scale);
      pin.setAttribute("slot", "default");
      marker.appendChild(pin);
      marker.addEventListener("click", () => setChosenBiz(biz));
      map3d.appendChild(marker);
      markersRef.current.set(biz.id, marker);
    });
    /* Also build HTML overlay pins */
    buildOverlayMarkers(bizList, chosen, owned, pinColor);
  }

  function buildOverlayMarkers(
    bizList: Business[],
    chosen: Business | null,
    owned: Set<string>,
    pinColor: (cat: string) => string,
  ) {
    const overlay = document.getElementById("ff-overlay");
    if (!overlay) return;
    overlay.querySelectorAll(".ff-m-pin").forEach((el) => el.remove());
    bizList.forEach((biz) => {
      const isOwned = owned.has(biz.id);
      const isChosen = chosen?.id === biz.id;
      const isRare = biz.coins >= 40;
      const accent = isChosen
        ? "#f59e0b"
        : isOwned
          ? "#3b82f6"
          : isRare
            ? "#f43f5e"
            : pinColor(biz.category);
      const bg = isChosen
        ? "rgba(245,158,11,0.95)"
        : isOwned
          ? "rgba(30,58,138,0.92)"
          : isRare
            ? "rgba(127,29,29,0.92)"
            : "rgba(7,10,20,0.92)";
      const scale = isChosen ? 1.2 : isRare ? 1.05 : isOwned ? 0.85 : 1;
      const pin = document.createElement("div");
      pin.className = "ff-m-pin";
      pin.dataset.lat = String(biz.lat);
      pin.dataset.lng = String(biz.lng);
      pin.dataset.id = biz.id;
      pin.style.transform = `translate(-50%,-100%) scale(${scale})`;
      pin.style.transformOrigin = "bottom center";
      pin.style.opacity = isOwned ? "0.7" : "1";
      pin.innerHTML = `
        <div style="background:${bg};border:2px solid ${accent};border-radius:8px 8px 0 0;padding:3px 10px;min-width:60px;text-align:center;color:${isChosen ? "#000" : "#fff"};font-weight:900;font-size:13px;font-family:Inter,sans-serif;box-shadow:0 0 ${isChosen || isRare ? "16px" : "6px"} ${accent}88;">${isOwned ? "✓" : "$"}${biz.coins}</div>
        <div style="background:${accent}22;border:2px solid ${accent};border-top:none;border-radius:0 0 8px 8px;padding:2px 10px 3px;min-width:60px;text-align:center;color:rgba(255,255,255,0.85);font-weight:700;font-size:9px;font-family:Inter,sans-serif;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${isOwned ? "Owned" : biz.name.slice(0, 12)}</div>
        <div style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:7px solid ${accent};"></div>`;
      pin.addEventListener("click", () => setChosenBiz(biz));
      overlay.appendChild(pin);
    });
    startOverlayLoop();
  }

  function startOverlayLoop() {
    if (rAFLoopRef.current) cancelAnimationFrame(rAFLoopRef.current);
    function frame() {
      const map3d = mapRef.current;
      const overlay = document.getElementById("ff-overlay");
      if (!map3d || !overlay) {
        rAFLoopRef.current = requestAnimationFrame(frame);
        return;
      }
      const centerStr = map3d.getAttribute("center") || "";
      const parts = centerStr.split(",").map(Number);
      const clat = parts[0] || 0,
        clng = parts[1] || 0;
      const range = parseFloat(map3d.getAttribute("range") || "700");
      const tiltDeg = parseFloat(map3d.getAttribute("tilt") || "67.5");
      const headDeg = parseFloat(map3d.getAttribute("heading") || "0");
      const t = (tiltDeg * Math.PI) / 180,
        h = (headDeg * Math.PI) / 180;
      const camE = -range * Math.sin(t) * Math.sin(h);
      const camN = -range * Math.sin(t) * Math.cos(h);
      const camU = range * Math.cos(t);
      const fwdE = -camE / range,
        fwdN = -camN / range,
        fwdU = -camU / range;
      const rLen = Math.sqrt(fwdN * fwdN + fwdE * fwdE) || 1;
      const rE = fwdN / rLen,
        rN = -fwdE / rLen;
      const uE = rN * fwdU,
        uN = -rE * fwdU,
        uU = rE * fwdN - rN * fwdE;
      const W = overlay.clientWidth || window.innerWidth;
      const H = overlay.clientHeight || window.innerHeight;
      const fovFactor = Math.tan((45 * Math.PI) / 180 / 2);
      overlay
        .querySelectorAll<HTMLElement>(".ff-m-pin[data-lat]")
        .forEach((el) => {
          const bizLat = parseFloat(el.dataset.lat || "0");
          const bizLng = parseFloat(el.dataset.lng || "0");
          const dE =
            (bizLng - clng) * 111320 * Math.cos((clat * Math.PI) / 180);
          const dN = (bizLat - clat) * 110540;
          const vE = dE - camE,
            vN = dN - camN,
            vU = 0 - camU;
          const vRight = vE * rE + vN * rN;
          const vUp = vE * uE + vN * uN + vU * uU;
          const vDepth = vE * fwdE + vN * fwdN + vU * fwdU;
          if (vDepth <= 0) {
            el.style.visibility = "hidden";
            return;
          }
          const ndcX = vRight / vDepth / fovFactor / (W / H);
          const ndcY = vUp / vDepth / fovFactor;
          const sx = (ndcX + 1) * 0.5 * W,
            sy = (1 - ndcY) * 0.5 * H;
          el.style.visibility = "";
          el.style.left = `${sx}px`;
          el.style.top = `${sy}px`;
        });
      rAFLoopRef.current = requestAnimationFrame(frame);
    }
    rAFLoopRef.current = requestAnimationFrame(frame);
  }

  /* Refresh markers when state changes after map ready */
  useEffect(() => {
    const map3d = mapRef.current;
    if (!map3d || loading) return;
    buildNativeMarkers(map3d, businesses, chosenBiz, ownedIds);
    if (chosenBiz)
      map3d.setAttribute("center", `${chosenBiz.lat},${chosenBiz.lng},0`);
  }, [chosenBiz, ownedIds, businesses, loading]);

  /* Category filter — hide markers + auto-select nearest visible */
  useEffect(() => {
    markersRef.current.forEach((marker, bizId) => {
      const biz = businesses.find((b) => b.id === bizId);
      const visible =
        activeCat === -1 || !biz || catMatchesBiz(biz.category, activeCat);
      marker.hidden = !visible;
    });
    /* Also hide overlay pins */
    const overlay = document.getElementById("ff-overlay");
    if (overlay) {
      overlay
        .querySelectorAll<HTMLElement>(".ff-m-pin[data-lat]")
        .forEach((el) => {
          const bizId = el.dataset.id;
          const biz = bizId ? businesses.find((b) => b.id === bizId) : null;
          const visible =
            !biz || activeCat === -1 || catMatchesBiz(biz.category, activeCat);
          el.style.display = visible ? "" : "none";
        });
    }
    const visible =
      activeCat === -1
        ? sorted
        : sorted.filter((b) => catMatchesBiz(b.category, activeCat));
    if (visible.length > 0) setChosenBiz(visible[0]);
  }, [activeCat, businesses]);

  /* Cancel RAF loop on unmount */
  useEffect(() => {
    return () => {
      if (rAFLoopRef.current) cancelAnimationFrame(rAFLoopRef.current);
    };
  }, []);

  /* QR scanner */
  const stopScanner = useCallback(() => {
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setScanning(false);
  }, []);

  const startScanner = useCallback(async () => {
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        const cv = canvasRef.current!;
        const ctx = cv.getContext("2d")!;
        const scan = () => {
          const v = videoRef.current;
          if (!v || v.readyState < 2) {
            scanLoopRef.current = requestAnimationFrame(scan);
            return;
          }
          cv.width = v.videoWidth;
          cv.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const code = jsQR(
            ctx.getImageData(0, 0, cv.width, cv.height).data,
            cv.width,
            cv.height,
          );
          if (code?.data) {
            stopScanner();
            handleQRCode(code.data);
          } else scanLoopRef.current = requestAnimationFrame(scan);
        };
        scanLoopRef.current = requestAnimationFrame(scan);
      }, 300);
    } catch {
      stopScanner();
      alert("Camera access denied.");
    }
  }, [stopScanner]);

  const handleQRCode = useCallback(
    async (data: string) => {
      let nonce = data;
      const match = data.match(/\/scan\/[^/]+\/([^/?#]+)/);
      if (match) nonce = match[1];
      try {
        const body: Record<string, unknown> = {
          nonce,
          device_id: deviceId.current,
          env,
        };
        if (userPos) {
          body.lat = userPos.lat;
          body.lng = userPos.lng;
        }
        const r = await fetch("/api/scan/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        handleScanResult(await r.json(), chosenBiz?.id);
      } catch {
        setScanResult({
          success: false,
          reason: "network",
          message: "Network error. Try again.",
        });
      }
    },
    [userPos, env, chosenBiz],
  );

  const simulateScan = useCallback(
    async (biz: Business) => {
      setSimulating(true);
      try {
        const body: Record<string, unknown> = {
          businessId: biz.id,
          device_id: deviceId.current,
        };
        if (userPos) {
          body.lat = userPos.lat;
          body.lng = userPos.lng;
        }
        const r = await fetch("/api/scan/demo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        handleScanResult(await r.json(), biz.id);
      } catch {
        setScanResult({
          success: false,
          reason: "network",
          message: "Network error.",
        });
      } finally {
        setSimulating(false);
      }
    },
    [userPos],
  );

  function handleScanResult(result: ScanResult, bizId?: string) {
    setScanResult(result);
    if (result.success) {
      haptics.success();
      sounds.play("reward");
      track("scan_completed", { businessId: bizId, coins: result.earned_coins });
      if (result.total_coins !== undefined) {
        setCoins(result.total_coins);
        localStorage.setItem("ff_coins", String(result.total_coins));
      }
      if (bizId) {
        setOwnedIds((prev) => {
          const next = new Set(prev);
          next.add(bizId);
          localStorage.setItem("ff_owned", JSON.stringify([...next]));
          const sz = Math.min(3, businesses.length);
          if (sz > 0 && next.size % sz === 0) {
            setShowSetBanner(true);
            setTimeout(() => setShowSetBanner(false), 4000);
            haptics.setComplete();
            sounds.play("setComplete");
            track("set_complete", { ownedCount: next.size });
          }
          return next;
        });
      }
    } else {
      track("scan_failed", { businessId: bizId, reason: result.reason });
    }
  }

  const chosen = chosenBiz ?? sorted[0] ?? null;
  const isSetCompleter =
    chosen && setSize > 0 && (setProgress + 1) % setSize === 0;
  const showUI = !loading && !noKey && !mapError;

  /* ── SINGLE RENDER — map div is always in DOM so buildMap can attach ── */
  return (
    <div className="ff3d-root">
      <style>{css}</style>

      {/* Google Maps 3D container — always mounted */}
      <div id="ff3d-map" ref={mapDivRef} />
      {/* HTML overlay for custom markers */}
      <div id="ff-overlay" />

      {/* atmospheric overlays — only once map is live */}
      {showUI && <div className="ff3d-atmo" />}
      {showUI && <div className="ff3d-vignette" />}

      {/* ── NO KEY OVERLAY ── */}
      {noKey && (
        <div className="ff-loading">
          <div className="ff-ld-logo">🗺️</div>
          <div className="ff-ld-title" style={{ color: "#f59e0b" }}>
            API Key Required
          </div>
          <div className="ff-ld-sub">Google Maps Platform</div>
          <div className="ff-ld-msg" style={{ maxWidth: 320, lineHeight: 1.7 }}>
            Set{" "}
            <code style={{ color: "#60a5fa" }}>VITE_GOOGLE_MAPS_API_KEY</code>{" "}
            and enable the <strong>Maps JavaScript API</strong> in Google Cloud
            Console.
          </div>
          <div
            style={{
              display: "flex",
              gap: 10,
              marginTop: 8,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <a
              href="https://console.cloud.google.com/google/maps-apis/api-list"
              target="_blank"
              rel="noreferrer"
              style={{
                background: "#3b82f6",
                color: "#fff",
                padding: "10px 20px",
                borderRadius: 10,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Open Google Cloud ↗
            </a>
            <a
              href="/resident"
              style={{
                background: "rgba(255,255,255,0.08)",
                color: "#fff",
                padding: "10px 20px",
                borderRadius: 10,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              ← 2D Map
            </a>
          </div>
        </div>
      )}

      {/* ── LOADING OVERLAY ── */}
      {loading && !noKey && (
        <div className="ff-loading">
          <div className="ff-ld-logo">🌆</div>
          <div className="ff-ld-title">
            FLYER<span style={{ color: "#3b82f6" }}>FI</span>
          </div>
          <div className="ff-ld-sub">3D Hunt Mode</div>
          <div className="ff-ld-msg">{loadMsg}</div>
          <div className="ff-ld-track">
            <div className="ff-ld-fill" style={{ width: `${loadPct}%` }} />
          </div>
          <a
            href="/resident"
            style={{
              fontSize: 12,
              color: "rgba(255,255,255,0.28)",
              textDecoration: "none",
              marginTop: 4,
            }}
          >
            ← Back to 2D Map
          </a>
        </div>
      )}

      {/* ── ERROR STATE — shown when loading finishes with an error ── */}
      {!loading && !noKey && mapError && (
        <div className="ff-loading">
          <div
            className="ff-ld-logo"
            style={{
              background: "linear-gradient(135deg,#f43f5e,#b91c1c)",
              animation: "none",
            }}
          >
            ⚠️
          </div>
          <div className="ff-ld-title" style={{ color: "#f43f5e" }}>
            3D Map Error
          </div>
          <div className="ff-ld-sub">Could not load photorealistic view</div>
          <div
            className="ff-ld-msg"
            style={{
              maxWidth: 320,
              lineHeight: 1.7,
              color: "rgba(255,255,255,0.65)",
            }}
          >
            {mapError}
          </div>
          <div
            style={{
              display: "flex",
              gap: 10,
              marginTop: 16,
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <a
              href="/resident"
              style={{
                background: "linear-gradient(to bottom,#3ecf6e,#1a8f45)",
                color: "#fff",
                padding: "12px 24px",
                borderRadius: 12,
                fontWeight: 900,
                fontSize: 16,
                textDecoration: "none",
                border: "none",
                borderBottom: "3px solid #126630",
              }}
            >
              Open 2D Map
            </a>
            <a
              href="https://console.cloud.google.com/google/maps-apis/api-list"
              target="_blank"
              rel="noreferrer"
              style={{
                background: "rgba(59,130,246,0.15)",
                color: "#60a5fa",
                padding: "12px 20px",
                borderRadius: 12,
                fontWeight: 700,
                fontSize: 14,
                textDecoration: "none",
                border: "1px solid rgba(59,130,246,0.3)",
              }}
            >
              Google Cloud ↗
            </a>
          </div>
        </div>
      )}

      {/* ── TOP HUD ── */}
      {showUI && (
        <div className="ff-hud">
          <div className="ff-hud-row">
            <div className="ff-hud-drop" style={{flexShrink:0}}>
              <span style={{ fontSize: 20, lineHeight: 1 }}>🪙</span>
              <div>
                <div className="ff-hud-drop-val">
                  {chosen ? `${chosen.coins} DROP` : "HUNT MODE"}
                </div>
                <div className="ff-hud-drop-timer">
                  {chosen?.name ?? "Find a business"}
                </div>
              </div>
            </div>
            <div className="ff-hud-bal">
              <div className="ff-hud-bal-lbl">Balance</div>
              <div className="ff-hud-bal-val">{coins}🪙</div>
            </div>
            <div className="ff-hud-set">
              <div className="ff-hud-set-lbl">Set</div>
              <div
                className="ff-hud-set-val"
                style={{ color: setsCompleted > 0 ? "#fbbf24" : "#fefefd" }}
              >
                {setProgress}/{setSize}
              </div>
            </div>
            {env === "qa" && (
              <div className="ff-qa-badge" style={{ marginLeft: 6 }}>
                QA
              </div>
            )}
          </div>
          <div className="ff-sub-bar">
            {activeEvents.map((ev) => {
              const icon =
                ev.type === "bonus_multiplier"
                  ? "⚡"
                  : ev.type === "lucky_scan"
                    ? "🎲"
                    : ev.type === "streak_bonus"
                      ? "🔥"
                      : "🎁";
              const color =
                ev.type === "bonus_multiplier"
                  ? "#f59e0b"
                  : ev.type === "lucky_scan"
                    ? "#8b5cf6"
                    : ev.type === "streak_bonus"
                      ? "#ef4444"
                      : "#10b981";
              return (
                <div
                  key={ev.id}
                  className="ff-ev-pill"
                  style={{
                    background: `${color}18`,
                    color,
                    border: `1px solid ${color}35`,
                  }}
                >
                  {icon} {ev.name}
                </div>
              );
            })}
            <a href="/resident" className="ff-2d-link">
              ← 2D Map
            </a>
          </div>
        </div>
      )}

      {/* ── SET COMPLETE BANNER ── */}
      {showUI && showSetBanner && (
        <div className="ff-set-banner">
          <div className="ff-set-top">SET COMPLETE!</div>
          <div className="ff-set-bot">
            <div
              style={{
                fontSize: 13,
                color: "rgba(255,255,255,0.8)",
                fontWeight: 600,
              }}
            >
              Community Set:{" "}
              <strong>
                {setSize}/{setSize}
              </strong>
            </div>
            <div className="ff-set-bonus">+BONUS COINS</div>
          </div>
        </div>
      )}

      {/* ── ARRIVAL BANNER ── */}
      {showUI && proximity && proximity.canScan && (
        <div className="ff-arrival-banner">
          ✅ In range — scan now to claim reward
        </div>
      )}

      {/* ── MERCHANT CARD — floats above category rail ── */}
      {showUI &&
        businesses.length > 0 &&
        chosen &&
        (() => {
          const isRare = chosen.coins >= 40;
          const isOwned = ownedIds.has(chosen.id);
          const isBonus = chosen.coins >= 25 && !isRare;
          const catIcon =
            CATEGORIES.find((c) =>
              c.keywords.some((k) =>
                (chosen.category ?? "").toLowerCase().includes(k),
              ),
            )?.icon ?? "🏪";
          const coinColor = isRare
            ? "#f43f5e"
            : isOwned
              ? "#60a5fa"
              : "#ffb800";
          return (
            <div className="ff-card">
              <div className="ff-card-mission-lbl">
                <span className="ff-card-mission-txt">Current Mission</span>
                <span className={
                  proximity && proximity.canScan ? "ff-status-pill ff-status-eligible" :
                  "ff-status-pill ff-status-idle"
                }>{proximity && proximity.canScan ? "SCAN NOW" : "MISSION"}</span>
              </div>
              <div className="ff-card-r1">
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    <span
                      className="ff-card-coins"
                      style={{ color: coinColor }}
                    >
                      +{chosen.coins}
                    </span>
                    <span style={{ fontSize: 34, lineHeight: 1 }}>🪙</span>
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="ff-card-name">{chosen.name}</div>
                    <div
                      className="ff-card-r2"
                      style={{ marginBottom: 0, marginTop: 6 }}
                    >
                      <span style={{ fontSize: 16 }}>{catIcon}</span>
                      <span>{chosen.category || "Location"}</span>
                    </div>
                  </div>
                </div>
                {isRare && <span className="ff-badge-rare">RARE</span>}
                {isOwned && (
                  <span className="ff-badge-owned">✓ Owned</span>
                )}
                {!isRare && !isOwned && isBonus && (
                  <span className="ff-badge-set">⚡ Bonus</span>
                )}
              </div>
              <div className="ff-card-r3">
                <span className="ff-card-reward">
                  {chosen.rewardText || "Claim reward"}
                </span>
                <span className="ff-card-dist">{fmtD(chosen.distanceM)}</span>
              </div>
              {setSize > 0 && (
                <div className="ff-card-prog">
                  {Array.from({ length: setSize }, (_, i) => (
                    <div
                      key={i}
                      className={
                        i < setProgress
                          ? "ff-card-prog-seg"
                          : "ff-card-prog-seg-empty"
                      }
                    />
                  ))}
                </div>
              )}
              {isDemo ? (
                <button
                  className="ff-go-btn"
                  onClick={() => simulateScan(chosen)}
                  disabled={simulating}
                  data-testid="button-go-there"
                >
                  <span className="ff-go-btn-arrow">
                    {simulating ? "⏳" : "⚡"}
                  </span>
                  <span>{simulating ? "Scanning…" : "Simulate"}</span>
                </button>
              ) : (
                <a
                  className="ff-go-btn"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${chosen.lat},${chosen.lng}&travelmode=walking&dir_action=navigate`}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="button-go-there"
                >
                  <span className="ff-go-btn-arrow">→</span>
                  <img
                    className="ff-go-btn-maps"
                    src="https://www.gstatic.com/images/branding/product/2x/maps_96dp.png"
                    alt="Maps"
                  />
                  <span>Go There</span>
                </a>
              )}
            </div>
          );
        })()}

      {/* ── CATEGORY RAIL — pinned to bottom ── */}
      {showUI && businesses.length > 0 && (
        <div className="ff-cats">
            {CATEGORIES.map((c, i) => {
              const isActive = activeCat === i;
              const theme = getCategoryTheme(c.label);
              return (
                <div
                  key={c.label}
                  className={`ff-cat${isActive ? " active" : ""}`}
                  onClick={() => { const next = isActive ? -1 : i; setActiveCat(next); if (next                   === -1) setChosenBiz(null); }}
                  data-testid={`cat-${c.label.toLowerCase()}`}
                  style={{
                    color: isActive ? theme.tint : undefined,
                    background: isActive
                      ? "rgba(255,255,255,0.04)"
                      : "transparent",
                    border: isActive
                      ? `1px solid ${theme.tint}4d`
                      : "1px solid transparent",
                    boxShadow: isActive
                      ? `inset 0 0 10px ${theme.tint}22`
                      : "none",
                  }}
                >
                  <div
                    className="ff-cat-ic"
                    style={{
                      color: theme.tint,
                      background: isActive ? theme.activeBg : theme.bg,
                      borderColor: isActive
                        ? `${theme.tint}88`
                        : "rgba(255,255,255,0.14)",
                      boxShadow: isActive ? theme.glow : "none",
                    }}
                  >
                    {c.icon}
                  </div>
                  <div
                    className="ff-cat-lbl"
                    style={{ color: isActive ? theme.tint : undefined }}
                  >
                    {c.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showUI && businesses.length === 0 && (
        <div className="ff-bottom" style={{ padding: "18px 16px 28px", textAlign: "center" }}>
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            No stops near you.{" "}
            {env !== "qa" && <a href="?env=qa" style={{ color: "#3b82f6" }}>Try QA mode</a>}
          </div>
        </div>
      )}

      {/* ── QR SCANNER ── */}
      {scanning && (
        <div className="ff-scanner-modal">
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div className="ff-scanner-inner">
            <div className="ff-scanner-label">
              Point camera at the QR code on the flyer
            </div>
            <div className="ff-video-wrap">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{ borderRadius: 18 }}
              />
              <div className="ff-scan-overlay">
                <div className="ff-scan-box" />
              </div>
            </div>
            <button className="ff-scan-cancel" onClick={stopScanner}>
              Cancel
            </button>
        </div>
      )}

      {/* ── SCAN RESULT ── */}
      {scanResult && (
        <div className="ff-result-overlay">
          <div
            className="ff-result-card"
            style={{
              border: scanResult.success
                ? "1px solid rgba(16,185,129,0.3)"
                : "1px solid rgba(244,63,94,0.3)",
            }}
          >
            <div className="ff-result-emoji">
              {scanResult.success
                ? "🎉"
                : scanResult.reason === "daily_limit"
                  ? "⏳"
                  : scanResult.reason === "proximity"
                    ? "📍"
                    : "❌"}
            </div>
            <div
              className="ff-result-title"
              style={{ color: scanResult.success ? "#10b981" : "#f43f5e" }}
            >
              {scanResult.success ? "Reward Unlocked!" : "Not Validated"}
            </div>
            <div className="ff-result-sub">
              {scanResult.success
                ? `You're at ${scanResult.business?.name || chosen?.name}`
                : scanResult.message}
            </div>
            {scanResult.success && scanResult.earned_coins != null && (
              <div className="ff-result-coin">
                🪙 +{scanResult.earned_coins} coins
              </div>
            )}
            {scanResult.reward && (
              <>
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.5)",
                    marginBottom: 6,
                  }}
                >
                  Your reward code
                </div>
                <div className="ff-reward-code">{scanResult.reward.code}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: "rgba(255,255,255,0.45)",
                    marginBottom: 18,
                  }}
                >
                  Show at {scanResult.reward.business} · Expires in 24h
                </div>
              </>
            )}
            <button
              className="ff-result-ok"
              onClick={() => setScanResult(null)}
            >
              {scanResult.success ? "Awesome!" : "Got it"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

