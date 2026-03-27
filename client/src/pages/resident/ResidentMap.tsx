import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import jsQR from "jsqr";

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

/* ── tile palette by category ── */
function bizPalette(cat: string, owned: boolean) {
  if (owned) return { top: "#1e3a8a", bot: "#3b82f6", txt: "#fff", ptr: "#3b82f6" };
  const c = cat?.toLowerCase() ?? "";
  if (c.includes("food") || c.includes("restaurant") || c.includes("cafe"))
    return { top: "#92400e", bot: "#fbbf24", txt: "#78350f", ptr: "#fbbf24" };
  if (c.includes("fit") || c.includes("yoga") || c.includes("gym") || c.includes("wellness"))
    return { top: "#5b21b6", bot: "#c4b5fd", txt: "#4c1d95", ptr: "#c4b5fd" };
  if (c.includes("entertain") || c.includes("social") || c.includes("bar") || c.includes("music"))
    return { top: "#1e40af", bot: "#93c5fd", txt: "#1e3a8a", ptr: "#93c5fd" };
  if (c.includes("retail") || c.includes("shop") || c.includes("style") || c.includes("fashion"))
    return { top: "#065f46", bot: "#6ee7b7", txt: "#064e3b", ptr: "#6ee7b7" };
  return { top: "#854d0e", bot: "#fde68a", txt: "#713f12", ptr: "#fde68a" };
}

type Tier = "primary" | "secondary" | "tertiary";

function createPropertyTile(biz: Business, tier: Tier, owned: boolean) {
  const pal = bizPalette(biz.category, owned);
  const scale = tier === "primary" ? 1 : tier === "secondary" ? 0.88 : 0.74;
  const opacity = tier === "primary" ? 1 : tier === "secondary" ? 0.82 : 0.5;
  const glowShadow = tier === "primary" && !owned
    ? `drop-shadow(0 0 10px ${pal.bot}99) drop-shadow(0 8px 18px rgba(0,0,0,0.45))`
    : tier === "secondary"
    ? "drop-shadow(0 8px 18px rgba(0,0,0,0.45))"
    : "drop-shadow(0 4px 10px rgba(0,0,0,0.35))";
  const coinLabel = owned ? `✓ ${biz.coins}` : `${biz.coins}🪙`;
  const bottomContent = owned
    ? `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:800;color:${pal.txt}">✓ Owned</span>`
    : `<span style="font-size:10px;font-weight:800;color:${pal.txt};max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block">${biz.name}</span>`;
  const pulse = tier === "primary" && !owned
    ? `<div style="position:absolute;inset:-8px;border-radius:6px;border:1.5px solid ${pal.bot}55;animation:ptPulse 2s ease-out infinite;pointer-events:none"></div>`
    : "";

  const html = `
<div style="position:relative;display:inline-flex;flex-direction:column;align-items:center;transform:scale(${scale});transform-origin:bottom center;opacity:${opacity};filter:${glowShadow};cursor:pointer">
  ${pulse}
  <div style="min-width:72px;max-width:88px">
    <div style="background:${pal.top};color:#fff;padding:3px 8px 2px;border-radius:6px 6px 0 0;display:flex;align-items:center;justify-content:center;gap:3px;font-weight:900;font-size:13px;letter-spacing:0.3px;font-family:Inter,sans-serif">${coinLabel}</div>
    <div style="background:${pal.bot};padding:4px 8px 4px;border-radius:0 0 6px 6px;display:flex;align-items:center;justify-content:center;min-height:22px">${bottomContent}</div>
  </div>
  <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-top:8px solid ${pal.ptr};margin:0 auto"></div>
</div>`;

  const size = tier === "primary" ? [92, 68] : tier === "secondary" ? [84, 62] : [70, 52];
  return L.divIcon({
    html,
    className: "",
    iconAnchor: [size[0] / 2, size[1]] as [number, number],
    iconSize: size as [number, number],
  });
}

