/**
 * ResidentMap3D — Phase 6
 *
 * Page responsibilities (only):
 * - Google Maps script lifecycle
 * - Own mapRef
 * - Connect runtime data hook
 * - Connect game model hook
 * - Connect geolocation watch
 * - Connect marker projection hook
 * - Dispatch UI actions
 * - Render composed components
 *
 * All business logic lives in /game, /liveops, /services, /hooks.
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import jsQR from "jsqr";
import "./ResidentMap3D.css";

import { useFlyerFiGameModel } from "../../game/useFlyerFiGameModel";
import { computeProximityState, getBusinessById } from "../../game/gameUtils";
import { selectMarkerRenderModels } from "../../game/gameSelectors";

import { useGeolocationWatch } from "../../hooks/useGeolocationWatch";
import { useMarkerProjection } from "../../hooks/useMarkerProjection";
import { useHaptics } from "../../hooks/useHaptics";
import { useMissionCamera } from "../../hooks/useMissionCamera";
import { useReturnToApp } from "../../hooks/useReturnToApp";
import { useRewardSounds } from "../../hooks/useRewardSounds";
import { useRuntimeGameData } from "../../hooks/useRuntimeGameData";
import { useVisibilityState } from "../../hooks/useVisibilityState";

import { validateScan, ValidateScanResponse } from "../../services/scanApi";
import { track } from "../../services/analytics";
import { log } from "../../services/logger";

import {
  CategoryRail,
  CategoryOption,
} from "../../components/flyerfi/CategoryRail";
import { MissionCard } from "../../components/flyerfi/MissionCard";
import { MissionArrivalBanner } from "../../components/flyerfi/MissionArrivalBanner";
import { MapMarkerOverlay } from "../../components/flyerfi/MapMarkerOverlay";
import { MarkerBeam } from "../../components/flyerfi/MarkerBeam";
import { TargetPulseRing } from "../../components/flyerfi/TargetPulseRing";
import { RewardEffects } from "../../components/flyerfi/RewardEffects";
import { RewardResultModal } from "../../components/flyerfi/RewardResultModal";
import { ScanModal } from "../../components/flyerfi/ScanModal";
import { TopHUD } from "../../components/flyerfi/TopHUD";

declare global {
  interface Window {
    google: any;
  }
}

const MAPS_API_URL = (key: string) =>
  `https://maps.googleapis.com/maps/api/js?key=${key}&v=beta&loading=async&libraries=maps3d,marker`;

const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    key: "food",
    icon: "🍔",
    label: "Food",
    tint: "#fb923c",
    bg: "rgba(249,115,22,0.18)",
    activeBg: "rgba(249,115,22,0.26)",
    glow: "0 0 16px rgba(249,115,22,0.35)",
  },
  {
    key: "auto",
    icon: "🚗",
    label: "Auto",
    tint: "#60a5fa",
    bg: "rgba(59,130,246,0.18)",
    activeBg: "rgba(59,130,246,0.26)",
    glow: "0 0 16px rgba(59,130,246,0.35)",
  },
  {
    key: "grocery",
    icon: "🛒",
    label: "Grocery",
    tint: "#4ade80",
    bg: "rgba(34,197,94,0.18)",
    activeBg: "rgba(34,197,94,0.26)",
    glow: "0 0 16px rgba(34,197,94,0.35)",
  },
  {
    key: "service",
    icon: "✂️",
    label: "Service",
    tint: "#c084fc",
    bg: "rgba(168,85,247,0.18)",
    activeBg: "rgba(168,85,247,0.26)",
    glow: "0 0 16px rgba(168,85,247,0.35)",
  },
  {
    key: "style",
    icon: "👕",
    label: "Style",
    tint: "#34d399",
    bg: "rgba(16,185,129,0.18)",
    activeBg: "rgba(16,185,129,0.26)",
    glow: "0 0 16px rgba(16,185,129,0.35)",
  },
  {
    key: "social",
    icon: "🎉",
    label: "Social",
    tint: "#f472b6",
    bg: "rgba(236,72,153,0.18)",
    activeBg: "rgba(236,72,153,0.26)",
    glow: "0 0 16px rgba(236,72,153,0.35)",
  },
];

const DEVICE_ID = (() => {
  const k = "ff_device_id";
  let id = localStorage.getItem(k);
  if (!id) {
    id = "dev_" + Math.random().toString(36).slice(2);
    localStorage.setItem(k, id);
  }
  return id;
})();

export default function ResidentMap3D() {
  /* ── Refs ── */
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const nativeMarkersRef = useRef<Map<string, any>>(new Map());
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);
  const scannerActiveRef = useRef(false);

  /* ── Map load state ── */
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState("");
  const [loadMsg, setLoadMsg] = useState("Requesting location...");
  const [loadPct, setLoadPct] = useState(10);

  /* ── User position ── */
  const [userPos, setUserPos] = useState<{ lat: number; lng: number }>();

  /* ── Runtime data (replaces manual fetch + buildSetsFromBusinesses) ── */
  const {
    businesses,
    sets,
    events,
    loading: dataLoading,
    error: dataError,
  } = useRuntimeGameData(userPos);

  /* ── Game model ── */
  const {
    state,
    dispatch,
    activeEvents,
    markerRenderModels,
    missionPanel,
    rewardUI,
    selectedBusiness,
    route,
    proximity,
  } = useFlyerFiGameModel({ businesses, sets, events, userPosition: userPos });

  /* ── Phase 4 polish hooks ── */
  const haptics = useHaptics();
  const sounds = useRewardSounds();
  const isVisible = useVisibilityState();

  useMissionCamera({
    map3d: mapRef.current,
    target: selectedBusiness,
    status: route.status,
  });

  useReturnToApp({
    onReturn: useCallback(() => {
      dispatch({ type: "RECOMPUTE_MISSION" });
      track("return_to_app");
    }, [dispatch]),
  });

  /* Phase 4: arrival sound/haptic */
  useEffect(() => {
    if (route.status === "arrived") {
      haptics.arrival();
      sounds.play("arrival");
      track("arrival_detected", {
        businessId: proximity.businessId,
        canScan: proximity.canScan,
      });
    }
  }, [route.status]);

  /* ── Phase 3: GPS watch with distance threshold (Phase 6: battery-conscious) ── */
  useGeolocationWatch({
    minDistanceM: 8,
    onPosition: useCallback(
      (pos) => {
        setUserPos(pos);
        dispatch({ type: "SET_USER_POSITION", payload: pos });
      },
      [dispatch],
    ),
  });

  /* ── Phase 3: Proximity computation ── */
  useEffect(() => {
    if (!state.mission || !state.userPosition) return;
    const target = getBusinessById(
      state.data.businesses,
      state.mission.targetBusinessId,
    );
    dispatch({
      type: "UPDATE_PROXIMITY",
      payload: computeProximityState({
        userPosition: state.userPosition,
        targetBusiness: target,
        arrivalBufferM: 75,
        scanBufferM: 0,
      }),
    });
  }, [state.userPosition, state.mission?.targetBusinessId, dispatch]);

  /* ── Phase 3: Marker projection (Phase 6: visibility-aware, shallowEqual throttled) ── */
  const projectedMarkers = useMarkerProjection({
    map3d: mapRef.current,
    markers: markerRenderModels,
  });

  /* ── Maps script ── */
  useEffect(() => {
    if (!userPos) return;
    const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setMapError("Missing Google Maps API key.");
      return;
    }
    setLoadMsg("Loading Google Maps 3D...");
    setLoadPct(80);

    const existing = document.getElementById("ff-gmap-script");
    if (existing && window.google?.maps) {
      buildMap();
      return;
    }

    const script = document.createElement("script");
    script.id = "ff-gmap-script";
    script.src = MAPS_API_URL(apiKey);
    script.async = true;
    script.defer = true;
    script.onload = () => buildMap();
    script.onerror = () => setMapError("Failed to load Google Maps.");
    document.head.appendChild(script);
  }, [userPos]);

  const buildMap = useCallback(() => {
    if (!mapDivRef.current || !userPos || mapRef.current) return;
    const map3d = document.createElement("gmp-map-3d") as any;
    map3d.setAttribute("center", `${userPos.lat},${userPos.lng},0`);
    map3d.setAttribute("range", "700");
    map3d.setAttribute("tilt", "65");
    map3d.setAttribute("heading", "15");
    map3d.setAttribute("mode", "HYBRID");
    map3d.style.cssText = "width:100%;height:100%;display:block;";
    mapDivRef.current.innerHTML = "";
    mapDivRef.current.appendChild(map3d);
    mapRef.current = map3d;
    setLoadPct(100);
    setTimeout(() => setMapReady(true), 300);
  }, [userPos]);

  /* ── Native gmp-marker-3d ── */
  useEffect(() => {
    const map3d = mapRef.current;
    if (!map3d || !mapReady) return;
    nativeMarkersRef.current.forEach((m) => {
      try {
        m.remove();
      } catch {}
    });
    nativeMarkersRef.current.clear();
    markerRenderModels.forEach((m) => {
      if (m.tier === "hidden") return;
      const marker = document.createElement("gmp-marker-3d") as any;
      marker.setAttribute("position", `${m.lat},${m.lng},0`);
      marker.setAttribute("altitude-mode", "clamp-to-ground");
      marker.setAttribute("title", m.name);
      const bg =
        m.tier === "primary"
          ? "#f59e0b"
          : m.tier === "owned"
            ? "#3b82f6"
            : m.tier === "mega"
              ? "#f43f5e"
              : m.tier === "rare"
                ? "#a855f7"
                : "#1f2937";
      const pin = document.createElement("gmp-pin-element");
      pin.setAttribute("background", bg);
      pin.setAttribute("border-color", bg);
      pin.setAttribute("glyph", m.isOwned ? "✓" : String(m.coins));
      pin.setAttribute("glyph-color", "#fff");
      pin.setAttribute(
        "scale",
        m.tier === "primary"
          ? "1.5"
          : m.tier === "mega"
            ? "1.35"
            : m.tier === "rare"
              ? "1.2"
              : m.tier === "owned"
                ? "0.8"
                : "1",
      );
      marker.appendChild(pin);
      marker.addEventListener("click", () => {
        haptics.tap();
        sounds.play("tap");
        track("mission_selected", { businessId: m.businessId });
        dispatch({
          type: "SELECT_BUSINESS",
          payload: { businessId: m.businessId },
        });
      });
      map3d.appendChild(marker);
      nativeMarkersRef.current.set(m.businessId, marker);
    });
    if (selectedBusiness)
      map3d.setAttribute(
        "center",
        `${selectedBusiness.lat},${selectedBusiness.lng},0`,
      );
  }, [markerRenderModels, selectedBusiness, mapReady]);

  /* ── Scanner (Phase 6: hardened with active guard + timeout) ── */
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
    scannerActiveRef.current = false;
    dispatch({ type: "CANCEL_SCAN" });
  }, [dispatch]);

  const [scanResult, setScanResult] = useState<ValidateScanResponse | null>(
    null,
  );
  const isDemo =
    new URLSearchParams(window.location.search).get("env") === "qa" ||
    new URLSearchParams(window.location.search).get("demo") === "1";

  const handleQRCode = useCallback(
    async (rawData: string) => {
      let nonce = rawData;
      const match = rawData.match(/\/scan\/[^/]+\/([^/?#]+)/);
      if (match) nonce = match[1];

      track("scan_started", { businessId: selectedBusiness?.id });

      try {
        const result = await validateScan({
          nonce,
          deviceId: DEVICE_ID,
          lat: userPos?.lat,
          lng: userPos?.lng,
        });

        if (result.success && selectedBusiness) {
          track("scan_success", { businessId: selectedBusiness.id });
          dispatch({
            type: "SCAN_SUCCESS",
            payload: { businessId: selectedBusiness.id },
          });
        } else {
          track("scan_failed", { reason: result.reason });
          setScanResult(result);
        }
      } catch (err) {
        log("error", "scan_api_error", {
          error: err instanceof Error ? err.message : "unknown",
        });
        setScanResult({ success: false, message: "Network error. Try again." });
      }
    },
    [dispatch, selectedBusiness, userPos],
  );

  const startScanner = useCallback(async () => {
    if (scannerActiveRef.current) return; // guard: don't open twice
    if (!proximity.canScan && !isDemo) return; // gate: must be in range

    scannerActiveRef.current = true;
    dispatch({ type: "START_SCAN" });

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
        if (!videoRef.current || !canvasRef.current) return;
        const startedAt = Date.now();
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d")!;

        const loop = () => {
          const v = videoRef.current;
          if (!v || v.readyState < 2) {
            scanLoopRef.current = requestAnimationFrame(loop);
            return;
          }

          // Phase 6: 20s timeout — don't leave camera open forever
          if (Date.now() - startedAt > 20000) {
            stopScanner();
            track("scanner_timeout", { businessId: selectedBusiness?.id });
            setScanResult({
              success: false,
              message: "No QR code found. Try again.",
            });
            return;
          }

          canvas.width = v.videoWidth;
          canvas.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const code = jsQR(
            ctx.getImageData(0, 0, canvas.width, canvas.height).data,
            canvas.width,
            canvas.height,
          );
          if (code?.data) {
            stopScanner();
            handleQRCode(code.data);
          } else scanLoopRef.current = requestAnimationFrame(loop);
        };
        scanLoopRef.current = requestAnimationFrame(loop);
      }, 250);
    } catch (err) {
      scannerActiveRef.current = false;
      stopScanner();
      track("camera_denied");
      setScanResult({
        success: false,
        message: "Camera access denied or unavailable.",
      });
    }
  }, [
    dispatch,
    handleQRCode,
    stopScanner,
    proximity.canScan,
    isDemo,
    selectedBusiness?.id,
  ]);

  const [simulating, setSimulating] = useState(false);
  const simulateScan = useCallback(async () => {
    if (!selectedBusiness) return;
    setSimulating(true);
    try {
      dispatch({
        type: "SCAN_SUCCESS",
        payload: { businessId: selectedBusiness.id },
      });
    } finally {
      setTimeout(() => setSimulating(false), 500);
    }
  }, [dispatch, selectedBusiness]);

  const handleGoThere = useCallback(() => {
    if (!selectedBusiness) return;
    haptics.tap();
    sounds.play("tap");
    dispatch({ type: "START_NAVIGATION" });
    track("navigation_started", { businessId: selectedBusiness.id });
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${selectedBusiness.lat},${selectedBusiness.lng}&travelmode=walking&dir_action=navigate`,
      "_blank",
      "noopener,noreferrer",
    );
  }, [dispatch, selectedBusiness, haptics, sounds]);

  const handleScanNow = useCallback(() => {
    if (!proximity.canScan && !isDemo) return;
    startScanner();
  }, [proximity.canScan, isDemo, startScanner]);

  const missionSetProgressText = useMemo(() => {
    if (!missionPanel) return "0/0";
    return `${missionPanel.setProgressOwned}/${missionPanel.setProgressTotal}`;
  }, [missionPanel]);

  const primaryMarker = useMemo(
    () => projectedMarkers.find((m) => m.isTarget && m.screen?.visible),
    [projectedMarkers],
  );

  const loading = dataLoading || (!mapReady && !mapError);
  const error = dataError || mapError;
  const showUI = !loading && !error;

  return (
    <div className="ff-root">
      <div id="ff-map" ref={mapDivRef} />

      {/* HTML overlay (visibility-aware projection) */}
      {showUI && (
        <MapMarkerOverlay
          markers={projectedMarkers}
          onSelect={(businessId) => {
            haptics.tap();
            sounds.play("tap");
            track("mission_selected", { businessId });
            dispatch({ type: "SELECT_BUSINESS", payload: { businessId } });
          }}
        />
      )}

      {/* Phase 4: beam + pulse ring on primary target */}
      {showUI && primaryMarker && (
        <>
          <MarkerBeam
            x={primaryMarker.screen!.x}
            y={primaryMarker.screen!.y}
            color={proximity.canScan ? "#10b981" : "#f59e0b"}
          />
          <TargetPulseRing
            x={primaryMarker.screen!.x}
            y={primaryMarker.screen!.y}
            canScan={proximity.canScan}
            arrived={route.status === "arrived"}
          />
        </>
      )}

      {showUI && (
        <>
          <div className="ff-atmo" />
          <div className="ff-vign" />
        </>
      )}

      {/* Loading */}
      {loading && (
        <div className="ff-loading">
          <div className="ff-ld-logo">🌆</div>
          <div className="ff-ld-title">FLYERFI</div>
          <div className="ff-ld-sub">3D Hunt Mode</div>
          <div className="ff-ld-msg">{loadMsg}</div>
          <div className="ff-ld-bar">
            <div className="ff-ld-fill" style={{ width: `${loadPct}%` }} />
          </div>
        </div>
      )}

      {/* Error states — Phase 6: explicit, not silent */}
      {!loading && error && (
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
            {error.includes("businesses")
              ? "Could not load game data"
              : "Map Error"}
          </div>
          <div
            className="ff-ld-msg"
            style={{
              maxWidth: 300,
              lineHeight: 1.7,
              color: "rgba(255,255,255,0.6)",
            }}
          >
            {error}
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
            <button
              onClick={() => window.location.reload()}
              style={{
                background: "#3b82f6",
                color: "#fff",
                padding: "10px 20px",
                borderRadius: 10,
                fontWeight: 700,
                border: "none",
                cursor: "pointer",
              }}
            >
              Retry
            </button>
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

      {showUI && (
        <>
          <TopHUD
            balance={state.player.coins}
            setProgressText={missionSetProgressText}
            missionCoins={missionPanel?.coins}
            missionName={missionPanel?.name}
            activeEvents={activeEvents}
            qaMode={isDemo}
            onOpen2D={() => {
              window.location.href = "/resident";
            }}
          />

          <MissionArrivalBanner
            status={route.status}
            canScan={proximity.canScan}
          />

          <MissionCard
            mission={missionPanel}
            status={route.status}
            canScan={proximity.canScan || isDemo}
            isDemo={isDemo}
            simulating={simulating}
            onGoThere={handleGoThere}
            onScanNow={handleScanNow}
            onSimulateScan={simulateScan}
          />

          <CategoryRail
            categories={CATEGORY_OPTIONS}
            activeCategory={state.ui.activeCategory}
            onSelect={(category) => {
              track("category_selected", { category });
              dispatch({ type: "SET_ACTIVE_CATEGORY", payload: category });
            }}
          />

          <RewardEffects
            rewardUI={rewardUI}
            visible={state.ui.rewardUI.visible}
            onPhaseChange={(phase) =>
              dispatch({ type: "SET_REWARD_PHASE", payload: { phase } })
            }
            onDone={() => {
              track("reward_dismissed");
              dispatch({ type: "DISMISS_REWARD_UI" });
            }}
          />
        </>
      )}

      {state.ui.scanning && (
        <ScanModal
          videoRef={videoRef}
          canvasRef={canvasRef}
          onCancel={stopScanner}
        />
      )}

      <RewardResultModal
        open={!!scanResult}
        success={!!scanResult?.success}
        title={scanResult?.success ? "Reward Unlocked!" : "Not Validated"}
        message={scanResult?.message || "Scan complete"}
        rewardCode={scanResult?.reward?.code}
        earnedCoins={scanResult?.earned_coins}
        onClose={() => setScanResult(null)}
      />
    </div>
  );
}
