import { useEffect, useMemo, useRef, useState } from "react";

declare global {
  interface Window {
    google: any;
  }

  namespace JSX {
    interface IntrinsicElements {
      "gmp-map-3d": any;
    }
  }
}

interface Merchant {
  id: string;
  name: string;
  lat: number;
  lng: number;
  coins: number;
  category: string;
}

interface MapCameraState {
  center: { lat: number; lng: number };
  range: number;
  tilt: number;
  heading: number;
  screenWidth: number;
  screenHeight: number;
}

const MAPS_API_URL = (key: string) =>
  `https://maps.googleapis.com/maps/api/js?key=${key}&v=beta&loading=async&libraries=maps3d,marker`;

const css = `
:root {
  --ff-bg: rgba(10, 14, 26, 0.94);
  --ff-card: rgba(7, 10, 20, 0.92);
  --ff-text: #ffffff;
  --ff-sub: rgba(255,255,255,0.78);
  --ff-gold: #f59e0b;
  --ff-green: #22c55e;
  --ff-blue: #708bfc;
  --ff-purple: #eeabf9;
  --ff-danger: #f43f5e;
}

.ff3d-root {
  position: fixed;
  inset: 0;
  background: #07080e;
  color: var(--ff-text);
  overflow: hidden;
  font-family: Inter, system-ui, sans-serif;
}

.ff3d-map {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.ff3d-map gmp-map-3d,
.ff3d-map gmp-map-3d * {
  width: 100%;
  height: 100%;
  display: block;
}

.ff3d-overlay {
  position: absolute;
  inset: 0;
  z-index: 10;
  pointer-events: none;
  overflow: hidden;
}

.ff3d-marker {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -100%);
  transform-origin: bottom center;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  pointer-events: auto;
  cursor: pointer;
  will-change: left, top, transform, opacity;
  filter: drop-shadow(0 12px 24px rgba(0, 0, 0, 0.45));
  user-select: none;
}

.ff3d-marker[hidden] {
  display: none !important;
}

.ff3d-marker-card {
  min-width: 92px;
  max-width: 128px;
  border-radius: 12px 12px 10px 10px;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,0.14);
  background: linear-gradient(180deg, rgba(16,20,35,0.98), rgba(7,10,20,0.96));
  backdrop-filter: blur(8px);
  box-shadow: 0 0 0 1px rgba(255,255,255,0.04), 0 10px 28px rgba(0,0,0,0.4);
}

.ff3d-marker-top {
  padding: 7px 10px 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  font-weight: 900;
  font-size: 18px;
  line-height: 1;
  color: #fff;
}

.ff3d-marker-coin {
  width: 16px;
  height: 16px;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  background: rgba(245,158,11,0.18);
  border: 1px solid rgba(245,158,11,0.45);
}

.ff3d-marker-name {
  padding: 0 10px 8px;
  text-align: center;
  font-size: 10px;
  line-height: 1.15;
  font-weight: 700;
  color: var(--ff-sub);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ff3d-marker-pointer {
  width: 0;
  height: 0;
  border-left: 10px solid transparent;
  border-right: 10px solid transparent;
  border-top: 12px solid var(--marker-accent, var(--ff-blue));
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.35));
}

.ff3d-status {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 20;
  display: inline-flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(7, 10, 20, 0.74);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255,255,255,0.1);
}

.ff3d-status-title {
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255,255,255,0.62);
}

.ff3d-status-sub {
  font-size: 13px;
  font-weight: 700;
  color: rgba(255,255,255,0.85);
}

.ff3d-error {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(7, 10, 20, 0.94);
}

.ff3d-error-card {
  max-width: 460px;
  border-radius: 18px;
  padding: 20px;
  background: rgba(15, 18, 31, 0.98);
  border: 1px solid rgba(255,255,255,0.12);
}
`;

function parseCenter(centerAttr: string | null): { lat: number; lng: number } {
  const [latStr = "0", lngStr = "0"] = (centerAttr || "").split(",");
  return {
    lat: Number(latStr) || 0,
    lng: Number(lngStr) || 0,
  };
}

function degToRad(value: number): number {
  return (value * Math.PI) / 180;
}