const CATEGORIES = [
  { icon: "🍔", label: "Food",    keywords: ["food","restaurant","cafe","pizza","sushi","dining","eat"] },
  { icon: "🚗", label: "Auto",    keywords: ["auto","car","vehicle","garage","tire","motor"] },
  { icon: "🛒", label: "Grocery", keywords: ["grocery","market","supermarket","store","deli"] },
  { icon: "✂️", label: "Service", keywords: ["service","salon","spa","barber","clean","repair","health","medical","dental"] },
  { icon: "👕", label: "Style",   keywords: ["style","fashion","retail","clothing","shop","boutique"] },
  { icon: "🎉", label: "Social",  keywords: ["social","entertainment","bar","music","club","event","fitness","gym","yoga","wellness"] },
];

function catMatchesBiz(cat: string, catIdx: number): boolean {
  if (!cat || cat === "any") return true; // "any" shows under all categories
  const lower = cat.toLowerCase();
  return CATEGORIES[catIdx].keywords.some(k => lower.includes(k));
}

function getDeviceId(): string {
  let id = localStorage.getItem("ff_device_id");
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    localStorage.setItem("ff_device_id", id);
  }
  return id;
}

function loadOwnedIds(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem("ff_owned") || "[]")); } catch { return new Set(); }
}

