/**
 * ResidentMap3D — FlyerFi Hunt Mode
 * Google Maps JS API Map3DElement (maps3d beta) with Places-integrated basemap.
 * Same FlyerFi overlay as the 2D map.
 */
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import jsQR from "jsqr";
import { useGeolocationWatch } from "../../hooks/useGeolocationWatch";
import { useHaptics } from "../../hooks/useHaptics";
import { useReturnToApp } from "../../hooks/useReturnToApp";
import { useRewardSounds } from "../../hooks/useRewardSounds";
import { useVisibilityState } from "../../hooks/useVisibilityState";
import { track } from "../../services/analytics";
import { log } from "../../services/logger";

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
@keyframes ffPop { from{transform:scale(0.85);opacity:0} to{transform:scale(1);opacity:1} }
@keyframes ldGlow { from{box-shadow:0 0 28px rgba(59,130,246,0.35)} to{box-shadow:0 0 48px rgba(139,92,246,0.45)} }
@keyframes setSlide { from{transform:translateY(-100%);opacity:0} to{transform:translateY(0);opacity:1} }
:root{--brand:#3b82f6;--gold:#f59e0b}
.ff3d-root{position:fixed;inset:0;background:#07080e;font-family:'Inter',sans-serif;color:rgba(255,255,255,0.92);overflow:hidden}
#ff3d-map{position:fixed;inset:0;z-index:1}
#ff3d-map gmp-map-3d{width:100%;height:100%;display:block}
.ff3d-vignette{position:fixed;inset:0;z-index:3;pointer-events:none;box-shadow:inset 0 0 180px rgba(3,6,14,0.55),inset 0 0 80px rgba(3,6,14,0.35)}
.ff3d-atmo{position:fixed;inset:0;z-index:2;pointer-events:none;background:linear-gradient(to bottom,rgba(4,8,18,0.38) 0%,rgba(4,8,18,0.0) 20%,rgba(4,8,18,0.0) 65%,rgba(4,8,18,0.38) 100%)}

/* HUD */
.ff-hud{position:fixed;top:0;left:0;right:0;z-index:80;background:rgba(7,10,20,0.88);border-bottom:0.5px solid rgba(255,255,255,0.08)}
.ff-hud-row{display:flex;align-items:center;justify-content:space-between;padding:12px 14px 6px}
.ff-hud-drop{background:#1a1000;border:0.5px solid rgba(255,184,0,0.3);border-radius:10px;padding:6px 12px;}
.ff-hud-drop-val{color:#ffb800;font-weight:800;font-size:14px;line-height:1}
.ff-hud-drop-timer{color:rgba(255,255,255,0.4);font-size:10px;margin-top:2px}
.ff-hud-bal{display:flex;flex-direction:column;align-items:center}
.ff-hud-bal-lbl{font-size:9px;color:rgba(255,255,255,0.38);font-weight:700;letter-spacing:1px;text-transform:uppercase}
.ff-hud-bal-val{font-size:18px;font-weight:900;color:#fff;line-height:1.1}
.ff-hud-set{display:flex;flex-direction:column;align-items:flex-end;padding-left:12px;border-left:0.5px solid rgba(255,255,255,0.1)}
.ff-hud-set-lbl{font-size:9px;color:rgba(255,255,255,0.38);font-weight:700;letter-spacing:1px;text-transform:uppercase}
.ff-hud-set-val{font-size:18px;font-weight:900;color:#a78bfa;line-height:1.1}
.ff-qa-badge{font-size:9px;padding:3px 8px;border-radius:20px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#f59e0b;font-weight:700}
.ff-sub-bar{display:flex;align-items:center;gap:6px;padding:0 14px 8px;overflow-x:auto;scrollbar-width:none}
.ff-sub-bar::-webkit-scrollbar{display:none}
.ff-ev-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:20px;font-size:10px;font-weight:800;white-space:nowrap;flex-shrink:0}
.ff-set-pill{background:rgba(167,139,250,0.14);color:#a78bfa;border:0.5px solid rgba(167,139,250,0.28);border-radius:20px;padding:3px 9px;font-size:10px;font-weight:800;white-space:nowrap;flex-shrink:0}
.ff-2d-link{margin-left:auto;flex-shrink:0;background:rgba(59,130,246,0.15);color:#60a5fa;font-size:10px;font-weight:800;padding:3px 10px;border-radius:20px;border:1px solid rgba(59,130,246,0.3);text-decoration:none;letter-spacing:0.5px}
/* Arrival banner */
.ff-arrival-banner{position:fixed;top:86px;left:50%;transform:translateX(-50%);z-index:90;background:rgba(16,185,129,0.16);color:#10b981;border:0.5px solid rgba(16,185,129,0.4);border-radius:999px;padding:5px 13px;font-size:11px;font-weight:800;white-space:nowrap;pointer-events:none}

/* Set banner */
.ff-set-banner{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:90;width:84%;max-width:320px;animation:setSlide 0.4s cubic-bezier(0.34,1.56,0.64,1)}
.ff-set-top{background:#edf2f7;color:#16233f;font-weight:900;font-size:18px;text-align:center;padding:10px;border-radius:14px 14px 0 0;border:1px solid #d7dce5}
.ff-set-bot{background:#16233f;color:#fff;text-align:center;padding:10px 14px 12px;border-radius:0 0 14px 14px;border:1px solid rgba(255,255,255,0.1);border-top:none}
.ff-set-bonus{color:#ffbe3b;font-weight:900;font-size:17px;letter-spacing:1px;margin-top:3px}

/* Bottom panel */
.ff-bottom{position:fixed;bottom:0;left:0;right:0;z-index:80;}
.ff-cats{display:flex;align-items:center;justify-content:space-around;padding:7px 8px calc(12px + env(safe-area-inset-bottom,0px));background:rgba(14,16,26,0.94);border-top:0.5px solid rgba(255,255,255,0.08);}
/* Overlay marker layer */
#ff-overlay{position:fixed;inset:0;z-index:10;pointer-events:none;overflow:hidden;}
.ff-m-pin{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;display:inline-flex;flex-direction:column;align-items:center;cursor:pointer;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.65));will-change:left,top;}
.ff-cat{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 7px;border-radius:11px;cursor:pointer;opacity:0.55;transition:all 0.2s ease}
.ff-cat:hover{opacity:0.8}
.ff-cat.active{opacity:1;}
.ff-cat-dot{width:12px;height:2px;border-radius:99px;margin-top:1px;}
.ff-cat-ic{width:30px;height:30px;border-radius:50%;border:0.5px solid rgba(255,255,255,0.12);display:flex;align-items:center;justify-content:center;font-size:13px;transition:all 0.18s}
.ff-cat-lbl{font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px;color:rgba(255,255,255,0.45);line-height:1}
.ff-card{position:fixed;bottom:68px;left:50%;transform:translateX(-50%);width:calc(100% - 24px);max-width:480px;z-index:81;background:rgba(11,13,22,0.9);border-radius:20px;border:0.5px solid rgba(255,255,255,0.12);padding:12px 14px 11px;will-change:transform;}
.ff-card-slide-left{animation:ffSlideFromRight 0.3s cubic-bezier(0.34,1.56,0.64,1);}
.ff-card-slide-right{animation:ffSlideFromLeft 0.3s cubic-bezier(0.34,1.56,0.64,1);}
@keyframes ffSlideFromRight{from{transform:translateX(calc(-50% + 60%));opacity:0}to{transform:translateX(-50%);opacity:1}}
@keyframes ffSlideFromLeft{from{transform:translateX(calc(-50% - 60%));opacity:0}to{transform:translateX(-50%);opacity:1}}
.ff-card-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;}
.ff-card-mission-txt{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:rgba(255,255,255,0.3);}
.ff-status-pill{border-radius:999px;padding:3px 8px;font-size:9px;font-weight:800;letter-spacing:1px;text-transform:uppercase;border:0.5px solid;}
.ff-card-r1{display:flex;align-items:center;gap:6px;margin-bottom:6px;}
.ff-card-coins{font-size:24px;font-weight:900;color:#ffb800;line-height:1;}
.ff-card-name{font-size:17px;font-weight:800;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;}
.ff-card-badge{font-size:9px;font-weight:900;padding:3px 8px;border-radius:6px;flex-shrink:0;text-transform:uppercase;background:linear-gradient(135deg,#78350f,#fbbf24);color:#000;}
.ff-badge-owned{background:rgba(59,130,246,0.2)!important;color:#60a5fa!important;border:0.5px solid rgba(59,130,246,0.4)!important;}
.ff-badge-bonus{background:rgba(100,70,20,0.5)!important;color:#ffb800!important;border:0.5px solid rgba(255,184,0,0.3)!important;}
.ff-card-r2{display:flex;align-items:center;gap:6px;font-size:12px;color:rgba(255,255,255,0.45);margin-bottom:6px;}
.ff-card-r3{display:flex;justify-content:space-between;font-size:12px;color:rgba(255,255,255,0.4);margin-bottom:8px;}
.ff-card-reward{font-size:12px;color:rgba(255,255,255,0.45);}
.ff-card-dist{font-size:12px;font-weight:600;color:rgba(255,255,255,0.45);}
.ff-card-prog{height:5px;border-radius:99px;background:rgba(255,255,255,0.08);overflow:hidden;display:flex;gap:2px;margin-bottom:8px;}
.ff-card-prog-seg{flex:1;background:#f59e0b;height:100%;}
.ff-card-prog-seg-empty{flex:1;background:rgba(255,255,255,0.18);height:100%;}
.ff-card-motiv{font-size:11px;color:rgba(255,255,255,0.35);margin-bottom:10px;line-height:1.5;}
.ff-scan-btn{width:100%;max-width:480px;margin:0 auto;background:linear-gradient(180deg,#34d399,#059669);color:#fff;font-weight:800;font-size:14px;padding:10px;border-radius:12px;border:0.5px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;font-family:inherit;}
.ff-scan-btn:disabled{opacity:0.5;cursor:not-allowed;}
.ff-go-btn{width:100%;max-width:480px;margin:0 auto;background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#fff;font-weight:800;font-size:14px;padding:10px;border-radius:12px;border:0.5px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;font-family:inherit;text-decoration:none;transition:box-shadow 0.18s;}
.ff-go-btn:active{box-shadow:0 0 0 4px rgba(59,130,246,0.3),0 0 24px rgba(59,130,246,0.4);}
.ff-go-btn:disabled{opacity:0.5;cursor:not-allowed;}
.ff-move-btn{width:100%;max-width:480px;margin:0 auto;background:linear-gradient(180deg,#f59e0b,#d97706);color:#000;font-weight:800;font-size:14px;padding:10px;border-radius:12px;border:0.5px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;gap:8px;cursor:default;font-family:inherit;}
.ff-go-btn-maps{width:22px;height:22px;border-radius:5px;box-shadow:0 2px 6px rgba(0,0,0,0.3);object-fit:cover;flex-shrink:0;}

/* Scanner / result */
.ff-scanner-modal{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.9);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px}
.ff-scanner-inner{width:100%;max-width:380px}
.ff-scanner-label{text-align:center;font-size:14px;color:rgba(255,255,255,0.52);margin-bottom:16px}
.ff-video-wrap{position:relative;border-radius:20px;overflow:hidden;border:2px solid rgba(59,130,246,0.4)}
.ff-video-wrap video{width:100%;display:block}
.ff-scan-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
.ff-scan-box{width:200px;height:200px;border:3px solid rgba(59,130,246,0.7);border-radius:16px;box-shadow:0 0 0 9999px rgba(0,0,0,0.4)}
.ff-scan-cancel{margin-top:16px;width:100%;padding:13px;border-radius:12px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.52);font-family:inherit;font-size:14px;cursor:pointer}
.ff-result-overlay{position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px)}
.ff-result-card{background:#0d0f1a;border-radius:24px;padding:28px 22px;width:100%;max-width:340px;text-align:center;animation:ffPop 0.4s cubic-bezier(0.34,1.56,0.64,1)}
.ff-result-emoji{font-size:56px;margin-bottom:10px}
.ff-result-title{font-size:22px;font-weight:800;margin-bottom:6px}
.ff-result-sub{font-size:13px;color:rgba(255,255,255,0.52);margin-bottom:18px;line-height:1.6}
.ff-reward-code{font-family:monospace;font-size:18px;font-weight:700;padding:10px 20px;border-radius:12px;background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.3);color:#3b82f6;margin-bottom:18px;letter-spacing:2px}
.ff-result-coin{display:inline-flex;align-items:center;gap:6px;padding:8px 18px;border-radius:20px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#f59e0b;font-size:18px;font-weight:800;margin-bottom:18px}
.ff-result-ok{width:100%;padding:13px;border-radius:13px;border:none;cursor:pointer;font-family:inherit;font-size:14px;font-weight:700;color:#fff;background:linear-gradient(135deg,#3b82f6,#1d4ed8)}

/* Loading */
.ff-loading{position:fixed;inset:0;z-index:500;background:#07080e;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px;text-align:center}
.ff-ld-logo{width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:36px;margin:0 auto 18px;animation:ldGlow 2s ease-in-out infinite alternate}
.ff-ld-title{font-size:26px;font-weight:800;margin-bottom:4px}
.ff-ld-sub{font-size:11px;color:rgba(255,255,255,0.26);letter-spacing:3px;text-transform:uppercase;margin-bottom:24px}
.ff-ld-msg{font-size:13px;color:rgba(255,255,255,0.52);min-height:20px;margin-bottom:12px}
.ff-ld-track{width:160px;height:3px;border-radius:2px;background:rgba(255,255,255,0.06);margin:0 auto 20px;overflow:hidden}
.ff-ld-fill{height:100%;border-radius:2px;background:#3b82f6;transition:width 0.5s ease}

/* Google Maps UI overrides */
.gmnoprint,.gm-bundled-control,.gm-style-cc,.gm-svpc{display:none!important}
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
  const [cardSlide, setCardSlide] = useState<"left" | "right" | "">("");
  const prevCatIdxRef = useRef(-1);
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

  function getStatusPill(biz: Business | null, scanOk: boolean) {
    if (scanOk) return { label: "SCAN NOW", color: "#10b981", bg: "rgba(16,185,129,0.18)", border: "rgba(16,185,129,0.35)" };
    if (biz?.distanceM != null && biz.distanceM <= 75) return { label: "MOVE CLOSER", color: "#f59e0b", bg: "rgba(245,158,11,0.18)", border: "rgba(245,158,11,0.35)" };
    if (biz?.distanceM != null) return { label: "EN ROUTE", color: "#60a5fa", bg: "rgba(59,130,246,0.18)", border: "rgba(59,130,246,0.35)" };
    return { label: "MISSION", color: "rgba(255,255,255,0.38)", bg: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.15)" };
  }

  function getMotivText(biz: Business | null, scanOk: boolean, isSetCompleting: boolean) {
    if (scanOk) return "You're here! Tap Scan to Claim your reward 🎉";
    if (isSetCompleting) return `Complete your set and unlock +30 bonus coins 🏆`;
    if (biz?.distanceM != null && biz.distanceM <= 75) return "Just a little closer — you're almost there!";
    return `Visit to earn ${biz?.coins ?? 0} coins and claim your reward 🎁`;
  }

  function handleCatClick(i: number) {
    const isActive = activeCat === i;
    const next = isActive ? -1 : i;
    const dir: "left" | "right" = i > prevCatIdxRef.current ? "left" : "right";
    prevCatIdxRef.current = i;
    if (!isActive) {
      setCardSlide(dir);
      setTimeout(() => setCardSlide(""), 350);
      const cat = CATEGORIES[i];
      const biz = sorted.find((b) => cat.keywords.some((k) => (b.category ?? "").toLowerCase().includes(k)));
      setChosenBiz(biz ?? null);
    } else {
      setChosenBiz(null);
    }
    setActiveCat(next);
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

  /* Phase 4-6 hooks */
  const haptics = useHaptics();
  const sounds = useRewardSounds();
  const _isVisible = useVisibilityState();
  useReturnToApp({
    onReturn: useCallback(() => {
      track("return_to_app");
    }, []),
  });

  /* GPS + businesses — Phase 6: continuous 8m watch */
  const loadBiz = useCallback(
    async (lat?: number, lng?: number) => {
      try {
        const url =
          lat != null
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
    },
    [env],
  );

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
      track("scan_completed", {
        businessId: bizId,
        coins: result.earned_coins,
      });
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
  const canScan = Boolean(
    chosen &&
      userPos &&
      chosen.distanceM != null &&
      chosen.distanceM <= (chosen.proxRadiusM ?? 100),
  );
  const isSetFinisher = setSize > 0 && (setProgress + 1) % setSize === 0;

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
            <div className="ff-hud-drop">
              <div className="ff-hud-drop-val">
                {chosen ? `${chosen.coins} DROP` : "HUNT MODE"}
              </div>
              <div className="ff-hud-drop-timer">
                {chosen?.name ?? "Find a business"}
              </div>
            </div>
            <div className="ff-hud-bal">
              <div className="ff-hud-bal-lbl">Balance</div>
              <div className="ff-hud-bal-val">{coins} 🪙</div>
            </div>
            <div className="ff-hud-set">
              <div className="ff-hud-set-lbl">Set</div>
              <div className="ff-hud-set-val">
                {setProgress}/{setSize}
              </div>
            </div>
            {env === "qa" && (
              <div className="ff-qa-badge" style={{ marginLeft: 6 }}>QA</div>
            )}
          </div>
          <div className="ff-sub-bar">
            {activeEvents.map((ev) => {
              const icon = ev.type === "bonus_multiplier" ? "⚡" : ev.type === "lucky_scan" ? "🎲" : ev.type === "streak_bonus" ? "🔥" : "🎁";
              const color = ev.type === "bonus_multiplier" ? "#f59e0b" : ev.type === "lucky_scan" ? "#8b5cf6" : ev.type === "streak_bonus" ? "#ef4444" : "#10b981";
              return (
                <div key={ev.id} className="ff-ev-pill" style={{ background: `${color}18`, color, border: `0.5px solid ${color}35` }}>
                  {icon} {ev.name}
                </div>
              );
            })}
            {canScan && (
              <div className="ff-ev-pill" style={{ background: "rgba(52,211,153,0.12)", color: "#34d399", border: "0.5px solid rgba(52,211,153,0.3)" }}>
                ✅ In range — scan now
              </div>
            )}
            {isSetFinisher && !canScan && (
              <div className="ff-set-pill">
                🔒 1 more to complete set
              </div>
            )}
            <a href="/resident" className="ff-2d-link">← 2D</a>
          </div>
        </div>
      )}

      {/* ── ARRIVAL BANNER ── */}
      {showUI && canScan && (
        <div className="ff-arrival-banner">✅ In range — scan now to claim reward</div>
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

      {/* ── MISSION CARD — floats above category rail ── */}
      {showUI && businesses.length > 0 && chosen && (() => {
        const isRare = chosen.coins >= 40;
        const isOwned = ownedIds.has(chosen.id);
        const isBonus = chosen.coins >= 25 && !isRare;
        const isSetCompleting = Boolean(chosen && setSize > 0 && (setProgress + 1) % setSize === 0 && !isOwned);
        const catEntry = CATEGORIES.find((c) => c.keywords.some((k) => (chosen.category ?? "").toLowerCase().includes(k)));
        const catIcon = catEntry?.icon ?? "🏪";
        const catLabel = catEntry?.label ?? "Local";
        const coinColor = isRare ? "#f43f5e" : isOwned ? "#60a5fa" : "#ffb800";
        const motivText = getMotivText(chosen, canScan, isSetCompleting);
        const slideClass = cardSlide === "left" ? " ff-card-slide-left" : cardSlide === "right" ? " ff-card-slide-right" : "";
        /* Fix 2 — 5 mission state values */
        const distanceM = chosen?.distanceM ?? 9999;
        const proxRadius = chosen?.proxRadiusM ?? 100;
        const isNavigating = distanceM < 2000 && distanceM > proxRadius;
        const isArrived = distanceM <= 75 && !canScan;
        /* Fix 4 — status pill by state */
        const pill = canScan
          ? { label: "SCAN NOW", color: "#34d399", bg: "rgba(52,211,153,0.15)", border: "rgba(52,211,153,0.4)" }
          : isArrived
          ? { label: "MOVE CLOSER", color: "#f59e0b", bg: "rgba(245,158,11,0.15)", border: "rgba(245,158,11,0.4)" }
          : isNavigating
          ? { label: "EN ROUTE", color: "#60a5fa", bg: "rgba(96,165,250,0.15)", border: "rgba(96,165,250,0.4)" }
          : { label: "MISSION", color: "rgba(255,255,255,0.4)", bg: "rgba(255,255,255,0.06)", border: "rgba(255,255,255,0.15)" };
        return (
          <div className={`ff-card${slideClass}`} data-testid="mission-card">
            {/* Header row */}
            <div className="ff-card-header">
              <span className="ff-card-mission-txt">Current Mission</span>
              <span className="ff-status-pill" style={{ color: pill.color, background: pill.bg, borderColor: pill.border }}>
                {pill.label}
              </span>
            </div>
            {/* Row 1: coins + name + badge */}
            <div className="ff-card-r1">
              <span className="ff-card-coins" style={{ color: coinColor }}>+{chosen.coins}</span>
              <span style={{ fontSize: 18, lineHeight: 1 }}>🪙</span>
              <span className="ff-card-name">{chosen.name}</span>
              {isSetCompleting && <span className="ff-card-badge">🏆 SET!</span>}
              {!isSetCompleting && isRare && <span className="ff-card-badge">RARE</span>}
              {!isSetCompleting && !isRare && isOwned && <span className="ff-card-badge ff-badge-owned">✓ Owned</span>}
              {!isSetCompleting && !isRare && !isOwned && isBonus && <span className="ff-card-badge ff-badge-bonus">⚡ Bonus</span>}
            </div>
            {/* Row 2: reward + distance */}
            <div className="ff-card-r2">
              <span>🎁</span>
              <span className="ff-card-reward">{chosen.rewardText || "Claim reward"}</span>
              <span style={{ marginLeft: "auto" }} className="ff-card-dist">{fmtD(chosen.distanceM)}</span>
            </div>
            {/* Row 3: set name + progress x/y */}
            {setSize > 0 && (
              <div className="ff-card-r3">
                <span>{catIcon} {catLabel} Set</span>
                <span>{setProgress}/{setSize}</span>
              </div>
            )}
            {/* Progress bar */}
            {setSize > 0 && (
              <div className="ff-card-prog">
                {Array.from({ length: setSize }, (_, i) => (
                  <div key={i} className={i < setProgress ? "ff-card-prog-seg" : "ff-card-prog-seg-empty"} />
                ))}
              </div>
            )}
            {/* Motivation text */}
            <div className="ff-card-motiv">{motivText}</div>
            {/* CTA button — Fix 3: 3-way state */}
            {canScan ? (
              <button className="ff-scan-btn" onClick={() => startScanner()} data-testid="button-scan">
                <span>📸</span><span>Scan to Claim</span>
              </button>
            ) : isArrived ? (
              <button className="ff-move-btn" data-testid="button-move-closer">
                <span>📍</span><span>Move Closer</span>
              </button>
            ) : isDemo ? (
              <button className="ff-go-btn" onClick={() => simulateScan(chosen)} disabled={simulating} data-testid="button-go-there">
                <span>{simulating ? "⏳" : "⚡"}</span>
                <span>{simulating ? "Scanning…" : "Simulate Scan"}</span>
              </button>
            ) : (
              <a className="ff-go-btn" href={`https://www.google.com/maps/dir/?api=1&destination=${chosen.lat},${chosen.lng}&travelmode=walking&dir_action=navigate`} target="_blank" rel="noreferrer" data-testid="button-go-there">
                <img className="ff-go-btn-maps" src="https://www.gstatic.com/images/branding/product/2x/maps_96dp.png" alt="Maps" />
                <span>Go There</span>
              </a>
            )}
          </div>
        );
      })()}

      {/* ── CATEGORY RAIL — pinned to bottom ── */}
      {showUI && businesses.length > 0 && (
        <div className="ff-bottom">
          <div className="ff-cats">
            {CATEGORIES.map((c, i) => {
              const isActive = activeCat === i;
              const theme = getCategoryTheme(c.label);
              return (
                <div
                  key={c.label}
                  className={`ff-cat${isActive ? " active" : ""}`}
                  onClick={() => handleCatClick(i)}
                  data-testid={`cat-${c.label.toLowerCase()}`}
                  style={{
                    background: isActive ? "rgba(255,255,255,0.04)" : "transparent",
                    border: isActive ? `0.5px solid ${theme.tint}59` : "0.5px solid transparent",
                  }}
                >
                  <div
                    className="ff-cat-ic"
                    style={{
                      background: isActive ? theme.activeBg : theme.bg,
                      borderColor: isActive ? `${theme.tint}80` : "rgba(255,255,255,0.12)",
                      boxShadow: isActive ? theme.glow : "none",
                    }}
                  >
                    {c.icon}
                  </div>
                  <div className="ff-cat-lbl" style={{ color: isActive ? theme.tint : undefined }}>
                    {c.label}
                  </div>
                  {isActive && <div className="ff-cat-dot" style={{ background: theme.tint }} />}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showUI && businesses.length === 0 && (
        <div
          className="ff-bottom"
          style={{ padding: "18px 16px 28px", textAlign: "center" }}
        >
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            No stops near you.{" "}
            {env !== "qa" && (
              <a href="?env=qa" style={{ color: "#3b82f6" }}>
                Try QA mode
              </a>
            )}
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