function normalize(v: { x: number; y: number; z: number }) {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function getCategoryAccent(category: string): string {
  const c = category.toLowerCase();
  if (c.includes("food") || c.includes("restaurant") || c.includes("cafe")) {
    return "#f59e0b";
  }
  if (c.includes("auto") || c.includes("car") || c.includes("vehicle")) {
    return "#3b82f6";
  }
  if (c.includes("grocery") || c.includes("market") || c.includes("store")) {
    return "#10b981";
  }
  if (
    c.includes("service") ||
    c.includes("salon") ||
    c.includes("barber") ||
    c.includes("repair")
  ) {
    return "#8b5cf6";
  }
  if (c.includes("style") || c.includes("fashion") || c.includes("retail")) {
    return "#ec4899";
  }
  if (c.includes("social") || c.includes("bar") || c.includes("event")) {
    return "#f43f5e";
  }
  return "#708bfc";
}

export function latLngToScreen(
  merchantLat: number,
  merchantLng: number,
  mapCenter: { lat: number; lng: number },
  range: number,
  tilt: number,
  heading: number,
  screenWidth: number,
  screenHeight: number,
): { x: number; y: number; visible: boolean; depth: number } {
  const tiltRad = degToRad(tilt);
  const headingRad = degToRad(heading);

  const metersPerLng = 111320 * Math.cos(degToRad(mapCenter.lat));
  const metersPerLat = 110540;

  const east = (merchantLng - mapCenter.lng) * metersPerLng;
  const north = (merchantLat - mapCenter.lat) * metersPerLat;
  const up = 0;

  const camera = {
    x: -range * Math.sin(tiltRad) * Math.sin(headingRad),
    y: -range * Math.sin(tiltRad) * Math.cos(headingRad),
    z: range * Math.cos(tiltRad),
  };

  const forward = normalize({ x: -camera.x, y: -camera.y, z: -camera.z });
  const worldUp = { x: 0, y: 0, z: 1 };
  const right = normalize(cross(forward, worldUp));
  const cameraUp = normalize(cross(right, forward));

  const pointFromCamera = {
    x: east - camera.x,
    y: north - camera.y,
    z: up - camera.z,
  };

  const depth = dot(pointFromCamera, forward);
  if (depth <= 0.0001) {
    return { x: -99999, y: -99999, visible: false, depth };
  }

  // Approximation for beta 3D element. Works well enough for an HTML overlay.
  const verticalFovDeg = 45;
  const verticalFovFactor = Math.tan(degToRad(verticalFovDeg) / 2);
  const aspect = screenWidth / Math.max(screenHeight, 1);

  const projectedRight = dot(pointFromCamera, right);
  const projectedUp = dot(pointFromCamera, cameraUp);

  const ndcX = (projectedRight / depth) / (verticalFovFactor * aspect);
  const ndcY = (projectedUp / depth) / verticalFovFactor;

  const x = (ndcX + 1) * 0.5 * screenWidth;
  const y = (1 - ndcY) * 0.5 * screenHeight;

  const visible =
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= -120 &&
    x <= screenWidth + 120 &&
    y >= -120 &&
    y <= screenHeight + 120;

  return { x, y, visible, depth };
}

function createMerchantMarker(merchant: Merchant): HTMLDivElement {
  const accent = getCategoryAccent(merchant.category);
  const marker = document.createElement("div");
  marker.className = "ff3d-marker";
  marker.dataset.id = merchant.id;
  marker.dataset.lat = String(merchant.lat);
  marker.dataset.lng = String(merchant.lng);
  marker.style.setProperty("--marker-accent", accent);

  marker.innerHTML = `
    <div class="ff3d-marker-card" style="border-color:${accent}66; box-shadow:0 0 0 1px ${accent}22, 0 14px 30px rgba(0,0,0,.42);">
      <div class="ff3d-marker-top" style="background:linear-gradient(180deg, ${accent}22, transparent 70%); border-bottom:1px solid ${accent}33;">
        <span>$${merchant.coins}</span>
        <span class="ff3d-marker-coin">🪙</span>
      </div>
      <div class="ff3d-marker-name">${merchant.name}</div>
    </div>
    <div class="ff3d-marker-pointer"></div>
  `;

  return marker;
}

function readCameraState(
  map3d: HTMLElement,
  overlay: HTMLElement,
): MapCameraState {
  return {
    center: parseCenter(map3d.getAttribute("center")),
    range: Number(map3d.getAttribute("range") || 700),
    tilt: Number(map3d.getAttribute("tilt") || 67.5),
    heading: Number(map3d.getAttribute("heading") || 15),
    screenWidth: overlay.clientWidth || window.innerWidth,
    screenHeight: overlay.clientHeight || window.innerHeight,
  };
}

export default function ResidentMap3D() {
  const mapHostRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const map3dRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const markersRef = useRef<Map<string, HTMLDivElement>>(new Map());

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [center, setCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [merchants, setMerchants] = useState<Merchant[]>([]);

  const selectedMerchant = useMemo(
    () => merchants.find((m) => m.id === selectedId) ?? merchants[0] ?? null,
    [merchants, selectedId],
  );

  useEffect(() => {
    const styleTag = document.createElement("style");
    styleTag.textContent = css;
    document.head.appendChild(styleTag);
    return () => {
      styleTag.remove();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadBusinesses(lat?: number, lng?: number) {
      try {
        const url =
          lat != null && lng != null
            ? `/api/businesses?lat=${lat}&lng=${lng}&radius=50000`
            : `/api/businesses`;
        const res = await fetch(url);
        if (!res.ok) {
          throw new Error("Failed to load businesses");
        }
        const data = (await res.json()) as Merchant[];
        if (!cancelled) {
          setMerchants(data || []);
          if (data?.[0]) {
            setSelectedId(data[0].id);
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || "Could not load merchants.");
        }
      }
    }

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        if (cancelled) return;
        const userCenter = { lat: coords.latitude, lng: coords.longitude };
        setCenter(userCenter);
        await loadBusinesses(userCenter.lat, userCenter.lng);
      },
      async () => {
        const fallback = { lat: 27.854, lng: -82.317 };
        if (cancelled) return;
        setCenter(fallback);
        await loadBusinesses(fallback.lat, fallback.lng);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!center || !mapHostRef.current) return;

    const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setError("Missing VITE_GOOGLE_MAPS_API_KEY.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const existing = document.getElementById("ff-map3d-script");
    if (existing) existing.remove();

    const script = document.createElement("script");
    script.id = "ff-map3d-script";
    script.src = MAPS_API_URL(apiKey);
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (cancelled || !mapHostRef.current) return;

      mapHostRef.current.innerHTML = "";
      const map3d = document.createElement("gmp-map-3d") as HTMLElement;
      map3d.setAttribute("center", `${center.lat},${center.lng},0`);
      map3d.setAttribute("range", "700");
      map3d.setAttribute("tilt", "67.5");
      map3d.setAttribute("heading", "15");
      map3d.setAttribute("mode", "HYBRID");
      map3d.style.width = "100%";
      map3d.style.height = "100%";
      map3d.style.display = "block";

      mapHostRef.current.appendChild(map3d);
      map3dRef.current = map3d;
      setLoading(false);
    };

    script.onerror = () => {
      if (!cancelled) {
        setError("Google Maps script failed to load.");
        setLoading(false);
      }
    };

    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [center]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;

    overlay.innerHTML = "";
    markersRef.current.clear();

    for (const merchant of merchants) {
      const marker = createMerchantMarker(merchant);
      marker.addEventListener("click", () => {
        setSelectedId(merchant.id);
        const map3d = map3dRef.current;
        if (map3d) {
          map3d.setAttribute("center", `${merchant.lat},${merchant.lng},0`);
        }
      });
      overlay.appendChild(marker);
      markersRef.current.set(merchant.id, marker);
    }
  }, [merchants]);

  useEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const update = () => {
      const map3d = map3dRef.current;
      const overlay = overlayRef.current;
      if (!map3d || !overlay) {
        rafRef.current = requestAnimationFrame(update);
        return;
      }

      const camera = readCameraState(map3d, overlay);

      for (const merchant of merchants) {
        const marker = markersRef.current.get(merchant.id);
        if (!marker) continue;

        const projected = latLngToScreen(
          merchant.lat,
          merchant.lng,
          camera.center,
          camera.range,
          camera.tilt,
          camera.heading,
          camera.screenWidth,
          camera.screenHeight,
        );

        if (!projected.visible) {
          marker.hidden = true;
          continue;
        }

        marker.hidden = false;
        marker.style.left = `${projected.x}px`;
        marker.style.top = `${projected.y}px`;

        const isSelected = merchant.id === selectedId;
        const scale = isSelected ? 1.16 : 1;
        const opacity = isSelected ? 1 : 0.96;
        marker.style.transform = `translate(-50%, -100%) scale(${scale})`;
        marker.style.opacity = String(opacity);
        marker.style.zIndex = isSelected
          ? "999"
          : String(Math.max(1, 10000 - Math.round(projected.depth)));
      }

      rafRef.current = requestAnimationFrame(update);
    };

    rafRef.current = requestAnimationFrame(update);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [merchants, selectedId]);

  return (
    <div className="ff3d-root">
      <div ref={mapHostRef} className="ff3d-map" />
      <div ref={overlayRef} className="ff3d-overlay" />

      <div className="ff3d-status">
        <div className="ff3d-status-title">3D Hunt Overlay</div>
        <div className="ff3d-status-sub">
          {selectedMerchant
            ? `${selectedMerchant.name} · $${selectedMerchant.coins}`
            : loading
              ? "Loading map..."
              : "No merchant selected"}
        </div>
      </div>

      {error ? (
        <div className="ff3d-error">
          <div className="ff3d-error-card">
            <strong>Map Error</strong>
            <div style={{ marginTop: 10, color: "rgba(255,255,255,0.78)" }}>
              {error}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