const css = `
@keyframes ptPulse { 0%{transform:scale(0.8);opacity:0.8} 100%{transform:scale(1.9);opacity:0} }
@keyframes ffPop { from{transform:scale(0.85);opacity:0} to{transform:scale(1);opacity:1} }
@keyframes ldGlow { from{box-shadow:0 0 28px rgba(59,130,246,0.35)} to{box-shadow:0 0 48px rgba(139,92,246,0.45)} }
@keyframes setSlide { from{transform:translateY(-100%);opacity:0} to{transform:translateY(0);opacity:1} }

:root { --ink:#07080e; --brand:#3b82f6; --gold:#f59e0b; --green:#10b981; --rare:#f43f5e; --purple:#8b5cf6; }
.ff-map-root { position:fixed;inset:0;background:#07080e;font-family:'Inter','DM Sans',sans-serif;color:rgba(255,255,255,0.92);overflow:hidden }
#ff-leaflet-map { position:fixed;inset:0;z-index:1;filter:brightness(0.62) saturate(0.78) contrast(0.92);transform:scale(1.02);transform-origin:center }
.ff-atmo {
  position:fixed;inset:0;z-index:2;pointer-events:none;
  background:
    linear-gradient(to bottom,rgba(4,8,18,0.42) 0%,rgba(4,8,18,0.18) 18%,rgba(4,8,18,0.24) 50%,rgba(4,8,18,0.40) 100%),
    radial-gradient(ellipse at 50% 58%,rgba(255,255,255,0.03) 0%,rgba(255,255,255,0.00) 28%),
    radial-gradient(ellipse at 50% 60%,rgba(8,12,24,0.00) 32%,rgba(8,12,24,0.26) 72%,rgba(8,12,24,0.48) 100%)
}
.ff-center-glow { position:fixed;inset:0;z-index:3;pointer-events:none;background:radial-gradient(circle at 50% 60%,rgba(112,139,252,0.06) 0%,rgba(112,139,252,0.03) 18%,rgba(112,139,252,0.00) 40%) }
.ff-vignette { position:fixed;inset:0;z-index:4;pointer-events:none;box-shadow:inset 0 0 180px rgba(3,6,14,0.70),inset 0 0 80px rgba(3,6,14,0.45) }

/* ── TOP HUD ── */
.ff-hud { position:fixed;top:0;left:0;right:0;z-index:80;background:rgba(7,10,20,0.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(255,255,255,0.08) }
.ff-event-bar { display:flex;align-items:center;gap:6px;overflow-x:auto;padding:4px 14px 6px;scrollbar-width:none }
.ff-event-bar::-webkit-scrollbar { display:none }
.ff-event-pill { display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:800;white-space:nowrap;letter-spacing:0.5px;flex-shrink:0 }
.ff-3d-btn { margin-left:auto;flex-shrink:0;background:rgba(59,130,246,0.15);color:#60a5fa;font-size:10px;font-weight:800;padding:3px 10px;border-radius:20px;border:1px solid rgba(59,130,246,0.3);cursor:pointer;text-decoration:none;letter-spacing:0.5px }
.ff-hud-row { display:flex;align-items:center;justify-content:space-between;padding:10px 14px 10px }
.ff-hud-drop { display:flex;align-items:center;gap:7px;background:#7c3d0f;padding:6px 12px;border-radius:6px;border:1px solid rgba(251,191,36,0.25) }
.ff-hud-drop-val { color:#ffd166;font-weight:900;font-size:16px;line-height:1 }
.ff-hud-drop-timer { color:#fde68a;font-weight:700;font-size:10px;opacity:0.75 }
.ff-hud-bal { display:flex;flex-direction:column;align-items:center }
.ff-hud-bal-lbl { font-size:9px;color:rgba(255,255,255,0.4);font-weight:600;letter-spacing:0.8px;text-transform:uppercase }
.ff-hud-bal-val { font-size:20px;font-weight:800;color:#fefefd;line-height:1.1 }
.ff-hud-set { display:flex;flex-direction:column;align-items:flex-end;padding-left:14px;border-left:1px solid rgba(255,255,255,0.1) }
.ff-hud-set-lbl { font-size:9px;color:rgba(255,255,255,0.4);font-weight:600;letter-spacing:0.8px;text-transform:uppercase }
.ff-hud-set-val { font-size:20px;font-weight:800;color:#fefefd;line-height:1.1 }
.ff-qa-badge { font-size:9px;padding:3px 8px;border-radius:20px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#f59e0b;font-weight:700 }

/* ── SET COMPLETE BANNER ── */
.ff-set-banner { position:fixed;top:62px;left:50%;transform:translateX(-50%);z-index:90;width:84%;max-width:320px;animation:setSlide 0.4s cubic-bezier(0.34,1.56,0.64,1) }
.ff-set-top { background:#edf2f7;color:#16233f;font-weight:900;font-size:18px;text-align:center;padding:10px;border-radius:14px 14px 0 0;border:1px solid #d7dce5;letter-spacing:0.5px }
.ff-set-bot { background:#16233f;color:#fff;text-align:center;padding:10px 14px 12px;border-radius:0 0 14px 14px;border:1px solid rgba(255,255,255,0.1);border-top:none }
.ff-set-bonus { color:#ffbe3b;font-weight:900;font-size:17px;letter-spacing:1px;margin-top:3px }

/* ── BOTTOM PANEL ── */
.ff-bottom { position:fixed;bottom:0;left:0;right:0;z-index:80;background:rgba(7,10,20,0.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-top:1px solid rgba(255,255,255,0.08) }
.ff-cats { display:grid;grid-template-columns:repeat(6,1fr);gap:4px;padding:10px 12px 8px;border-bottom:1px solid rgba(255,255,255,0.07);background:rgba(5,8,20,0.96) }
.ff-cat { display:flex;flex-direction:column;align-items:center;gap:3px;cursor:pointer;opacity:0.72;transition:opacity 0.18s,transform 0.18s }
.ff-cat:hover { opacity:0.9;transform:translateY(-1px) }
.ff-cat.active { opacity:1;transform:translateY(-1px) }
.ff-cat-ic { width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.07);display:flex;align-items:center;justify-content:center;font-size:15px;transition:background 0.18s,border-color 0.18s,box-shadow 0.18s }
.ff-cat.active .ff-cat-ic { background:rgba(251,191,36,0.2);border-color:rgba(251,191,36,0.7);box-shadow:0 0 14px rgba(251,191,36,0.4),inset 0 0 8px rgba(251,191,36,0.12) }
.ff-cat-lbl { font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:0.8px;color:rgba(255,255,255,0.62) }
.ff-cat.active .ff-cat-lbl { color:#f59e0b }
.ff-action { display:flex;align-items:flex-end;justify-content:space-between;gap:12px;padding:14px 16px 26px }
.ff-action-info { flex:1;min-width:0 }
.ff-action-val { display:flex;align-items:baseline;gap:8px;margin-bottom:4px }
.ff-action-coins { font-size:28px;font-weight:900;color:#fefefd;line-height:1 }
.ff-action-cat { font-size:18px;font-weight:700;color:rgba(254,254,253,0.7);line-height:1 }
.ff-action-meta { font-size:12px;color:rgba(255,255,255,0.4);margin-bottom:10px }
.ff-set-progress { display:flex;flex-direction:column;gap:4px }
.ff-set-label { font-size:9px;color:#ffbe3b;font-weight:800;text-transform:uppercase;letter-spacing:1.5px;border-bottom:1px solid rgba(255,190,59,0.4);padding-bottom:2px;width:fit-content }
.ff-set-bars { display:flex;gap:4px;margin-top:2px }
.ff-set-bar { height:7px;width:32px;border-radius:3px }
.ff-go-btn { flex-shrink:0;background:linear-gradient(to bottom,#3ecf6e,#1a8f45);color:#fff;font-weight:900;font-size:22px;padding:16px 26px;border-radius:20px;border:none;border-bottom:4px solid #126630;box-shadow:0 12px 28px -8px rgba(26,143,69,0.8);cursor:pointer;display:flex;align-items:center;gap:9px;white-space:nowrap;transition:transform 0.13s;font-family:inherit;letter-spacing:0.2px }
.ff-go-btn:active { transform:scale(0.95) }
.ff-go-btn:disabled { opacity:0.5;cursor:not-allowed }

/* ── Scanner / Result ── */
.ff-scanner-modal { position:fixed;inset:0;z-index:300;background:rgba(0,0,0,0.9);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px }
.ff-scanner-inner { width:100%;max-width:380px }
.ff-scanner-label { text-align:center;font-size:14px;color:rgba(255,255,255,0.52);margin-bottom:16px }
.ff-video-wrap { position:relative;border-radius:20px;overflow:hidden;border:2px solid rgba(59,130,246,0.4) }
.ff-video-wrap video { width:100%;display:block }
.ff-scan-overlay { position:absolute;inset:0;display:flex;align-items:center;justify-content:center }
.ff-scan-box { width:200px;height:200px;border:3px solid rgba(59,130,246,0.7);border-radius:16px;box-shadow:0 0 0 9999px rgba(0,0,0,0.4) }
.ff-scan-cancel { margin-top:16px;width:100%;padding:13px;border-radius:12px;border:1px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.52);font-family:inherit;font-size:14px;cursor:pointer }
.ff-result-overlay { position:fixed;inset:0;z-index:400;background:rgba(0,0,0,0.75);display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(8px) }
.ff-result-card { background:#0d0f1a;border-radius:24px;padding:28px 22px;width:100%;max-width:340px;text-align:center;animation:ffPop 0.4s cubic-bezier(0.34,1.56,0.64,1) }
.ff-result-emoji { font-size:56px;margin-bottom:10px }
.ff-result-title { font-size:22px;font-weight:800;margin-bottom:6px }
.ff-result-sub { font-size:13px;color:rgba(255,255,255,0.52);margin-bottom:18px;line-height:1.6 }
.ff-reward-code { font-family:'DM Mono',monospace;font-size:18px;font-weight:700;padding:10px 20px;border-radius:12px;background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.3);color:#3b82f6;margin-bottom:18px;letter-spacing:2px }
.ff-result-coin { display:inline-flex;align-items:center;gap:6px;padding:8px 18px;border-radius:20px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:#f59e0b;font-size:18px;font-weight:800;margin-bottom:18px }
.ff-result-ok { width:100%;padding:13px;border-radius:13px;border:none;cursor:pointer;font-family:inherit;font-size:14px;font-weight:700;color:#fff;background:linear-gradient(135deg,#3b82f6,#1d4ed8) }

/* ── Loading ── */
.ff-loading { position:fixed;inset:0;z-index:500;background:#07080e;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px;text-align:center }
.ff-ld-logo { width:72px;height:72px;border-radius:20px;background:linear-gradient(135deg,#3b82f6,#8b5cf6);display:flex;align-items:center;justify-content:center;font-size:36px;margin:0 auto 18px;animation:ldGlow 2s ease-in-out infinite alternate }
.ff-ld-title { font-size:26px;font-weight:800;margin-bottom:4px }
.ff-ld-sub { font-size:11px;color:rgba(255,255,255,0.26);letter-spacing:3px;text-transform:uppercase;margin-bottom:24px }
.ff-ld-msg { font-size:13px;color:rgba(255,255,255,0.52);min-height:20px;margin-bottom:12px }
.ff-ld-track { width:160px;height:3px;border-radius:2px;background:rgba(255,255,255,0.06);margin:0 auto 20px;overflow:hidden }
.ff-ld-fill { height:100%;border-radius:2px;background:var(--brand);transition:width 0.5s ease }
.leaflet-control-zoom { display:none !important }
.leaflet-control-attribution { background:rgba(0,0,0,0.3) !important;color:rgba(255,255,255,0.12) !important;font-size:8px !important }
/* Counter-filter so markers keep full vivid color despite map dimming */
.leaflet-marker-pane { filter:brightness(1.61) saturate(1.28) contrast(1.09) }
.leaflet-shadow-pane { display:none }
`;

