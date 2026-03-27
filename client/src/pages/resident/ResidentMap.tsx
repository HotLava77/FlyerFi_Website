import { useEffect, useRef, useState, useCallback } from "react";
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
  reward?: {
    code: string;
    text: string;
    business: string;
    expires_at: string;
  };
  business?: { name: string; icon: string; address: string };
}

const css = `
:root {
  --ink: #07080e;
  --brand: #3b82f6;
  --gold: #f59e0b;
  --green: #10b981;
  --rare: #f43f5e;
  --purple: #8b5cf6;
  --t1: rgba(255,255,255,0.92);
  --t2: rgba(255,255,255,0.52);
  --t3: rgba(255,255,255,0.26);
}
.ff-map-root { position: fixed; inset: 0; background: #07080e; font-family: 'DM Sans', 'Inter', sans-serif; color: rgba(255,255,255,0.92); overflow: hidden; }
#ff-leaflet-map { position: fixed; inset: 0; z-index: 1; filter: brightness(0.62) saturate(1.05) hue-rotate(8deg); }
.ff-atmo { position: fixed; inset: 0; z-index: 2; background: radial-gradient(ellipse at 50% 65%, transparent 40%, rgba(7,8,14,0.6) 100%); pointer-events: none; }
.ff-top { position: fixed; top: 0; left: 0; right: 0; z-index: 80; padding: 12px 14px 0; background: linear-gradient(to bottom, rgba(7,8,14,0.96) 55%, transparent); }
.ff-toprow { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.ff-brand { font-weight: 800; font-size: 19px; letter-spacing: 1px; }
.ff-loc { font-size: 10px; color: var(--t3); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ff-coins { display: flex; align-items: center; gap: 5px; background: rgba(245,158,11,0.15); border: 1px solid rgba(245,158,11,0.3); border-radius: 20px; padding: 5px 11px; font-size: 13px; font-weight: 700; color: var(--gold); }
.ff-mode-t { display: flex; border-radius: 20px; overflow: hidden; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.03); }
.ff-mt-b { padding: 6px 14px; font-size: 11px; font-weight: 600; cursor: pointer; background: none; border: none; color: var(--t3); font-family: inherit; transition: all 0.2s; }
.ff-mt-b.on { background: var(--brand); color: #fff; border-radius: 20px; }
.ff-opp { display: flex; flex-direction: column; align-items: center; gap: 4px; cursor: pointer; }
.ff-opp-pulse { position: absolute; top: 50%; left: 50%; border-radius: 50%; border: 1.5px solid rgba(59,130,246,0.35); transform: translate(-50%,-50%); animation: ffPulse 2.6s ease-out infinite; }
@keyframes ffPulse { 0% { transform: translate(-50%,-50%) scale(0.7); opacity: 0.8; } 100% { transform: translate(-50%,-50%) scale(2.4); opacity: 0; } }
.ff-opp-disc { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 20px; border: 2px solid rgba(59,130,246,0.5); background: #07080e; position: relative; z-index: 2; box-shadow: 0 0 12px rgba(59,130,246,0.25); }
.ff-opp-tag { font-size: 10px; font-weight: 600; padding: 3px 8px; border-radius: 20px; border: 1px solid rgba(59,130,246,0.2); background: rgba(7,8,14,0.9); color: rgba(59,130,246,0.8); white-space: nowrap; backdrop-filter: blur(4px); }
.ff-bottom { position: fixed; bottom: 0; left: 0; right: 0; z-index: 80; padding: 0 14px 28px; background: linear-gradient(to top, rgba(7,8,14,0.97) 65%, transparent); display: none; }
.ff-bottom.show { display: block; }
.ff-card { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 20px; padding: 18px; margin-bottom: 10px; }
.ff-biz-header { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.ff-biz-icon { width: 48px; height: 48px; border-radius: 50%; background: rgba(59,130,246,0.12); border: 2px solid rgba(59,130,246,0.3); display: flex; align-items: center; justify-content: center; font-size: 22px; }
.ff-biz-name { font-size: 17px; font-weight: 700; }
.ff-biz-addr { font-size: 11px; color: var(--t3); margin-top: 2px; }
.ff-reward-pill { display: inline-flex; align-items: center; gap: 5px; padding: 5px 12px; border-radius: 20px; background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.3); font-size: 12px; color: var(--green); font-weight: 600; margin-bottom: 12px; }
.ff-coins-badge { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--gold); font-weight: 700; }
.ff-scan-btn { width: 100%; padding: 15px; border-radius: 14px; border: none; cursor: pointer; font-family: inherit; font-size: 15px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #3b82f6, #1d4ed8); box-shadow: 0 3px 16px rgba(59,130,246,0.4); transition: all 0.2s; }
.ff-scan-btn:active { transform: scale(0.97); }
.ff-scan-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ff-close-btn { float: right; background: none; border: none; color: var(--t3); cursor: pointer; font-size: 20px; line-height: 1; padding: 0; margin-top: -2px; }
.ff-scanner-modal { position: fixed; inset: 0; z-index: 300; background: rgba(0,0,0,0.9); display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px; }
.ff-scanner-inner { width: 100%; max-width: 380px; }
.ff-scanner-label { text-align: center; font-size: 14px; color: var(--t2); margin-bottom: 16px; }
.ff-video-wrap { position: relative; border-radius: 20px; overflow: hidden; border: 2px solid rgba(59,130,246,0.4); }
.ff-video-wrap video { width: 100%; display: block; }
.ff-scan-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.ff-scan-box { width: 200px; height: 200px; border: 3px solid rgba(59,130,246,0.7); border-radius: 16px; box-shadow: 0 0 0 9999px rgba(0,0,0,0.4); }
.ff-scan-cancel { margin-top: 16px; width: 100%; padding: 13px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.05); color: var(--t2); font-family: inherit; font-size: 14px; cursor: pointer; }
.ff-result-overlay { position: fixed; inset: 0; z-index: 400; background: rgba(0,0,0,0.75); display: flex; align-items: center; justify-content: center; padding: 20px; backdrop-filter: blur(8px); }
.ff-result-card { background: #0d0f1a; border-radius: 24px; padding: 28px 22px; width: 100%; max-width: 340px; text-align: center; animation: ffPop 0.4s cubic-bezier(0.34,1.56,0.64,1); }
@keyframes ffPop { from { transform: scale(0.85); opacity: 0; } to { transform: scale(1); opacity: 1; } }
.ff-result-emoji { font-size: 56px; margin-bottom: 10px; }
.ff-result-title { font-size: 22px; font-weight: 800; margin-bottom: 6px; }
.ff-result-sub { font-size: 13px; color: var(--t2); margin-bottom: 18px; line-height: 1.6; }
.ff-reward-code { font-family: 'DM Mono', monospace; font-size: 18px; font-weight: 700; padding: 10px 20px; border-radius: 12px; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.3); color: var(--brand); margin-bottom: 18px; letter-spacing: 2px; }
.ff-result-coin { display: inline-flex; align-items: center; gap: 6px; padding: 8px 18px; border-radius: 20px; background: rgba(245,158,11,0.15); border: 1px solid rgba(245,158,11,0.3); color: var(--gold); font-size: 18px; font-weight: 800; margin-bottom: 18px; }
.ff-result-ok { width: 100%; padding: 13px; border-radius: 13px; border: none; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: 700; color: #fff; background: linear-gradient(135deg, #3b82f6, #1d4ed8); }
.ff-error-card { border: 1px solid rgba(244,63,94,0.3); }
.ff-loading { position: fixed; inset: 0; z-index: 500; background: #07080e; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 32px; text-align: center; }
.ff-ld-logo { width: 72px; height: 72px; border-radius: 20px; background: linear-gradient(135deg, #3b82f6, #8b5cf6); display: flex; align-items: center; justify-content: center; font-size: 36px; margin: 0 auto 18px; box-shadow: 0 0 32px rgba(59,130,246,0.4); animation: ldGlow 2s ease-in-out infinite alternate; }
@keyframes ldGlow { from { box-shadow: 0 0 28px rgba(59,130,246,0.35); } to { box-shadow: 0 0 48px rgba(139,92,246,0.45); } }
.ff-ld-title { font-size: 26px; font-weight: 800; margin-bottom: 4px; }
.ff-ld-sub { font-size: 11px; color: var(--t3); letter-spacing: 3px; text-transform: uppercase; margin-bottom: 24px; }
.ff-ld-msg { font-size: 13px; color: var(--t2); min-height: 20px; margin-bottom: 12px; }
.ff-ld-track { width: 160px; height: 3px; border-radius: 2px; background: rgba(255,255,255,0.06); margin: 0 auto 20px; overflow: hidden; }
.ff-ld-fill { height: 100%; border-radius: 2px; background: var(--brand); transition: width 0.5s ease; }
.leaflet-control-zoom { display: none !important; }
.leaflet-control-attribution { background: rgba(0,0,0,0.3) !important; color: rgba(255,255,255,0.15) !important; font-size: 8px !important; }

/* ── Choice Panel ── */
.ff-choice-panel { position: fixed; bottom: 0; left: 0; right: 0; z-index: 80; padding: 0 13px 28px; background: linear-gradient(to top, rgba(7,8,14,0.98) 60%, transparent); }
.ff-tension { display: flex; align-items: center; gap: 9px; padding: 9px 13px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.08); border-radius: 14px; margin-bottom: 9px; cursor: pointer; transition: all 0.2s; }
.ff-tension:active { transform: scale(0.98); }
.ff-tension.urgent { border-color: rgba(244,63,94,0.45); background: rgba(244,63,94,0.07); }
.ff-t-ic { font-size: 22px; }
.ff-t-bd { flex: 1; min-width: 0; }
.ff-t-hl { font-size: 12px; font-weight: 700; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ff-t-sb { font-size: 10px; color: var(--t3); margin-top: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ff-t-ch { font-size: 18px; color: var(--t3); }
.ff-choice-row { display: flex; gap: 7px; margin-bottom: 9px; }
.ff-cc { flex: 1; padding: 10px 8px 11px; border-radius: 14px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); cursor: pointer; transition: all 0.18s; display: flex; flex-direction: column; gap: 4px; position: relative; overflow: hidden; }
.ff-cc:active { transform: scale(0.93); }
.ff-cc.selected { outline: 2px solid var(--brand); outline-offset: 1px; }
.ff-cc.easy { border-color: rgba(16,185,129,0.3); background: rgba(16,185,129,0.05); }
.ff-cc.smart { border-color: rgba(59,130,246,0.35); background: rgba(59,130,246,0.05); }
.ff-cc.wild { border-color: rgba(139,92,246,0.35); background: rgba(139,92,246,0.05); }
.ff-cc-label { font-size: 9px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; margin-bottom: 2px; }
.ff-cc.easy .ff-cc-label { color: var(--green); }
.ff-cc.smart .ff-cc-label { color: var(--brand); }
.ff-cc.wild .ff-cc-label { color: var(--purple); }
.ff-cc-rec { position: absolute; top: 5px; right: 6px; font-size: 8px; font-weight: 800; letter-spacing: 0.8px; padding: 2px 5px; border-radius: 20px; text-transform: uppercase; background: var(--brand); color: #fff; }
.ff-cc-icon { font-size: 22px; }
.ff-cc-name { font-size: 11px; font-weight: 700; line-height: 1.2; }
.ff-cc-dist { font-size: 11px; font-weight: 700; margin-top: 1px; }
.ff-cc-why { font-size: 9px; color: var(--t3); margin-top: 2px; }
.ff-main-scan-btn { width: 100%; padding: 16px; border-radius: 16px; border: none; cursor: pointer; font-family: inherit; font-size: 16px; font-weight: 700; letter-spacing: 0.5px; color: #fff; background: linear-gradient(135deg, var(--brand), #1d4ed8); box-shadow: 0 4px 20px rgba(59,130,246,0.4); display: flex; align-items: center; justify-content: center; gap: 9px; transition: transform 0.15s; }
.ff-main-scan-btn:active { transform: scale(0.97); }
.ff-main-scan-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.ff-main-scan-btn.demo { background: linear-gradient(135deg, #8b5cf6, #6d28d9); box-shadow: 0 4px 20px rgba(139,92,246,0.4); }
`;

