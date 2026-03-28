/**
 * ResidentMap3D — FlyerFi Hunt Mode
 * Google Maps JS API Map3DElement (maps3d beta) with Places-integrated basemap.
 * Same FlyerFi overlay as the 2D map.
 */
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import jsQR from "jsqr";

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
.ff-hud{position:fixed;top:0;left:0;right:0;z-index:80;background:rgba(7,10,20,0.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(255,255,255,0.08)}
.ff-hud-row{display:flex;align-items:center;justify-content:space-between;padding:10px 14px}
.ff-hud-drop{display:flex;align-items:center;gap:7px;background:#7c3d0f;padding:6px 12px;border-radius:6px;border:1px solid rgba(251,191,36,0.25)}
.ff-hud-drop-val{color:#ffd166;font-weight:900;font-size:16px;line-height:1}
.ff-hud-drop-timer{color:#fde68a;font-weight:700;font-size:10px;opacity:0.75}
.ff-hud-bal{display:flex;flex-direction:column;align-items:center}
.ff-hud-bal-lbl{font-size:9px;color:rgba(255,255,255,0.4);font-weight:600;letter-spacing:0.8px;text-transform:uppercase}
.ff-hud-bal-val{font-size:20px;font-weight:800;color:#fefefd;line-height:1.1}
.ff-hud-set{display:flex;flex-direction:column;align-items:flex-end;padding-left:14px;border-left:1px solid rgba(255,255,255,0.1)}
.ff-hud-set-lbl{font-size:9px;color:rgba(255,255,255,0.4);font-weight:600;letter-spacing:0.8px;text-transform:uppercase}
.ff-hud-set-val{font-size:20px;font-weight:800;color:#fefefd;line-height:1.1}
.ff-qa-badge{font-size:9px;padding:3px 8px;border-radius:20px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#f59e0b;font-weight:700}
.ff-sub-bar{display:flex;align-items:center;gap:6px;padding:4px 14px 6px;overflow-x:auto;scrollbar-width:none}
.ff-sub-bar::-webkit-scrollbar{display:none}
.ff-ev-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:800;white-space:nowrap;letter-spacing:0.5px;flex-shrink:0}
.ff-2d-link{margin-left:auto;flex-shrink:0;background:rgba(59,130,246,0.15);color:#60a5fa;font-size:10px;font-weight:800;padding:3px 10px;border-radius:20px;border:1px solid rgba(59,130,246,0.3);text-decoration:none;letter-spacing:0.5px}

/* Set banner */
.ff-set-banner{position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:90;width:84%;max-width:320px;animation:setSlide 0.4s cubic-bezier(0.34,1.56,0.64,1)}
.ff-set-top{background:#edf2f7;color:#16233f;font-weight:900;font-size:18px;text-align:center;padding:10px;border-radius:14px 14px 0 0;border:1px solid #d7dce5}
.ff-set-bot{background:#16233f;color:#fff;text-align:center;padding:10px 14px 12px;border-radius:0 0 14px 14px;border:1px solid rgba(255,255,255,0.1);border-top:none}
.ff-set-bonus{color:#ffbe3b;font-weight:900;font-size:17px;letter-spacing:1px;margin-top:3px}

/* ── CATEGORY RAIL — pinned to very bottom ── */
.ff-bottom{position:fixed;bottom:0;left:0;right:0;z-index:80;}
.ff-cats{display:grid;grid-template-columns:repeat(6,1fr);gap:2px;padding:8px 10px 16px;
  background:rgba(5,8,20,0.97);border-top:1px solid rgba(255,255,255,0.07);backdrop-filter:blur(12px);}
.ff-cat{display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;opacity:0.65;transition:opacity 0.18s,transform 0.18s;}
.ff-cat:hover{opacity:0.85;transform:translateY(-1px);}
.ff-cat.active{opacity:1;transform:translateY(-1px);}
.ff-cat-ic{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(255,255,255,0.15);background:rgba(255,255,255,0.06);display:flex;align-items:center;justify-content:center;font-size:14px;transition:all 0.18s;}
.ff-cat.active .ff-cat-ic{background:rgba(251,191,36,0.2);border-color:rgba(251,191,36,0.7);box-shadow:0 0 12px rgba(251,191,36,0.35);}
.ff-cat-lbl{font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:rgba(255,255,255,0.55);}
.ff-cat.active .ff-cat-lbl{color:#f59e0b;}
/* ── MERCHANT CARD — floating above cats rail ── */
.ff-merchant-card{
  position:fixed;bottom:80px;left:10px;right:10px;z-index:81;
  background:rgba(13,15,26,0.96);border-radius:20px;
  border:1px solid rgba(255,255,255,0.1);
  padding:16px 16px 14px;
  box-shadow:0 8px 40px rgba(0,0,0,0.6);
  backdrop-filter:blur(20px);
  animation:ffPop 0.25s cubic-bezier(0.34,1.56,0.64,1);
}
.ff-mc-row1{display:flex;align-items:center;gap:8px;margin-bottom:5px;}
.ff-mc-coins{font-size:30px;font-weight:900;line-height:1;flex-shrink:0;}
.ff-mc-coin-icon{font-size:20px;flex-shrink:0;}
.ff-mc-name{font-size:20px;font-weight:800;color:#fff;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.ff-mc-row2{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:rgba(255,255,255,0.5);margin-bottom:3px;}
.ff-mc-row3{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
.ff-mc-reward{font-size:13px;color:rgba(255,255,255,0.4);flex:1;}
.ff-mc-dist{font-size:13px;font-weight:700;color:rgba(255,255,255,0.5);}
.ff-mc-progbar{height:5px;border-radius:3px;background:rgba(255,255,255,0.08);overflow:hidden;margin-bottom:12px;}
.ff-mc-progfill{height:100%;border-radius:3px;background:linear-gradient(90deg,#fbbf24,#f59e0b);}
.ff-go-btn{width:100%;background:linear-gradient(to bottom,#3ecf6e,#1a8f45);color:#fff;font-weight:900;font-size:17px;padding:14px;border-radius:14px;border:none;border-bottom:4px solid #126630;box-shadow:0 6px 20px -4px rgba(26,143,69,0.7);cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:transform 0.13s;font-family:inherit;text-decoration:none;}
.ff-go-btn:active{transform:scale(0.97);}
.ff-go-btn:disabled{opacity:0.5;cursor:not-allowed;}
.ff-badge{font-size:10px;font-weight:800;letter-spacing:1px;padding:4px 10px;border-radius:8px;flex-shrink:0;text-transform:uppercase;}
.ff-badge-rare{background:#7c3aed;color:#fff;}
.ff-badge-owned{background:rgba(59,130,246,0.2);color:#60a5fa;border:1px solid rgba(59,130,246,0.4);}
.ff-badge-bonus{background:rgba(245,158,11,0.15);color:#fbbf24;border:1px solid rgba(245,158,11,0.35);}
/* keep legacy classes from breaking anything */
.ff-action{display:none;}.ff-action-info{display:none;}.ff-action-val{display:none;}
.ff-action-coins{display:none;}.ff-action-cat{display:none;}.ff-action-meta{display:none;}
.ff-set-progress{display:none;}.ff-set-label{display:none;}.ff-set-bars{display:none;}.ff-set-bar{display:none;}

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
  const mapRef = useRef<any>(null); // google.maps.Map (2D with tilt)
  const markersRef = useRef<Map<string, any>>(new Map());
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

  /* GPS + businesses */
  useEffect(() => {
    const loadBiz = async (lat?: number, lng?: number) => {
      try {
        const url =
          lat != null
            ? `/api/businesses?lat=${lat}&lng=${lng}&radius=50000&env=${env}`
            : `/api/businesses?env=${env}`;
        const r = await fetch(url);
        const data: Business[] = await r.json();
        setBusinesses(data);
        return data;
      } catch {
        return [];
      }
    };

    navigator.geolocation.getCurrentPosition(
      async ({ coords: { latitude: lat, longitude: lng } }) => {
        setUserPos({ lat, lng });
        setLoadMsg("Finding businesses near you...");
        setLoadPct(45);
        await loadBiz(lat, lng);
        setLoadPct(70);
      },
      async () => {
        const lat = isDemo ? 27.854 : 27.9506,
          lng = isDemo ? -82.317 : -82.4572;
        setUserPos({ lat, lng });
        await loadBiz();
        setLoadPct(70);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, [env, isDemo]);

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
        // Legacy version already loaded — remove ours and re-inject the async one
        console.warn(
          "[3D] Existing Maps loaded WITHOUT importLibrary — removing stale script, re-injecting async loader",
        );
        existingScript.remove();
        // fall through to fresh inject below
      } else if (window.google?.maps?.importLibrary) {
        // Already loaded correctly
        console.log(
          "[3D] Maps already loaded with importLibrary — calling handleLoad directly",
        );
        handleLoad();
        return () => window.clearTimeout(timeoutId);
      } else {
        // Script tag is in DOM but hasn't finished loading yet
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
      const googleMaps = window.google?.maps;
      let Map3DElement: any, Marker3DElement: any, AltitudeMode: any;

      if (googleMaps?.importLibrary) {
        console.log("[3D] importing maps3d via importLibrary...");
        ({ Map3DElement, Marker3DElement, AltitudeMode } =
          await googleMaps.importLibrary("maps3d"));
        console.log("[3D] maps3d imported via importLibrary");
      } else {
        console.warn(
          "[3D] importLibrary not available — trying maps3d namespace directly",
        );
        Map3DElement = googleMaps?.maps3d?.Map3DElement;
        Marker3DElement = googleMaps?.maps3d?.Marker3DElement;
        AltitudeMode = googleMaps?.maps3d?.AltitudeMode;
        console.log("[3D] maps3d namespace Map3DElement =", Map3DElement);
      }

      if (!Map3DElement) {
        throw new Error(
          "maps3d.Map3DElement not available. Check v=beta, libraries=maps3d and that Maps JavaScript API is enabled in Cloud Console.",
        );
      }

      mapDivRef.current.innerHTML = "";

      const map3d = new Map3DElement();
      map3d.mode = "HYBRID";
      map3d.center = { lat: userPos.lat, lng: userPos.lng, altitude: 0 };
      map3d.range = 1200;
      map3d.tilt = 30;
      map3d.heading = 0;
      map3d.style.cssText = "width:100%;height:100%;display:block";

      console.log("[3D] appending map to ff3d-map div");
      mapDivRef.current.appendChild(map3d);
      mapRef.current = map3d;
      console.log("[3D] map appended");

      console.log("[3D] building markers...");
      await buildMarkers(
        map3d,
        Marker3DElement,
        AltitudeMode,
        businesses,
        chosenBiz,
        ownedIds,
      );
      console.log("[3D] markers built");

      /* Smooth camera fly-in after loading */
      setTimeout(() => {
        map3d.range = 500;
        map3d.tilt = 55;
        map3d.heading = 0;
      }, 1200);

      setLoadPct(100);
      setTimeout(() => setLoading(false), 400);
    } catch (e: any) {
      console.error("[3D] Map3D init error:", e);
      setMapError(e?.message || "Failed to initialize 3D map");
      setLoading(false);
    }
  }

  async function buildMarkers(
    map3d: any,
    Marker3DElement: any,
    AltitudeMode: any,
    bizList: Business[],
    chosen: Business | null,
    owned: Set<string>,
  ) {
    /* Remove existing markers */
    markersRef.current.forEach((m) => {
      try {
        m.remove();
      } catch {}
    });
    markersRef.current.clear();

    bizList.forEach((biz) => {
      const isOwned = owned.has(biz.id);
      const tier: Tier =
        chosen?.id === biz.id
          ? "primary"
          : sorted.findIndex((b) => b.id === biz.id) <= 1
            ? "secondary"
            : "tertiary";
      const pal = bizPalette(biz.category, isOwned);

      const marker = new Marker3DElement();
      marker.position = { lat: biz.lat, lng: biz.lng };

      /* Custom HTML pin content */
      const wrap = document.createElement("div");
      wrap.style.cssText = `
        display:inline-flex;flex-direction:column;align-items:center;
        cursor:pointer;filter:drop-shadow(0 4px 12px rgba(0,0,0,0.55));
        transform:scale(${tier === "primary" ? 1 : tier === "secondary" ? 0.88 : 0.72});
        transform-origin:bottom center;
        opacity:${tier === "tertiary" ? 0.65 : 1};
      `;

      const top = document.createElement("div");
      top.style.cssText = `background:${pal.top};color:#fff;padding:3px 9px 2px;border-radius:7px 7px 0 0;font-weight:900;font-size:13px;font-family:Inter,sans-serif;min-width:72px;text-align:center`;
      top.textContent = isOwned ? `✓ ${biz.coins}` : `${biz.coins}🪙`;

      const bot = document.createElement("div");
      bot.style.cssText = `background:${pal.bot};color:${pal.txt};padding:3px 9px 4px;border-radius:0 0 7px 7px;font-weight:800;font-size:10px;font-family:Inter,sans-serif;min-width:72px;text-align:center;max-width:88px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap`;
      bot.textContent = isOwned ? "✓ Owned" : biz.name.slice(0, 13);

      const ptr = document.createElement("div");
      ptr.style.cssText = `width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:8px solid ${pal.ptr};margin:0 auto`;

      wrap.append(top, bot, ptr);
      marker.append(wrap);

      marker.addEventListener("gmp-click", () => setChosenBiz(biz));
      map3d.append(marker);
      markersRef.current.set(biz.id, marker);
    });
  }

  /* Refresh markers when chosenBiz / ownedIds / businesses change after map is ready */
  useEffect(() => {
    const map3d = mapRef.current;
    if (!map3d || loading) return;
    const googleMaps = window.google?.maps;
    if (!googleMaps) return;

    const resolveMarker3D = (): Promise<{
      Marker3DElement: any;
      AltitudeMode: any;
    }> => {
      if (googleMaps.importLibrary) {
        return googleMaps.importLibrary("maps3d");
      }
      return Promise.resolve({
        Marker3DElement: googleMaps.maps3d?.Marker3DElement,
        AltitudeMode: googleMaps.maps3d?.AltitudeMode,
      });
    };

    resolveMarker3D().then(({ Marker3DElement, AltitudeMode }: any) => {
      if (Marker3DElement) {
        buildMarkers(
          map3d,
          Marker3DElement,
          AltitudeMode,
          businesses,
          chosenBiz,
          ownedIds,
        );
      }
    });
    /* Fly camera to chosen business */
    if (chosenBiz) {
      map3d.center = { lat: chosenBiz.lat, lng: chosenBiz.lng, altitude: 0 };
    }
  }, [chosenBiz, ownedIds, businesses, loading]);

  /* Category filter — toggle marker visibility */
  useEffect(() => {
    markersRef.current.forEach((marker, bizId) => {
      const biz = businesses.find((b) => b.id === bizId);
      const visible =
        activeCat === -1 || !biz || catMatchesBiz(biz.category, activeCat);
      marker.style.display = visible ? "" : "none";
    });
  }, [activeCat, businesses]);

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
          }
          return next;
        });
      }
    }
  }

  const chosen = chosenBiz ?? sorted[0] ?? null;
  const isRareBiz = (chosen?.coins ?? 0) >= 40;
  const isOwnedBiz = chosen ? ownedIds.has(chosen.id) : false;
  const hasBonusBiz = (chosen?.coins ?? 0) >= 25 && !isRareBiz;
  const chosenCatIcon =
    CATEGORIES.find((c) =>
      c.keywords.some((k) =>
        (chosen?.category ?? "").toLowerCase().includes(k),
      ),
    )?.icon ?? "🏪";
  const isSetCompleter =
    chosen && setSize > 0 && (setProgress + 1) % setSize === 0;
  const showUI = !loading && !noKey && !mapError;

  /* ── SINGLE RENDER — map div is always in DOM so buildMap can attach ── */
  return (
    <div className="ff3d-root">
      <style>{css}</style>

      {/* Google Maps 3D container — always mounted */}
      <div id="ff3d-map" ref={mapDivRef} />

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
              <div>
                <div className="ff-hud-drop-val">
                  {chosen ? `${chosen.coins}🪙 DROP` : "HUNT MODE"}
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

      {/* ── MERCHANT CARD — floating above category rail ── */}
      {showUI && businesses.length > 0 && chosen && (
        <div className="ff-merchant-card">
          {/* Row 1: value + name + badge */}
          <div className="ff-mc-row1">
            <span
              className="ff-mc-coins"
              style={{
                color: isRareBiz
                  ? "#f43f5e"
                  : isOwnedBiz
                    ? "#60a5fa"
                    : "#fbbf24",
              }}
            >
              +{chosen.coins}
            </span>
            <span className="ff-mc-coin-icon">🪙</span>
            <span className="ff-mc-name">{chosen.name}</span>
            {isRareBiz && <span className="ff-badge ff-badge-rare">RARE</span>}
            {isOwnedBiz && (
              <span className="ff-badge ff-badge-owned">✓ Owned</span>
            )}
            {!isRareBiz && !isOwnedBiz && hasBonusBiz && (
              <span className="ff-badge ff-badge-bonus">⚡ Bonus</span>
            )}
          </div>
          {/* Row 2: category */}
          <div className="ff-mc-row2">
            <span>{chosenCatIcon}</span>
            <span>{chosen.category || "Location"}</span>
          </div>
          {/* Row 3: reward + progress bar + distance */}
          <div className="ff-mc-row3">
            <span className="ff-mc-reward">
              {chosen.rewardText || "Claim reward"}
            </span>
            <span className="ff-mc-dist">{fmtD(chosen.distanceM)}</span>
          </div>
          {/* Progress bar */}
          {setSize > 0 && (
            <div className="ff-mc-progbar">
              <div
                className="ff-mc-progfill"
                style={{
                  width: `${Math.round((setProgress / setSize) * 100)}%`,
                }}
              />
            </div>
          )}
          {/* Go There / Simulate */}
          {isDemo ? (
            <button
              className="ff-go-btn"
              onClick={() => simulateScan(chosen)}
              disabled={simulating}
              data-testid="button-go-there"
            >
              <span>{simulating ? "⏳" : "⚡"}</span>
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
              <span>→</span>
              <span>Go There</span>
            </a>
          )}
        </div>
      )}

      {/* ── BOTTOM PANEL — category rail only ── */}
      {showUI && businesses.length > 0 && (
        <div className="ff-bottom">
          <div className="ff-cats">
            {CATEGORIES.map((c, i) => (
              <div
                key={c.label}
                className={`ff-cat${activeCat === i ? " active" : ""}`}
                onClick={() => setActiveCat(activeCat === i ? -1 : i)}
                data-testid={`cat-${c.label.toLowerCase()}`}
              >
                <div className="ff-cat-ic">{c.icon}</div>
                <div className="ff-cat-lbl">{c.label}</div>
              </div>
            ))}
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
