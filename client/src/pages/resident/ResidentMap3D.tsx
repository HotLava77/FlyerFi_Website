import { useEffect, useRef, useState } from "react";

declare global {
  interface Window { Cesium: any; }
}

interface Business {
  id: string; name: string; icon: string; lat: number; lng: number;
  coins: number; category: string; address: string;
}

type Status = "loading-lib" | "loading-map" | "ready" | "no-key" | "error";

const CESIUM_VERSION = "1.118";
const CESIUM_BASE = `https://cesium.com/downloads/cesiumjs/releases/${CESIUM_VERSION}/Build/Cesium`;

function makeMarkerImage(biz: Business): string {
  const canvas = document.createElement("canvas");
  canvas.width = 110; canvas.height = 62;
  const ctx = canvas.getContext("2d")!;
  const bg = biz.category?.toLowerCase().includes("food") ? "#f59e0b"
    : biz.category?.toLowerCase().includes("fit") ? "#8b5cf6"
    : biz.category?.toLowerCase().includes("entertain") ? "#3b82f6"
    : "#f59e0b";
  ctx.fillStyle = bg;
  ctx.beginPath();
  (ctx as any).roundRect?.(2, 2, 106, 46, 9) ?? ctx.rect(2, 2, 106, 46);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.font = "bold 12px Inter,sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`${biz.coins}🪙`, 55, 20);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 11px Inter,sans-serif";
  ctx.fillText(biz.name.slice(0, 14), 55, 38);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(48, 48); ctx.lineTo(62, 48); ctx.lineTo(55, 60);
  ctx.fill();
  return canvas.toDataURL();
}