function getDeviceId(): string {
  let id = localStorage.getItem("ff_device_id");
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
    localStorage.setItem("ff_device_id", id);
  }
  return id;
}

function createMarkerIcon(biz: Business) {
  const el = document.createElement("div");
  el.className = "ff-opp";
  el.innerHTML = `
    <div style="position:relative">
      <div class="ff-opp-pulse"></div>
      <div class="ff-opp-disc">${biz.icon}</div>
    </div>
    <div class="ff-opp-tag">${biz.coins}🪙 ${biz.name}</div>
  `;
  return L.divIcon({ html: el.outerHTML, className: "", iconAnchor: [21, 50], iconSize: [42, 60] });
}

export default function ResidentMap() {
  const mapRef = useRef<L.Map | null>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const deviceId = useRef(getDeviceId());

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
  const [locationLabel, setLocationLabel] = useState("Locating...");
  const [env] = useState(() => new URLSearchParams(window.location.search).get("env") || "prod");
  const isDemo = env === "qa" || new URLSearchParams(window.location.search).get("demo") === "1";

  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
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
        // In QA/demo mode, auto-pan map to first business location
        if (isDemo && data.length > 0 && mapRef.current) {
          mapRef.current.setView([data[0].lat, data[0].lng], 16);
        }
        return data;
      } catch {
        return [];
      }
    };

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserPos({ lat, lng });
        setLoadMsg("Finding businesses near you...");
        setLoadPct(55);
        const data = await loadBusinesses(lat, lng);
        setLocationLabel(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        setLoadMsg("Map loading...");
        setLoadPct(100);
        setTimeout(() => setLoading(false), 400);
      },
      async () => {
        setLoadMsg(isDemo ? "Loading demo locations..." : "Location denied — showing Tampa Bay area");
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

  // Auto-pan to first business in demo mode once map + businesses both exist
  useEffect(() => {
    if (!mapRef.current || !isDemo || businesses.length === 0) return;
    mapRef.current.setView([businesses[0].lat, businesses[0].lng], 16);
  }, [businesses, isDemo]);

  useEffect(() => {
    if (loading || !mapDivRef.current) return;
    if (mapRef.current) return;

    // In demo mode, center on QA businesses area; otherwise user's location
    const demoCenter: [number, number] = [27.854, -82.317];
    const center: [number, number] = isDemo && businesses.length > 0
      ? [businesses[0].lat, businesses[0].lng]
      : isDemo
      ? demoCenter
      : userPos
      ? [userPos.lat, userPos.lng]
      : [27.9506, -82.4572];

    const map = L.map(mapDivRef.current, {
      center,
      zoom: 17,
      zoomControl: false,
      attributionControl: true,
    });

    // Layer 1: ESRI satellite imagery base
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
      attribution: '&copy; Esri, Maxar, Earthstar Geographics',
      maxZoom: 20,
    }).addTo(map);

    // Layer 2: CartoDB dark street labels on top
    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://carto.com">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20,
      opacity: 0.88,
    }).addTo(map);

    if (userPos) {
      const playerEl = document.createElement("div");
      playerEl.style.cssText = "width:18px;height:18px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 5px rgba(59,130,246,0.2),0 2px 8px rgba(0,0,0,0.5);";
      L.marker([userPos.lat, userPos.lng], {
        icon: L.divIcon({ html: playerEl.outerHTML, className: "", iconAnchor: [9, 9] }),
        zIndexOffset: 1000,
      }).addTo(map);
    }

    businesses.forEach((biz) => {
      const marker = L.marker([biz.lat, biz.lng], { icon: createMarkerIcon(biz) }).addTo(map);
      marker.on("click", () => setChosenBiz(biz));
    });

    mapRef.current = map;
  }, [loading, userPos, businesses]);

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
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height);
          if (code?.data) {
            stopScanner();
            handleQRCode(code.data);
          } else {
            scanLoopRef.current = requestAnimationFrame(scan);
          }
        };
        scanLoopRef.current = requestAnimationFrame(scan);
      }, 300);
    } catch {
      stopScanner();
      alert("Camera access denied. Please allow camera permission to scan QR codes.");
    }
  }, [stopScanner]);

  const handleQRCode = useCallback(async (data: string) => {
    let nonce = data;
    // Extract nonce from URL patterns like /scan/home/QA-TEST-HOME-2024
    const match = data.match(/\/scan\/[^/]+\/([^/?#]+)/);
    if (match) nonce = match[1];

    try {
      const body: Record<string, unknown> = {
        nonce,
        device_id: deviceId.current,
        env,
      };
      if (userPos) { body.lat = userPos.lat; body.lng = userPos.lng; }

      const r = await fetch("/api/scan/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result: ScanResult = await r.json();
      setScanResult(result);

      if (result.success && result.total_coins !== undefined) {
        setCoins(result.total_coins);
        localStorage.setItem("ff_coins", String(result.total_coins));
      }
    } catch {
      setScanResult({ success: false, reason: "network", message: "Network error. Try again." });
    }
  }, [userPos, env]);

  const simulateScan = useCallback(async (biz: Business) => {
    setSimulating(true);
    try {
      const body: Record<string, unknown> = {
        businessId: biz.id,
        device_id: deviceId.current,
      };
      if (userPos) { body.lat = userPos.lat; body.lng = userPos.lng; }

      const r = await fetch("/api/scan/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result: ScanResult = await r.json();
      setScanResult(result);

      if (result.success && result.total_coins !== undefined) {
        setCoins(result.total_coins);
        localStorage.setItem("ff_coins", String(result.total_coins));
      }
    } catch {
      setScanResult({ success: false, reason: "network", message: "Network error. Try again." });
    } finally {
      setSimulating(false);
    }
  }, [userPos]);

  if (loading) {
    return (
      <div className="ff-loading">
        <div className="ff-ld-logo">📍</div>
        <div className="ff-ld-title" style={{ color: "#fefefd" }}>FLYER<span style={{ color: "#3b82f6" }}>FI</span></div>
        <div className="ff-ld-sub">Resident App</div>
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

      <div className="ff-top">
        <div className="ff-toprow">
          <div className="ff-brand" style={{ color: "#fefefd" }}>
            FLYER<span style={{ color: "#3b82f6" }}>FI</span>
          </div>
          <div className="ff-loc">📍 {locationLabel}</div>
          <div className="ff-coins">🪙 {coins}</div>
        </div>
        <div className="ff-toprow" style={{ marginBottom: 6 }}>
          <div className="ff-mode-t">
            <button className="ff-mt-b on">Explore</button>
            <button className="ff-mt-b">My Rewards</button>
          </div>
          <div style={{ flex: 1 }} />
          {env === "qa" && (
            <div style={{ fontSize: 10, padding: "4px 10px", borderRadius: 20, background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)", color: "#f59e0b", fontWeight: 700 }}>
              QA MODE
            </div>
          )}
        </div>
      </div>

      {/* ── Choice Panel ── */}
      {businesses.length > 0 && (() => {
        const sorted = [...businesses].sort((a, b) => (a.distanceM ?? 9999) - (b.distanceM ?? 9999));
        const easy = sorted[0] ?? null;
        const smart = [...businesses].sort((a, b) => b.coins - a.coins).find(b => b.id !== easy?.id) ?? sorted[1] ?? null;
        const wild = businesses.find(b => b.id !== easy?.id && b.id !== smart?.id) ?? sorted[2] ?? easy;
        const chosen = chosenBiz ?? easy;
        const fmtD = (d?: number) => d == null ? "?" : d < 1000 ? `${Math.round(d)}m` : `${(d / 1000).toFixed(1)}km`;

        const slots = [
          { biz: easy,  role: "easy",  label: "⚡ Quick Win",  why: easy  ? `${fmtD(easy.distanceM)} · closest` : "",  rec: true  },
          { biz: smart, role: "smart", label: "🎯 Best Value", why: smart ? `+${smart.coins} coins · best`      : "",  rec: false },
          { biz: wild,  role: "wild",  label: "🎲 Wild Card",  why: wild  ? wild.address                        : "",  rec: false },
        ] as const;

        const tensionHl = chosen?.id === wild?.id
          ? "🎲 Wild Card spotted — unexpected reward inside"
          : "Something is happening near you right now";

        return (
          <div className="ff-choice-panel">
            <div className={`ff-tension${chosen?.id === wild?.id ? " urgent" : ""}`} onClick={() => chosen && setChosenBiz(chosen)}>
              <div className="ff-t-ic">{chosen?.icon ?? "📍"}</div>
              <div className="ff-t-bd">
                <div className="ff-t-hl">{tensionHl}</div>
                <div className="ff-t-sb">{chosen?.name} · {fmtD(chosen?.distanceM)}</div>
              </div>
              <div className="ff-t-ch">›</div>
            </div>

            <div className="ff-choice-row">
              {slots.map(sl => sl.biz && (
                <div
                  key={sl.role}
                  className={`ff-cc ${sl.role}${chosen?.id === sl.biz.id ? " selected" : ""}`}
                  onClick={() => setChosenBiz(sl.biz!)}
                  data-testid={`card-choice-${sl.role}`}
                >
                  {sl.rec && <div className="ff-cc-rec">REC</div>}
                  <div className="ff-cc-label">{sl.label}</div>
                  <div className="ff-cc-icon">{sl.biz.icon}</div>
                  <div className="ff-cc-name">{sl.biz.name}</div>
                  <div className="ff-cc-dist">{fmtD(sl.biz.distanceM)}</div>
                  <div className="ff-cc-why">{sl.why}</div>
                </div>
              ))}
            </div>

            {isDemo ? (
              <button
                className="ff-main-scan-btn demo"
                onClick={() => chosen && simulateScan(chosen)}
                disabled={simulating || !chosen}
                data-testid="button-simulate-scan"
              >
                <span>{simulating ? "⏳" : "⚡"}</span>
                <span>{simulating ? "Scanning..." : "Simulate Scan (Demo)"}</span>
              </button>
            ) : (
              <button
                className="ff-main-scan-btn"
                onClick={startScanner}
                disabled={!chosen}
                data-testid="button-scan-flyer"
              >
                <span>📷</span>
                <span>Scan Nearby Flyer</span>
              </button>
            )}
          </div>
        );
      })()}

      {businesses.length === 0 && !loading && (
        <div className="ff-choice-panel">
          <div style={{ textAlign: "center", padding: "18px 0 6px", color: "rgba(255,255,255,0.4)", fontSize: 13 }}>
            No stops near you yet.{" "}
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
            <button className="ff-scan-cancel" onClick={stopScanner}>Cancel</button>
          </div>
        </div>
      )}

      {scanResult && (
        <div className="ff-result-overlay">
          <div className={`ff-result-card${!scanResult.success ? " ff-error-card" : ""}`} style={{ border: scanResult.success ? "1px solid rgba(16,185,129,0.3)" : "1px solid rgba(244,63,94,0.3)" }}>
            <div className="ff-result-emoji">
              {scanResult.success ? "🎉" : scanResult.reason === "daily_limit" ? "⏳" : scanResult.reason === "proximity" ? "📍" : "❌"}
            </div>
            <div className="ff-result-title" style={{ color: scanResult.success ? "#10b981" : "#f43f5e" }}>
              {scanResult.success ? "Reward Unlocked!" : "Not Validated"}
            </div>
            <div className="ff-result-sub">
              {scanResult.success
                ? `You're at ${scanResult.business?.name || chosenBiz?.name}`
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

            <button className="ff-result-ok" onClick={() => { setScanResult(null); setSelectedBiz(null); }}>
              {scanResult.success ? "Awesome!" : "Got it"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
