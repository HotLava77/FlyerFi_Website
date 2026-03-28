import { useEffect, useRef, useState, useCallback } from "react";

declare global {
  interface Window { Cesium: any; }
}

interface Business {
  id: string; name: string; icon: string; lat: number; lng: number;
  coins: number; category: string; address: string; rewardText?: string;
}

type Status = "loading-lib" | "loading-map" | "ready" | "no-key" | "error";

const CESIUM_VERSION = "1.118";
const CESIUM_BASE = `https://cesium.com/downloads/cesiumjs/releases/${CESIUM_VERSION}/Build/Cesium`;

/* ── Cesium widget CSS overrides to match FlyerFi dark theme ── */
const CESIUM_OVERRIDES = `
  .cesium-widget-credits, .cesium-credit-logoContainer,
  .cesium-credit-textContainer { display:none!important }
  .cesium-widget canvas { outline:none }
  .cesium-viewer { background:#07080e!important }
`;

function markerCanvas(biz: Business, selected: boolean): string {
  const W = 130, H = 72;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d")!;

  const accent = selected ? "#f59e0b" : "#3b82f6";
  const textCol = selected ? "#fbbf24" : "#93c5fd";

  /* card body */
  ctx.fillStyle = selected ? "rgba(30,20,4,0.92)" : "rgba(7,10,24,0.88)";
  ctx.beginPath();
  (ctx as any).roundRect?.(0, 0, W, H - 12, 11) ?? ctx.rect(0, 0, W, H - 12);
  ctx.fill();

  /* border glow */
  ctx.strokeStyle = accent;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.shadowColor = accent;
  ctx.shadowBlur = selected ? 14 : 6;
  ctx.beginPath();
  (ctx as any).roundRect?.(1, 1, W - 2, H - 13, 10) ?? ctx.rect(1, 1, W - 2, H - 13);
  ctx.stroke();
  ctx.shadowBlur = 0;

  /* icon */
  ctx.font = "17px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(biz.icon || "📍", 10, 26);

  /* name */
  ctx.fillStyle = "#fff";
  ctx.font = `${selected ? "bold" : "600"} 11px Inter,sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText(biz.name.slice(0, 15), 36, 23);

  /* coins */
  ctx.fillStyle = textCol;
  ctx.font = "bold 10px Inter,sans-serif";
  ctx.fillText(`${biz.coins}🪙  earn`, 36, 39);

  /* separator line */
  ctx.strokeStyle = `${accent}33`;
  ctx.lineWidth = 1;
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(10, 48); ctx.lineTo(W - 10, 48);
  ctx.stroke();

  /* address small */
  ctx.fillStyle = "rgba(255,255,255,0.38)";
  ctx.font = "9px Inter,sans-serif";
  ctx.fillText((biz.address || "").slice(0, 22), 10, 57);

  /* pointer tail */
  ctx.fillStyle = selected ? "rgba(30,20,4,0.92)" : "rgba(7,10,24,0.88)";
  ctx.strokeStyle = accent;
  ctx.lineWidth = selected ? 2.5 : 1.5;
  ctx.shadowColor = accent;
  ctx.shadowBlur = selected ? 10 : 4;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 9, H - 12);
  ctx.lineTo(W / 2, H);
  ctx.lineTo(W / 2 + 9, H - 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  return c.toDataURL();
}

export default function ResidentMap3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const entityMapRef = useRef<Map<string, any>>(new Map());
  const [status, setStatus] = useState<Status>("loading-lib");
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selected, setSelected] = useState<Business | null>(null);
  const [coins] = useState(() => parseInt(localStorage.getItem("ff_coins") || "0"));
  const [loadMsg, setLoadMsg] = useState("Loading 3D engine...");
  const [loadPct, setLoadPct] = useState(10);

  useEffect(() => {
    const styleEl = document.createElement("style");
    styleEl.textContent = CESIUM_OVERRIDES;
    document.head.appendChild(styleEl);

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `${CESIUM_BASE}/Widgets/widgets.css`;
    document.head.appendChild(link);

    const script = document.createElement("script");
    script.src = `${CESIUM_BASE}/Cesium.js`;
    script.onload = () => initMap();
    script.onerror = () => { setStatus("error"); setLoadMsg("Failed to load 3D engine"); };
    document.head.appendChild(script);

    return () => {
      try { document.head.removeChild(styleEl); document.head.removeChild(link); document.head.removeChild(script); } catch {}
      viewerRef.current?.destroy?.();
      viewerRef.current = null;
    };
  }, []);

  async function initMap() {
    setLoadPct(30);
    const env = new URLSearchParams(window.location.search).get("env") || "prod";
    setLoadMsg("Finding participating merchants...");
    let bizData: Business[] = [];
    try {
      const r = await fetch(`/api/businesses?env=${env}`);
      if (r.ok) bizData = await r.json();
      setBusinesses(bizData);
    } catch { /* continue */ }
    setLoadPct(50);

    const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) { setStatus("no-key"); return; }

    setStatus("loading-map");
    setLoadMsg("Building photorealistic scene...");
    setLoadPct(65);

    try {
      const Cesium = window.Cesium;
      Cesium.GoogleMaps.defaultApiKey = apiKey;

      const viewer = new Cesium.Viewer(containerRef.current, {
        timeline: false, animation: false, baseLayerPicker: false,
        geocoder: false, homeButton: false, sceneModePicker: false,
        navigationHelpButton: false, fullscreenButton: false,
        infoBox: false, selectionIndicator: false,
        requestRenderMode: false,
        creditContainer: document.createElement("div"), /* hide credits div */
      });

      /* Remove all default imagery */
      viewer.scene.globe.show = false;
      viewer.scene.skyAtmosphere.show = false;
      viewer.scene.skyBox.show = false;
      viewer.scene.backgroundColor = new Cesium.Color(0.027, 0.039, 0.078, 1);

      /* Lock camera — this is a discovery effect, not a globe explorer */
      const ctrl = viewer.scene.screenSpaceCameraController;
      ctrl.enableRotate = false;
      ctrl.enableTranslate = false;
      ctrl.enableZoom = false;
      ctrl.enableTilt = false;
      ctrl.enableLook = false;
      ctrl.enableInputs = false;

      setLoadMsg("Loading Google Photorealistic 3D Tiles...");
      setLoadPct(78);
      const tileset = await Cesium.createGooglePhotorealistic3DTileset();
      viewer.scene.primitives.add(tileset);

      /* Center: average of business locations, fallback to downtown Tampa */
      const center = bizData.length > 0
        ? {
            lat: bizData.reduce((s, b) => s + b.lat, 0) / bizData.length,
            lng: bizData.reduce((s, b) => s + b.lng, 0) / bizData.length,
          }
        : { lat: 27.9472, lng: -82.4586 };

      setLoadMsg("Flying in...");
      setLoadPct(90);

      /* Cinematic intro fly-in: start high, settle at street-level discovery altitude */
      await viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(center.lng, center.lat, 220),
        orientation: {
          heading: Cesium.Math.toRadians(15),
          pitch: Cesium.Math.toRadians(-48),
          roll: 0,
        },
        duration: 3.0,
        easingFunction: Cesium.EasingFunction.CUBIC_OUT,
      });

      /* Place business markers */
      bizData.forEach(biz => {
        const entity = viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(biz.lng, biz.lat, 8),
          billboard: {
            image: markerCanvas(biz, false),
            width: 130, height: 72,
            verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
            heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
            scaleByDistance: new Cesium.NearFarScalar(80, 1.0, 600, 0.55),
          },
        });
        entityMapRef.current.set(biz.id, entity);
      });

      viewerRef.current = viewer;
      setLoadPct(100);
      setStatus("ready");
    } catch (e: any) {
      console.error("3D map error:", e);
      setStatus("error");
      setLoadMsg(e?.message ?? "Failed to initialise 3D city");
    }
  }

  const selectBusiness = useCallback((biz: Business) => {
    setSelected(biz);
    const Cesium = window.Cesium;
    const viewer = viewerRef.current;
    if (!viewer || !Cesium) return;

    /* Refresh all marker images: selected vs unselected */
    entityMapRef.current.forEach((entity, id) => {
      const b = businesses.find(x => x.id === id);
      if (b) entity.billboard.image = markerCanvas(b, id === biz.id);
    });

    /* Smooth camera move to selected business */
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(biz.lng, biz.lat, 180),
      orientation: {
        heading: Cesium.Math.toRadians(20),
        pitch: Cesium.Math.toRadians(-52),
        roll: 0,
      },
      duration: 1.8,
      easingFunction: Cesium.EasingFunction.SINUSOIDAL_IN_OUT,
    });
  }, [businesses]);

  const googleMapsUrl = selected
    ? `https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`
    : null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "#07080e", fontFamily: "Inter,system-ui,sans-serif", color: "#fff", overflow: "hidden" }}>

      {/* ── Cesium 3D canvas (background layer) ── */}
      <div ref={containerRef} style={{
        position: "absolute", inset: 0,
        opacity: status === "ready" ? 1 : 0,
        transition: "opacity 1.2s",
        pointerEvents: status === "ready" ? "none" : "none", /* camera is locked — all events to overlay */
      }} />

      {/* ── Atmosphere / vignette layers (same as 2D map) ── */}
      {status === "ready" && <>
        <div style={{ position: "absolute", inset: 0, zIndex: 2, pointerEvents: "none",
          background: "linear-gradient(180deg,rgba(3,6,18,0.38) 0%,rgba(3,6,18,0.00) 35%,rgba(3,6,18,0.00) 60%,rgba(3,6,18,0.55) 100%)" }} />
        <div style={{ position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none",
          boxShadow: "inset 0 0 160px rgba(3,6,14,0.65), inset 0 0 60px rgba(3,6,14,0.35)" }} />
      </>}

      {/* ── TOP HUD ── */}
      {status === "ready" && (
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, zIndex: 90,
          background: "rgba(7,10,20,0.78)", backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          padding: "11px 16px", display: "flex", alignItems: "center", justifyContent: "space-between",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontWeight: 900, fontSize: 20, letterSpacing: 1 }}>
              FLYER<span style={{ color: "#3b82f6" }}>FI</span>
            </span>
            <span style={{
              background: "rgba(59,130,246,0.14)", color: "#60a5fa",
              fontSize: 9, fontWeight: 800, padding: "3px 9px", borderRadius: 4,
              letterSpacing: 2, border: "1px solid rgba(59,130,246,0.28)",
            }}>3D HUNT</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6,
            background: "rgba(245,158,11,0.12)", border: "1px solid rgba(245,158,11,0.25)",
            borderRadius: 8, padding: "4px 10px" }}>
            <span style={{ fontSize: 13 }}>🪙</span>
            <span style={{ fontWeight: 900, fontSize: 15, color: "#ffd166" }}>{coins}</span>
            <span style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>bal</span>
          </div>

          <a href="/resident" style={{
            fontSize: 12, color: "rgba(255,255,255,0.5)", textDecoration: "none",
            display: "flex", alignItems: "center", gap: 4,
            background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
            padding: "5px 12px", borderRadius: 8,
          }}>← 2D Map</a>
        </div>
      )}

      {/* ── SELECTED BUSINESS DETAIL CARD ── */}
      {status === "ready" && selected && (
        <div style={{
          position: "absolute", top: 72, left: "50%", transform: "translateX(-50%)",
          zIndex: 90, width: "min(360px, calc(100vw - 32px))",
          background: "rgba(7,10,24,0.88)", backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          border: "1px solid rgba(245,158,11,0.35)",
          borderRadius: 16, padding: "14px 16px",
          boxShadow: "0 0 40px rgba(245,158,11,0.15), 0 8px 32px rgba(0,0,0,0.5)",
          animation: "ff3dSlideIn 0.25s ease-out",
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <div style={{ fontSize: 28, lineHeight: 1 }}>{selected.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 900, fontSize: 16, color: "#fff" }}>{selected.name}</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.45)", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selected.address}</div>
              <div style={{ marginTop: 6, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ background: "rgba(245,158,11,0.18)", color: "#fbbf24", fontSize: 11, fontWeight: 800, padding: "2px 9px", borderRadius: 20, border: "1px solid rgba(245,158,11,0.3)" }}>
                  {selected.coins}🪙 reward
                </span>
                <span style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{selected.category}</span>
              </div>
              {selected.rewardText && (
                <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 6, fontStyle: "italic" }}>"{selected.rewardText}"</div>
              )}
            </div>
            <button onClick={() => {
              setSelected(null);
              /* reset all markers to unselected */
              entityMapRef.current.forEach((entity, id) => {
                const b = businesses.find(x => x.id === id);
                if (b) entity.billboard.image = markerCanvas(b, false);
              });
            }} style={{
              background: "rgba(255,255,255,0.08)", border: "none", color: "rgba(255,255,255,0.5)",
              borderRadius: 6, width: 28, height: 28, cursor: "pointer", fontSize: 14,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>✕</button>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <a href={googleMapsUrl!} target="_blank" rel="noreferrer" style={{
              flex: 1, textAlign: "center", background: "#22c55e", color: "#fff",
              fontWeight: 800, fontSize: 13, padding: "10px 0", borderRadius: 10,
              textDecoration: "none", letterSpacing: 0.3,
            }}>🧭 Go There</a>
            <div style={{
              flex: 1, textAlign: "center", background: "rgba(59,130,246,0.15)",
              color: "#60a5fa", fontWeight: 800, fontSize: 13, padding: "10px 0",
              borderRadius: 10, border: "1px solid rgba(59,130,246,0.3)",
              cursor: "default",
            }}>📱 Scan on Arrival</div>
          </div>
        </div>
      )}

      {/* ── BOTTOM BUSINESS CARDS STRIP ── */}
      {status === "ready" && businesses.length > 0 && (
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, zIndex: 90,
          background: "linear-gradient(to top, rgba(7,10,20,0.92) 0%, rgba(7,10,20,0.70) 80%, transparent 100%)",
          paddingBottom: 16, paddingTop: 32,
        }}>
          <div style={{
            display: "flex", gap: 10, overflowX: "auto", padding: "0 14px",
            scrollbarWidth: "none",
          }}>
            {businesses.map(biz => {
              const isSel = selected?.id === biz.id;
              return (
                <button key={biz.id} onClick={() => selectBusiness(biz)} style={{
                  flexShrink: 0, width: 155,
                  background: isSel ? "rgba(30,20,4,0.92)" : "rgba(14,18,38,0.85)",
                  border: `1.5px solid ${isSel ? "rgba(245,158,11,0.6)" : "rgba(59,130,246,0.25)"}`,
                  borderRadius: 14, padding: "10px 12px",
                  cursor: "pointer", textAlign: "left", color: "#fff",
                  backdropFilter: "blur(12px)",
                  boxShadow: isSel ? "0 0 24px rgba(245,158,11,0.25)" : "none",
                  transition: "all 0.2s",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                    <span style={{ fontSize: 18 }}>{biz.icon}</span>
                    <span style={{ fontWeight: 800, fontSize: 12, color: isSel ? "#fbbf24" : "#fff", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{biz.name}</span>
                  </div>
                  <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", marginBottom: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{biz.address}</div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ background: isSel ? "rgba(245,158,11,0.2)" : "rgba(59,130,246,0.15)", color: isSel ? "#fbbf24" : "#60a5fa", fontSize: 10, fontWeight: 800, padding: "2px 7px", borderRadius: 20 }}>
                      {biz.coins}🪙
                    </span>
                    <span style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{biz.category?.slice(0, 8)}</span>
                  </div>
                </button>
              );
            })}
          </div>
          <div style={{ textAlign: "center", marginTop: 8, fontSize: 10, color: "rgba(255,255,255,0.2)", letterSpacing: 1, textTransform: "uppercase" }}>
            {businesses.length} participating merchant{businesses.length !== 1 ? "s" : ""} nearby · tap to explore
          </div>
        </div>
      )}

      {/* ── ATTRIBUTION (required by Google) ── */}
      {status === "ready" && (
        <div style={{
          position: "absolute", bottom: businesses.length > 0 ? 140 : 12, right: 12, zIndex: 91,
          background: "rgba(7,10,20,0.7)", backdropFilter: "blur(6px)",
          borderRadius: 8, padding: "5px 10px",
          fontSize: 10, color: "rgba(255,255,255,0.35)", lineHeight: 1.5,
        }}>
          Powered by Google Photorealistic 3D Tiles · © Google · © Cesium
        </div>
      )}

      {/* ── LOADING STATE ── */}
      {(status === "loading-lib" || status === "loading-map") && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 22, zIndex: 200 }}>
          <div style={{ position: "relative" }}>
            <div style={{ fontSize: 56, filter: "drop-shadow(0 0 24px #3b82f6)" }}>🌆</div>
          </div>
          <div style={{ fontWeight: 900, fontSize: 26, letterSpacing: 1.5 }}>
            FLYER<span style={{ color: "#3b82f6" }}>FI</span>
            <span style={{ fontSize: 12, letterSpacing: 2, color: "rgba(255,255,255,0.4)", fontWeight: 700, marginLeft: 10 }}>3D HUNT</span>
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>{loadMsg}</div>
          <div style={{ width: 240, height: 3, background: "rgba(255,255,255,0.07)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{
              height: "100%", background: "linear-gradient(90deg,#3b82f6,#8b5cf6)",
              borderRadius: 2, width: `${loadPct}%`, transition: "width 0.6s ease",
            }} />
          </div>
          <a href="/resident" style={{ marginTop: 4, fontSize: 12, color: "rgba(255,255,255,0.28)", textDecoration: "none" }}>← Back to 2D Map</a>
        </div>
      )}

      {/* ── NO KEY STATE ── */}
      {status === "no-key" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20, padding: 32, textAlign: "center", zIndex: 200 }}>
          <div style={{ fontSize: 52 }}>🗺️</div>
          <div style={{ fontWeight: 900, fontSize: 26, color: "#f59e0b" }}>API Key Required</div>
          <div style={{ color: "rgba(255,255,255,0.6)", maxWidth: 420, lineHeight: 1.7, fontSize: 14 }}>
            Set <code style={{ background: "rgba(59,130,246,0.15)", color: "#60a5fa", padding: "2px 6px", borderRadius: 4 }}>VITE_GOOGLE_MAPS_API_KEY</code> in your environment variables
            with the <strong>Map Tiles API</strong> enabled in Google Cloud Console.
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <a href="https://console.cloud.google.com/google/maps-apis/api-list" target="_blank" rel="noreferrer"
              style={{ background: "#3b82f6", color: "#fff", padding: "12px 22px", borderRadius: 12, fontWeight: 700, textDecoration: "none", fontSize: 14 }}>
              Open Google Cloud ↗
            </a>
            <a href="/resident" style={{ background: "rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.7)", padding: "12px 22px", borderRadius: 12, fontWeight: 700, textDecoration: "none", fontSize: 14 }}>
              ← 2D Map
            </a>
          </div>
        </div>
      )}

      {/* ── ERROR STATE ── */}
      {status === "error" && (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, zIndex: 200 }}>
          <div style={{ fontSize: 40 }}>⚠️</div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>3D scene failed to load</div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 13, maxWidth: 340, textAlign: "center" }}>{loadMsg}</div>
          <a href="/resident" style={{ background: "#3b82f6", color: "#fff", padding: "10px 24px", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>← Back to 2D Map</a>
        </div>
      )}

      <style>{`
        @keyframes ff3dSlideIn { from { opacity:0; transform:translateX(-50%) translateY(-10px) } to { opacity:1; transform:translateX(-50%) translateY(0) } }
        div[style*="overflowX: auto"]::-webkit-scrollbar { display:none }
      `}</style>
    </div>
  );
}