export default function ResidentMap3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const [status, setStatus] = useState<Status>("loading-lib");
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loadMsg, setLoadMsg] = useState("Loading CesiumJS...");

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${CESIUM_BASE}/Widgets/widgets.css`;
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = `${CESIUM_BASE}/Cesium.js`;
    script.onload = () => initMap();
    script.onerror = () => { setStatus("error"); setLoadMsg("Failed to load CesiumJS"); };
    document.head.appendChild(script);

    return () => {
      try { document.head.removeChild(link); document.head.removeChild(script); } catch {}
      viewerRef.current?.destroy?.();
      viewerRef.current = null;
    };
  }, []);

  async function initMap() {
    const env = new URLSearchParams(window.location.search).get("env") || "prod";
    setLoadMsg("Fetching businesses...");
    let bizData: Business[] = [];
    try {
      const r = await fetch(`/api/businesses?env=${env}`);
      bizData = await r.json();
      setBusinesses(bizData);
    } catch { /* no businesses - continue anyway */ }

    const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) { setStatus("no-key"); return; }

    setStatus("loading-map");
    setLoadMsg("Initialising 3D city...");

    try {
      const Cesium = window.Cesium;
      Cesium.GoogleMaps.defaultApiKey = apiKey;

      const viewer = new Cesium.Viewer(containerRef.current, {
        timeline: false, animation: false, baseLayerPicker: false,
        geocoder: false, homeButton: false, sceneModePicker: false,
        navigationHelpButton: false, fullscreenButton: false,
        infoBox: false, selectionIndicator: false,
        requestRenderMode: false,
      });

      viewer.scene.globe.show = false;
      viewer.scene.skyAtmosphere.show = false;

      setLoadMsg("Adding Google photorealistic tiles...");
      const tileset = await Cesium.createGooglePhotorealistic3DTileset();
      viewer.scene.primitives.add(tileset);

      const center = bizData.length > 0
        ? {
            lat: bizData.reduce((s, b) => s + b.lat, 0) / bizData.length,
            lng: bizData.reduce((s, b) => s + b.lng, 0) / bizData.length,
          }
        : { lng: -82.4572, lat: 27.9506 };

      setLoadMsg("Flying to the city...");
      await viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(center.lng, center.lat, 450),
        orientation: {
          heading: Cesium.Math.toRadians(10),
          pitch: Cesium.Math.toRadians(-38),
          roll: 0,
        },
        duration: 2.5,
      });

      bizData.forEach(biz => {
        viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(biz.lng, biz.lat, 30),
          billboard: {
            image: makeMarkerImage(biz),
            width: 110, height: 62,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        });
      });

      viewerRef.current = viewer;
      setStatus("ready");
    } catch (e: any) {
      console.error("3D map error:", e);
      setStatus("error");
      setLoadMsg(e?.message ?? "Failed to initialise 3D city");
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#07080e", fontFamily: "Inter,sans-serif", color: "#fff" }}>
      <div ref={containerRef} style={{ position: "absolute", inset: 0, opacity: status === "ready" ? 1 : 0, transition: "opacity 0.8s" }} />

      {status === "ready" && (
        <>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, zIndex: 100, background: "rgba(7,10,20,0.78)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontWeight: 900, fontSize: 18, letterSpacing: 1 }}>FLYER<span style={{ color: "#3b82f6" }}>FI</span></span>
              <span style={{ background: "rgba(59,130,246,0.15)", color: "#60a5fa", fontSize: 10, fontWeight: 800, padding: "2px 8px", borderRadius: 4, letterSpacing: 2, border: "1px solid rgba(59,130,246,0.25)" }}>3D HUNT</span>
            </div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.5)" }}>
              {businesses.length} location{businesses.length !== 1 ? "s" : ""} on map
            </div>
            <a href="/resident" style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", textDecoration: "none", display: "flex", alignItems: "center", gap: 4 }}>
              ← 2D Mode
            </a>
          </div>
          <div style={{ position: "absolute", bottom: 24, right: 16, zIndex: 100, background: "rgba(7,10,20,0.72)", backdropFilter: "blur(8px)", borderRadius: 12, padding: "8px 14px", border: "1px solid rgba(255,255,255,0.08)", fontSize: 11, color: "rgba(255,255,255,0.45)", lineHeight: 1.6 }}>
            Powered by Google Photorealistic 3D Tiles<br />
            <span style={{ color: "rgba(255,255,255,0.25)" }}>© Google · © Cesium</span>
          </div>
        </>
      )}

      {(status === "loading-lib" || status === "loading-map") && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 }}>
          <div style={{ fontSize: 48 }}>🌍</div>
          <div style={{ fontWeight: 900, fontSize: 22, letterSpacing: 1 }}>
            FLYER<span style={{ color: "#3b82f6" }}>FI</span> 3D
          </div>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14 }}>{loadMsg}</div>
          <div style={{ width: 200, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{ height: "100%", background: "#3b82f6", borderRadius: 2, animation: "ff3dPulse 1.4s ease-in-out infinite" }} />
          </div>
          <a href="/resident" style={{ marginTop: 8, fontSize: 12, color: "rgba(255,255,255,0.35)", textDecoration: "none" }}>← Back to 2D Map</a>
          <style>{`@keyframes ff3dPulse { 0%{width:0%} 50%{width:100%} 100%{width:0%;margin-left:100%} }`}</style>
        </div>
      )}

      {status === "no-key" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 32, textAlign: "center" }}>
          <div style={{ fontSize: 52 }}>🗺️</div>
          <div style={{ fontWeight: 900, fontSize: 26, color: "#f59e0b" }}>API Key Required</div>
          <div style={{ color: "rgba(255,255,255,0.6)", maxWidth: 440, lineHeight: 1.7, fontSize: 14 }}>
            Add a <strong>Google Maps Platform</strong> API key to unlock photorealistic 3D city mode.<br /><br />
            In your environment variables, set:
          </div>
          <div style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "12px 20px", fontFamily: "monospace", fontSize: 13, color: "#60a5fa" }}>
            VITE_GOOGLE_MAPS_API_KEY=your_key_here
          </div>
          <div style={{ color: "rgba(255,255,255,0.4)", maxWidth: 380, fontSize: 12, lineHeight: 1.6 }}>
            Enable the <strong style={{ color: "rgba(255,255,255,0.6)" }}>Map Tiles API</strong> in Google Cloud Console. Photorealistic 3D Tiles are available on the free tier with $200 monthly credit.
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <a href="https://console.cloud.google.com/google/maps-apis/api-list" target="_blank" rel="noreferrer"
              style={{ background: "#3b82f6", color: "#fff", padding: "12px 24px", borderRadius: 12, fontWeight: 700, textDecoration: "none", fontSize: 14 }}>
              Open Google Cloud Console ↗
            </a>
            <a href="/resident" style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", padding: "12px 24px", borderRadius: 12, fontWeight: 700, textDecoration: "none", fontSize: 14 }}>
              ← 2D Map
            </a>
          </div>
        </div>
      )}

      {status === "error" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <div style={{ fontSize: 40 }}>⚠️</div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>3D map failed to load</div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>{loadMsg}</div>
          <a href="/resident" style={{ background: "#3b82f6", color: "#fff", padding: "10px 22px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>← Back to 2D Map</a>
        </div>
      )}
    </div>
  );
}