export default function ResidentMap() {
  const mapRef = useRef<L.Map | null>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const deviceId = useRef(getDeviceId());
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());

  const [loading, setLoading] = useState(true);
  const [loadMsg, setLoadMsg] = useState("Requesting location...");
  const [loadPct, setLoadPct] = useState(10);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [scanning, setScanning] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [chosenBiz, setChosenBiz] = useState<Business | null>(null);
  const [coins, setCoins] = useState(() => parseInt(localStorage.getItem("ff_coins") || "0"));
  const [ownedIds, setOwnedIds] = useState<Set<string>>(loadOwnedIds);
  const [activeCat, setActiveCat] = useState(-1); // -1 = all
  const [showSetBanner, setShowSetBanner] = useState(false);
  const [activeEvents, setActiveEvents] = useState<Array<{ id: string; type: string; name: string; config: Record<string, number> }>>([]);
  const [env] = useState(() => new URLSearchParams(window.location.search).get("env") || "prod");
  const isDemo = env === "qa" || new URLSearchParams(window.location.search).get("demo") === "1";

  const setSize = Math.min(3, businesses.length);
  const ownedCount = ownedIds.size;
  const setProgress = ownedCount % setSize;
  const setsCompleted = Math.floor(ownedCount / setSize);

  const fmtD = (d?: number) => d == null ? "?" : d < 1000 ? `${Math.round(d)}m` : `${(d / 1000).toFixed(1)}km`;

  const sorted = useMemo(
    () => [...businesses].sort((a, b) => (a.distanceM ?? 9999) - (b.distanceM ?? 9999)),
    [businesses]
  );

  function getTier(biz: Business, chosen: Business | null): Tier {
    if (chosen && biz.id === chosen.id) return "primary";
    const idx = sorted.findIndex(b => b.id === biz.id);
    return idx <= 1 ? "secondary" : "tertiary";
  }

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  useEffect(() => {
    fetch("/api/public/ff/events")
      .then(r => r.ok ? r.json() : [])
      .then(setActiveEvents)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const loadBusinesses = async (lat?: number, lng?: number) => {
      try {
        const url = lat != null && lng != null
          ? `/api/businesses?lat=${lat}&lng=${lng}&radius=50000&env=${env}`
          : `/api/businesses?env=${env}`;
        const r = await fetch(url);
        const data: Business[] = await r.json();
        setBusinesses(data);
        if (isDemo && data.length > 0 && mapRef.current)
          mapRef.current.setView([data[0].lat, data[0].lng], 17);
        return data;
      } catch { return []; }
    };

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserPos({ lat, lng });
        setLoadMsg("Finding businesses near you...");
        setLoadPct(55);
        await loadBusinesses(lat, lng);
        setLoadPct(100);
        setTimeout(() => setLoading(false), 400);
      },
      async () => {
        const fallbackLat = isDemo ? 27.854 : 27.9506;
        const fallbackLng = isDemo ? -82.317 : -82.4572;
        setUserPos({ lat: fallbackLat, lng: fallbackLng });
        await loadBusinesses();
        setLoadPct(100);
        setTimeout(() => setLoading(false), 600);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [env, isDemo]);

  useEffect(() => {
    if (!mapRef.current || !isDemo || businesses.length === 0) return;
    mapRef.current.setView([businesses[0].lat, businesses[0].lng], 17);
  }, [businesses, isDemo]);

  useEffect(() => {
    if (loading || !mapDivRef.current || mapRef.current) return;

    const demoCenter: [number, number] = [27.854, -82.317];
    const center: [number, number] = isDemo && businesses.length > 0
      ? [businesses[0].lat, businesses[0].lng]
      : isDemo ? demoCenter
      : userPos ? [userPos.lat, userPos.lng]
      : [27.9506, -82.4572];

    const map = L.map(mapDivRef.current, { center, zoom: 17, zoomControl: false, attributionControl: true });

    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: "&copy; Esri, Maxar, Earthstar Geographics", maxZoom: 20,
    }).addTo(map);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; CARTO", subdomains: "abcd", maxZoom: 20, opacity: 0.88,
    }).addTo(map);

    if (userPos) {
      const el = document.createElement("div");
      el.style.cssText = "width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 5px rgba(59,130,246,0.25),0 2px 8px rgba(0,0,0,0.5)";
      L.marker([userPos.lat, userPos.lng], {
        icon: L.divIcon({ html: el.outerHTML, className: "", iconAnchor: [8, 8] }),
        zIndexOffset: 1000,
      }).addTo(map);
    }

    markersMapRef.current.clear();
    businesses.forEach((biz) => {
      const owned = ownedIds.has(biz.id);
      const tier = getTier(biz, chosenBiz);
      const marker = L.marker([biz.lat, biz.lng], {
        icon: createPropertyTile(biz, tier, owned),
        zIndexOffset: tier === "primary" ? 500 : tier === "secondary" ? 100 : 0,
      }).addTo(map);
      marker.on("click", () => setChosenBiz(biz));
      markersMapRef.current.set(biz.id, marker);
    });

    mapRef.current = map;
  }, [loading, userPos, businesses]);

  // Refresh marker icons when chosenBiz or ownedIds change
  useEffect(() => {
    markersMapRef.current.forEach((marker, bizId) => {
      const biz = businesses.find(b => b.id === bizId);
      if (!biz) return;
      const owned = ownedIds.has(biz.id);
      const tier = getTier(biz, chosenBiz);
      marker.setIcon(createPropertyTile(biz, tier, owned));
      marker.setZIndexOffset(tier === "primary" ? 500 : tier === "secondary" ? 100 : 0);
    });
  }, [chosenBiz, ownedIds, businesses]);

  // Filter markers by selected category
  useEffect(() => {
    markersMapRef.current.forEach((marker, bizId) => {
      const biz = businesses.find(b => b.id === bizId);
      const visible = activeCat === -1 || !biz || catMatchesBiz(biz.category, activeCat);
      const el = marker.getElement();
      if (el) el.style.opacity = visible ? "" : "0.15";
      if (el) el.style.pointerEvents = visible ? "" : "none";
    });
  }, [activeCat, businesses]);

  const stopScanner = useCallback(() => {
    if (scanLoopRef.current) { cancelAnimationFrame(scanLoopRef.current); scanLoopRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (videoRef.current) { videoRef.current.srcObject = null; }
    setScanning(false);
  }, []);

  const startScanner = useCallback(async () => {
    setScanning(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      setTimeout(() => {
        if (!videoRef.current) return;
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        const canvas = canvasRef.current!;
        const ctx = canvas.getContext("2d")!;
        const scan = () => {
          const video = videoRef.current;
          if (!video || video.readyState < 2) { scanLoopRef.current = requestAnimationFrame(scan); return; }
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const code = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
          if (code?.data) { stopScanner(); handleQRCode(code.data); }
          else scanLoopRef.current = requestAnimationFrame(scan);
        };
        scanLoopRef.current = requestAnimationFrame(scan);
      }, 300);
    } catch { stopScanner(); alert("Camera access denied."); }
  }, [stopScanner]);

  const handleQRCode = useCallback(async (data: string) => {
    let nonce = data;
    const match = data.match(/\/scan\/[^/]+\/([^/?#]+)/);
    if (match) nonce = match[1];
    try {
      const body: Record<string, unknown> = { nonce, device_id: deviceId.current, env };
      if (userPos) { body.lat = userPos.lat; body.lng = userPos.lng; }
      const r = await fetch("/api/scan/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result: ScanResult = await r.json();
      handleScanResult(result, chosenBiz?.id);
    } catch { setScanResult({ success: false, reason: "network", message: "Network error. Try again." }); }
  }, [userPos, env, chosenBiz]);

  const simulateScan = useCallback(async (biz: Business) => {
    setSimulating(true);
    try {
      const body: Record<string, unknown> = { businessId: biz.id, device_id: deviceId.current };
      if (userPos) { body.lat = userPos.lat; body.lng = userPos.lng; }
      const r = await fetch("/api/scan/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result: ScanResult = await r.json();
      handleScanResult(result, biz.id);
    } catch { setScanResult({ success: false, reason: "network", message: "Network error. Try again." }); }
    finally { setSimulating(false); }
  }, [userPos]);

  function handleScanResult(result: ScanResult, bizId?: string) {
    setScanResult(result);
    if (result.success) {
      if (result.total_coins !== undefined) {
        setCoins(result.total_coins);
        localStorage.setItem("ff_coins", String(result.total_coins));
      }
      if (bizId) {
        setOwnedIds(prev => {
          const next = new Set(prev);
          next.add(bizId);
          localStorage.setItem("ff_owned", JSON.stringify([...next]));
          const newCount = next.size;
          const setSize2 = Math.min(3, businesses.length);
          if (setSize2 > 0 && newCount > 0 && newCount % setSize2 === 0) {
            setShowSetBanner(true);
            setTimeout(() => setShowSetBanner(false), 4000);
          }
          return next;
        });
      }
    }
  }

  const chosen = chosenBiz ?? sorted[0] ?? null;
  const isSetCompleter = chosen && setSize > 0 && ((setProgress + 1) % setSize === 0);

  if (loading) {
    return (
      <div className="ff-loading">
        <div className="ff-ld-logo">📍</div>
        <div className="ff-ld-title" style={{ color: "#fefefd" }}>FLYER<span style={{ color: "#3b82f6" }}>FI</span></div>
        <div className="ff-ld-sub">Hunt Mode</div>
        <div className="ff-ld-msg">{loadMsg}</div>
        <div className="ff-ld-track"><div className="ff-ld-fill" style={{ width: `${loadPct}%` }} /></div>
      </div>
    );
  }

  return (
    <div className="ff-map-root">
      <style>{css}</style>
      <div id="ff-leaflet-map" ref={mapDivRef} />
      <div className="ff-atmo" />
      <div className="ff-center-glow" />
      <div className="ff-vignette" />

      {/* ── TOP HUD ── */}
      <div className="ff-hud">
        <div className="ff-hud-row">
          <div className="ff-hud-drop">
            <div>
              <div className="ff-hud-drop-val">{chosen ? `${chosen.coins}🪙 DROP` : "HUNT MODE"}</div>
              <div className="ff-hud-drop-timer">{chosen?.name ?? "Find a business"}</div>
            </div>
          </div>
          <div className="ff-hud-bal">
            <div className="ff-hud-bal-lbl">Balance</div>
            <div className="ff-hud-bal-val">{coins}🪙</div>
          </div>
          <div className="ff-hud-set">
            <div className="ff-hud-set-lbl">Set</div>
            <div className="ff-hud-set-val" style={{ color: setsCompleted > 0 ? "#fbbf24" : "#fefefd" }}>
              {setProgress}/{setSize}
            </div>
          </div>
          {env === "qa" && <div className="ff-qa-badge" style={{ marginLeft: 6 }}>QA</div>}
        </div>
        {(activeEvents.length > 0) && (
          <div className="ff-event-bar">
            {activeEvents.map(ev => {
              const icon = ev.type === "bonus_multiplier" ? "⚡" : ev.type === "lucky_scan" ? "🎲" : ev.type === "streak_bonus" ? "🔥" : "🎁";
              const color = ev.type === "bonus_multiplier" ? "#f59e0b" : ev.type === "lucky_scan" ? "#8b5cf6" : ev.type === "streak_bonus" ? "#ef4444" : "#10b981";
              return (
                <div key={ev.id} className="ff-event-pill" style={{ background: `${color}18`, color, border: `1px solid ${color}35` }}>
                  {icon} {ev.name}
                </div>
              );
            })}
            <a href="/resident/3d" className="ff-3d-btn">🌍 3D</a>
          </div>
        )}
        {activeEvents.length === 0 && (
          <div className="ff-event-bar" style={{ justifyContent: "flex-end" }}>
            <a href="/resident/3d" className="ff-3d-btn">🌍 3D Mode</a>
          </div>
        )}
      </div>

      {/* ── SET COMPLETE BANNER ── */}
      {showSetBanner && (
        <div className="ff-set-banner">
          <div className="ff-set-top">SET COMPLETE!</div>
          <div className="ff-set-bot">
            <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", fontWeight: 600 }}>
              Community Set: <strong>{setSize}/{setSize}</strong>
            </div>
            <div className="ff-set-bonus">+BONUS COINS</div>
          </div>
        </div>
      )}

      {/* ── BOTTOM PANEL ── */}
      {businesses.length > 0 && chosen && (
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

          <div className="ff-action">
            <div className="ff-action-info">
              <div className="ff-action-val">
                <span className="ff-action-coins">+{chosen.coins}🪙</span>
                <span style={{ color: "rgba(255,255,255,0.3)", fontSize: 22 }}>•</span>
                <span className="ff-action-cat">{chosen.category || "Location"}</span>
              </div>
              <div className="ff-action-meta">
                {fmtD(chosen.distanceM)}
                {chosen.rewardText && ` · ${chosen.rewardText}`}
              </div>
              {isSetCompleter && (
                <div className="ff-set-progress">
                  <div className="ff-set-label">Completes Your Set</div>
                  <div className="ff-set-bars">
                    {Array.from({ length: setSize }).map((_, i) => (
                      <div
                        key={i}
                        className="ff-set-bar"
                        style={{ background: i < setProgress ? "#fbbf24" : i === setProgress ? "#fde68a" : "rgba(255,255,255,0.1)" }}
                      />
                    ))}
                  </div>
                </div>
              )}
              {!isSetCompleter && setProgress > 0 && (
                <div className="ff-set-progress">
                  <div className="ff-set-bars">
                    {Array.from({ length: setSize }).map((_, i) => (
                      <div key={i} className="ff-set-bar" style={{ background: i < setProgress ? "#fbbf24" : "rgba(255,255,255,0.1)" }} />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              className="ff-go-btn"
              onClick={() => isDemo ? simulateScan(chosen) : startScanner()}
              disabled={simulating}
              data-testid="button-go-there"
            >
              <span style={{ fontSize: 18 }}>{simulating ? "⏳" : isDemo ? "⚡" : "→"}</span>
              <span>{simulating ? "Scanning…" : isDemo ? "Simulate" : "Go There"}</span>
            </button>
          </div>
        </div>
      )}

      {businesses.length === 0 && !loading && (
        <div className="ff-bottom" style={{ padding: "18px 16px 28px", textAlign: "center" }}>
          <div style={{ color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            No stops near you.{" "}
            {env !== "qa" && <a href="?env=qa" style={{ color: "#3b82f6" }}>Try QA mode</a>}
          </div>
        </div>
      )}

      {scanning && (
        <div className="ff-scanner-modal">
          <canvas ref={canvasRef} style={{ display: "none" }} />
          <div className="ff-scanner-inner">
            <div className="ff-scanner-label">Point your camera at the QR code on the flyer</div>
            <div className="ff-video-wrap">
              <video ref={videoRef} autoPlay playsInline muted style={{ borderRadius: 18 }} />
              <div className="ff-scan-overlay"><div className="ff-scan-box" /></div>
            </div>
            <button className="ff-scan-cancel" onClick={stopScanner}>Cancel</button>
          </div>
        </div>
      )}

      {scanResult && (
        <div className="ff-result-overlay">
          <div
            className="ff-result-card"
            style={{ border: scanResult.success ? "1px solid rgba(16,185,129,0.3)" : "1px solid rgba(244,63,94,0.3)" }}
          >
            <div className="ff-result-emoji">
              {scanResult.success ? "🎉" : scanResult.reason === "daily_limit" ? "⏳" : scanResult.reason === "proximity" ? "📍" : "❌"}
            </div>
            <div className="ff-result-title" style={{ color: scanResult.success ? "#10b981" : "#f43f5e" }}>
              {scanResult.success ? "Reward Unlocked!" : "Not Validated"}
            </div>
            <div className="ff-result-sub">
              {scanResult.success
                ? `You're at ${scanResult.business?.name || chosen?.name}`
                : scanResult.message}
            </div>
            {scanResult.success && scanResult.earned_coins != null && (
              <div className="ff-result-coin">🪙 +{scanResult.earned_coins} coins</div>
            )}
            {scanResult.reward && (
              <>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", marginBottom: 6 }}>Your reward code</div>
                <div className="ff-reward-code">{scanResult.reward.code}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", marginBottom: 18 }}>
                  Show this at {scanResult.reward.business} · Expires in 24h
                </div>
              </>
            )}
            <button className="ff-result-ok" onClick={() => setScanResult(null)}>
              {scanResult.success ? "Awesome!" : "Got it"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
