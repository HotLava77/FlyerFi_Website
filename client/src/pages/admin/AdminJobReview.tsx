/**
 * FlyerFi — Admin Job Review (Intelligence Layer)
 * File: client/src/pages/admin/AdminJobReview.tsx
 *
 * Full proof review screen with:
 * - GPS breadcrumb replay with playback controls
 * - Color-coded speed segments (green/yellow/red)
 * - Pause location pins with reason tooltips
 * - Fraud flag highlighting on map
 * - Coverage score visualization
 * - Side-by-side start/end photos
 * - Approve / Reject / Resubmit workflow
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";

// ─────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────
interface GPSPoint {
  lat: number;
  lng: number;
  speed: number;
  recordedAt: string;
  sessionId: string;
  offline?: boolean;
}
interface PauseEvent {
  id: string;
  lat: number;
  lng: number;
  reason: string;
  note?: string;
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
}
interface FraudFlag {
  id: string;
  type: string;
  detail: string;
  lat?: number;
  lng?: number;
  timestamp: string;
}
interface SpeedSegment {
  start: { lat: number; lng: number };
  end: { lat: number; lng: number };
  avgSpeed: number;
  status: "normal" | "warn" | "flag";
  duration: number;
}
interface ProofData {
  id: string;
  status: string;
  campaign: { name: string; earnings: number; deliveryArea: any[] };
  contractor: {
    id: string;
    name: string;
    phone: string;
    transportMode: string;
  };
  proof: {
    startPhotoUrl: string;
    endPhotoUrl: string;
    notes?: string;
    totalDuration: number;
    activeDuration: number;
    pauseCount: number;
    submittedAt: string;
  };
  pauseEvents: PauseEvent[];
  fraudFlags: FraudFlag[];
  adminNote?: string;
}

// ─────────────────────────────────────────────────────────
// COLORS
// ─────────────────────────────────────────────────────────
const SPEED_COLORS = { normal: "#22C55E", warn: "#F59E0B", flag: "#EF4444" };
const C = {
  bg: "#080D1A",
  surface: "#0F1629",
  border: "rgba(255,255,255,0.07)",
  text: "#F1F5F9",
  muted: "#64748B",
  sub: "#94A3B8",
  green: "#22C55E",
  yellow: "#F59E0B",
  red: "#EF4444",
  blue: "#3B82F6",
};

function formatDur(s: number) {
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

// ─────────────────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────────────────
export default function AdminJobReview() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // Data
  const [proof, setProof] = useState<ProofData | null>(null);
  const [points, setPoints] = useState<GPSPoint[]>([]);
  const [segments, setSegments] = useState<SpeedSegment[]>([]);
  const [pauses, setPauses] = useState<PauseEvent[]>([]);
  const [flags, setFlags] = useState<FraudFlag[]>([]);
  const [coverage, setCoverage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // Replay controls
  const [replayIdx, setReplayIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [replaySpeed, setReplaySpeed] = useState(10); // points per tick
  const replayRef = useRef<NodeJS.Timeout | null>(null);

  // Heatmap toggle
  const [mapMode, setMapMode] = useState<"trail" | "density" | "speed">(
    "trail",
  );

  // Decision
  const [decision, setDecision] = useState<
    "approve" | "reject" | "resubmit" | null
  >(null);
  const [adminNote, setAdminNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitDone, setSubmitDone] = useState(false);

  // Map
  const mapRef = useRef<google.maps.Map | null>(null);
  const mapDivRef = useRef<HTMLDivElement>(null);
  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const replayMarker = useRef<google.maps.Marker | null>(null);
  const pausePinsRef = useRef<google.maps.Marker[]>([]);
  const flagPinsRef = useRef<google.maps.Marker[]>([]);
  const heatmapRef = useRef<google.maps.visualization.HeatmapLayer | null>(
    null,
  );
  const areaPolyRef = useRef<google.maps.Polygon | null>(null);

  // ── Fetch all data ──────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetch(`/api/admin/jobs/${id}/proof`).then((r) => r.json()),
      fetch(`/api/admin/jobs/${id}/gps-trail`).then((r) => r.json()),
      fetch(`/api/admin/jobs/${id}/speed-analysis`).then((r) => r.json()),
      fetch(`/api/admin/jobs/${id}/fraud-flags`).then((r) => r.json()),
    ])
      .then(([proofData, trailData, speedData, flagData]) => {
        setProof(proofData);
        setPoints(trailData.points ?? []);
        setPauses(trailData.pauseEvents ?? []);
        setSegments(speedData.segments ?? []);
        setFlags(flagData ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // ── Init map once data loads ────────────────────────────
  useEffect(() => {
    if (loading || !mapDivRef.current || mapRef.current || !points.length)
      return;

    const center = { lat: points[0].lat, lng: points[0].lng };
    mapRef.current = new google.maps.Map(mapDivRef.current, {
      center,
      zoom: 14,
      mapTypeId: "satellite",
      disableDefaultUI: true,
      zoomControl: true,
    });

    // Draw delivery area
    if (proof?.campaign?.deliveryArea?.length) {
      areaPolyRef.current = new google.maps.Polygon({
        paths: proof.campaign.deliveryArea,
        strokeColor: "#3B82F6",
        strokeOpacity: 0.8,
        strokeWeight: 2,
        fillColor: "#3B82F6",
        fillOpacity: 0.1,
        map: mapRef.current,
      });
    }

    drawTrail();
    drawPausePins();
    drawFraudFlags();
    initReplayMarker();
  }, [loading, points]);

  // ── Draw color-coded speed trail ────────────────────────
  const drawTrail = useCallback(() => {
    if (!mapRef.current) return;
    // Clear old lines
    polylinesRef.current.forEach((l) => l.setMap(null));
    polylinesRef.current = [];

    if (mapMode === "trail") {
      // Color-coded segments
      segments.forEach((seg) => {
        const line = new google.maps.Polyline({
          path: [seg.start, seg.end],
          strokeColor: SPEED_COLORS[seg.status],
          strokeOpacity: 0.9,
          strokeWeight: 5,
          map: mapRef.current!,
        });
        polylinesRef.current.push(line);
      });

      // Fallback: plain green if no segments
      if (!segments.length && points.length > 1) {
        const line = new google.maps.Polyline({
          path: points.map((p) => ({ lat: p.lat, lng: p.lng })),
          strokeColor: "#22C55E",
          strokeOpacity: 0.85,
          strokeWeight: 4,
          map: mapRef.current!,
        });
        polylinesRef.current.push(line);
      }
    }
  }, [mapMode, segments, points]);

  // ── Heatmap toggle ──────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !points.length) return;

    if (heatmapRef.current) {
      heatmapRef.current.setMap(null);
      heatmapRef.current = null;
    }

    polylinesRef.current.forEach((l) => l.setMap(null));
    polylinesRef.current = [];

    if (mapMode === "trail") {
      drawTrail();
    } else {
      fetch(
        `/api/admin/jobs/${id}/heatmap?type=${mapMode === "density" ? "density" : "speed"}`,
      )
        .then((r) => r.json())
        .then((data) => {
          if (!mapRef.current) return;
          const heatData = data.data.map(
            (p: any) => new google.maps.LatLng(p.lat, p.lng),
          );
          heatmapRef.current = new google.maps.visualization.HeatmapLayer({
            data: heatData,
            radius: 25,
            map: mapRef.current,
          });
        });
    }
  }, [mapMode]);

  // ── Pause pins ──────────────────────────────────────────
  const drawPausePins = useCallback(() => {
    pausePinsRef.current.forEach((m) => m.setMap(null));
    pausePinsRef.current = [];
    pauses.forEach((p) => {
      if (!p.lat || !p.lng || !mapRef.current) return;
      const marker = new google.maps.Marker({
        position: { lat: p.lat, lng: p.lng },
        map: mapRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 9,
          fillColor: "#F59E0B",
          fillOpacity: 1,
          strokeColor: "#fff",
          strokeWeight: 2,
        },
        title: `Paused: ${p.reason}${p.durationSeconds ? ` (${Math.round(p.durationSeconds / 60)}min)` : ""}`,
        zIndex: 90,
      });
      pausePinsRef.current.push(marker);
    });
  }, [pauses]);

  // ── Fraud flag pins ─────────────────────────────────────
  const drawFraudFlags = useCallback(() => {
    flagPinsRef.current.forEach((m) => m.setMap(null));
    flagPinsRef.current = [];
    flags.forEach((f) => {
      if (!f.lat || !f.lng || !mapRef.current) return;
      const marker = new google.maps.Marker({
        position: { lat: f.lat, lng: f.lng },
        map: mapRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: "#EF4444",
          fillOpacity: 0.9,
          strokeColor: "#fff",
          strokeWeight: 2,
        },
        title: `⚠️ ${f.type}: ${f.detail}`,
        zIndex: 100,
      });
      flagPinsRef.current.push(marker);
    });
  }, [flags]);

  // ── Replay marker init ──────────────────────────────────
  const initReplayMarker = useCallback(() => {
    if (!mapRef.current || !points.length) return;
    replayMarker.current = new google.maps.Marker({
      position: { lat: points[0].lat, lng: points[0].lng },
      map: mapRef.current,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 12,
        fillColor: "#22C55E",
        fillOpacity: 1,
        strokeColor: "#fff",
        strokeWeight: 3,
      },
      zIndex: 200,
    });
  }, [points]);

  // ── Replay playback ─────────────────────────────────────
  const startReplay = useCallback(() => {
    if (isPlaying) {
      clearInterval(replayRef.current!);
      setIsPlaying(false);
      return;
    }
    setIsPlaying(true);
    let idx = replayIdx;
    replayRef.current = setInterval(() => {
      idx = Math.min(idx + replaySpeed, points.length - 1);
      setReplayIdx(idx);
      if (replayMarker.current && points[idx]) {
        replayMarker.current.setPosition({
          lat: points[idx].lat,
          lng: points[idx].lng,
        });
        mapRef.current?.panTo({ lat: points[idx].lat, lng: points[idx].lng });
      }
      if (idx >= points.length - 1) {
        clearInterval(replayRef.current!);
        setIsPlaying(false);
      }
    }, 200);
  }, [isPlaying, replayIdx, replaySpeed, points]);

  const scrubReplay = useCallback(
    (idx: number) => {
      setReplayIdx(idx);
      if (replayMarker.current && points[idx]) {
        replayMarker.current.setPosition({
          lat: points[idx].lat,
          lng: points[idx].lng,
        });
      }
    },
    [points],
  );

  useEffect(
    () => () => {
      if (replayRef.current) clearInterval(replayRef.current);
    },
    [],
  );

  // ── Submit decision ─────────────────────────────────────
  const submitDecision = async () => {
    if (!decision) return;
    if (decision !== "approve" && !adminNote.trim()) {
      alert("Please provide a note explaining the decision.");
      return;
    }
    setSubmitting(true);
    try {
      await fetch(`/api/admin/jobs/${id}/${decision}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: adminNote }),
      });
      setSubmitDone(true);
    } finally {
      setSubmitting(false);
    }
  };

  // ─────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────
  if (loading)
    return (
      <div
        style={{
          background: C.bg,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: C.text,
          fontFamily: "'DM Sans',sans-serif",
        }}
      >
        <div
          style={{
            textAlign: "center",
            gap: 16,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              border: `3px solid ${C.blue}33`,
              borderTopColor: C.blue,
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <div style={{ color: C.sub }}>Loading proof package...</div>
        </div>
      </div>
    );

  if (!proof)
    return (
      <div
        style={{
          background: C.bg,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: C.red,
          fontFamily: "'DM Sans',sans-serif",
        }}
      >
        Proof not found
      </div>
    );

  const normalPct = segments.length
    ? Math.round(
        (segments.filter((s) => s.status === "normal").length /
          segments.length) *
          100,
      )
    : 100;
  const warnPct = segments.length
    ? Math.round(
        (segments.filter((s) => s.status === "warn").length / segments.length) *
          100,
      )
    : 0;
  const flagPct = segments.length
    ? Math.round(
        (segments.filter((s) => s.status === "flag").length / segments.length) *
          100,
      )
    : 0;

  return (
    <div
      style={{
        background: C.bg,
        minHeight: "100vh",
        fontFamily: "'DM Sans',sans-serif",
        color: C.text,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;600&display=swap');
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:none } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 2px; }
      `}</style>

      {/* ── TOP BAR ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 24px",
          background: C.surface,
          borderBottom: `1px solid ${C.border}`,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={() => navigate(-1)}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "none",
              borderRadius: 8,
              padding: "6px 12px",
              color: C.sub,
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            ← Back
          </button>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>
              {proof.campaign.name}
            </div>
            <div style={{ fontSize: 12, color: C.muted }}>
              {proof.contractor.name} · {proof.contractor.transportMode}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {flags.length > 0 && (
            <div
              style={{
                background: "rgba(239,68,68,0.12)",
                border: `1px solid ${C.red}44`,
                borderRadius: 20,
                padding: "4px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: C.red,
              }}
            >
              ⚠️ {flags.length} fraud flag{flags.length > 1 ? "s" : ""}
            </div>
          )}
          <div
            style={{
              background:
                proof.status === "COMPLETED"
                  ? "rgba(245,158,11,0.12)"
                  : proof.status === "APPROVED"
                    ? "rgba(34,197,94,0.12)"
                    : "rgba(239,68,68,0.12)",
              border: `1px solid ${proof.status === "COMPLETED" ? C.yellow : proof.status === "APPROVED" ? C.green : C.red}44`,
              borderRadius: 20,
              padding: "4px 12px",
              fontSize: 12,
              fontWeight: 700,
              color:
                proof.status === "COMPLETED"
                  ? C.yellow
                  : proof.status === "APPROVED"
                    ? C.green
                    : C.red,
            }}
          >
            {proof.status}
          </div>
        </div>
      </div>

      {/* ── MAIN LAYOUT: map left, review right ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 380px",
          flex: 1,
          overflow: "hidden",
        }}
      >
        {/* ── LEFT: MAP ── */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* Map mode toggles */}
          <div
            style={{
              display: "flex",
              gap: 8,
              padding: "10px 16px",
              background: C.surface,
              borderBottom: `1px solid ${C.border}`,
              flexShrink: 0,
            }}
          >
            {(["trail", "density", "speed"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setMapMode(mode)}
                style={{
                  background:
                    mapMode === mode ? C.blue : "rgba(255,255,255,0.05)",
                  border: `1px solid ${mapMode === mode ? C.blue : C.border}`,
                  borderRadius: 8,
                  padding: "5px 14px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: mapMode === mode ? "#fff" : C.sub,
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {mode === "trail"
                  ? "🗺 Trail"
                  : mode === "density"
                    ? "🔥 Dwell"
                    : "⚡ Speed"}
              </button>
            ))}
            <div
              style={{
                marginLeft: "auto",
                display: "flex",
                gap: 12,
                alignItems: "center",
                fontSize: 12,
              }}
            >
              <span style={{ color: C.green }}>● Normal</span>
              <span style={{ color: C.yellow }}>● Warn</span>
              <span style={{ color: C.red }}>● Flagged</span>
              <span style={{ color: C.yellow }}>● Pause</span>
            </div>
          </div>

          {/* Google Map */}
          <div ref={mapDivRef} style={{ flex: 1 }} />

          {/* Replay controls */}
          {points.length > 0 && (
            <div
              style={{
                padding: "12px 16px",
                background: C.surface,
                borderTop: `1px solid ${C.border}`,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 8,
                }}
              >
                <button
                  onClick={startReplay}
                  style={{
                    background: isPlaying ? C.yellow + "22" : C.green + "22",
                    border: `1px solid ${isPlaying ? C.yellow : C.green}44`,
                    borderRadius: 8,
                    padding: "6px 16px",
                    fontSize: 12,
                    fontWeight: 700,
                    color: isPlaying ? C.yellow : C.green,
                    cursor: "pointer",
                    minWidth: 80,
                  }}
                >
                  {isPlaying
                    ? "⏸ Pause"
                    : replayIdx > 0
                      ? "▶ Resume"
                      : "▶ Play"}
                </button>
                <button
                  onClick={() => {
                    setReplayIdx(0);
                    scrubReplay(0);
                  }}
                  style={{
                    background: "rgba(255,255,255,0.05)",
                    border: `1px solid ${C.border}`,
                    borderRadius: 8,
                    padding: "6px 12px",
                    fontSize: 12,
                    color: C.sub,
                    cursor: "pointer",
                  }}
                >
                  ↺ Reset
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 11, color: C.muted }}>Speed:</span>
                  {[5, 10, 25, 50].map((s) => (
                    <button
                      key={s}
                      onClick={() => setReplaySpeed(s)}
                      style={{
                        background:
                          replaySpeed === s ? C.blue + "22" : "transparent",
                        border: `1px solid ${replaySpeed === s ? C.blue : C.border}`,
                        borderRadius: 6,
                        padding: "3px 8px",
                        fontSize: 11,
                        fontWeight: 600,
                        color: replaySpeed === s ? C.blue : C.muted,
                        cursor: "pointer",
                      }}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
                <div
                  style={{
                    marginLeft: "auto",
                    fontSize: 12,
                    color: C.muted,
                    fontFamily: "'JetBrains Mono',monospace",
                  }}
                >
                  {replayIdx}/{points.length - 1}
                  {points[replayIdx] && (
                    <span style={{ marginLeft: 12, color: C.sub }}>
                      {new Date(
                        points[replayIdx].recordedAt,
                      ).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>
              {/* Scrub bar */}
              <input
                type="range"
                min={0}
                max={Math.max(points.length - 1, 1)}
                value={replayIdx}
                onChange={(e) => {
                  scrubReplay(parseInt(e.target.value));
                  setIsPlaying(false);
                }}
                style={{
                  width: "100%",
                  accentColor: C.blue,
                  cursor: "pointer",
                  height: 4,
                }}
              />
            </div>
          )}
        </div>

        {/* ── RIGHT: REVIEW PANEL ── */}
        <div
          style={{
            borderLeft: `1px solid ${C.border}`,
            overflow: "auto",
            display: "flex",
            flexDirection: "column",
            background: C.surface,
          }}
        >
          {/* Stats row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 1,
              borderBottom: `1px solid ${C.border}`,
              flexShrink: 0,
            }}
          >
            {[
              {
                label: "Duration",
                value: formatDur(proof.proof?.totalDuration ?? 0),
              },
              { label: "GPS Points", value: points.length.toString() },
              {
                label: "Pauses",
                value: (proof.proof?.pauseCount ?? 0).toString(),
              },
              {
                label: "Fraud Flags",
                value: flags.length.toString(),
                color: flags.length > 0 ? C.red : C.green,
              },
            ].map((s, i) => (
              <div
                key={i}
                style={{
                  padding: "14px 16px",
                  borderBottom: `1px solid ${C.border}`,
                  borderRight: i % 2 === 0 ? `1px solid ${C.border}` : "none",
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    color: C.muted,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.6px",
                    marginBottom: 4,
                  }}
                >
                  {s.label}
                </div>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: s.color ?? C.text,
                    fontFamily: "'JetBrains Mono',monospace",
                  }}
                >
                  {s.value}
                </div>
              </div>
            ))}
          </div>

          {/* Speed analysis bar */}
          <div
            style={{
              padding: "16px",
              borderBottom: `1px solid ${C.border}`,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: C.muted,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: 10,
              }}
            >
              Speed Analysis
            </div>
            <div
              style={{
                display: "flex",
                height: 8,
                borderRadius: 4,
                overflow: "hidden",
                marginBottom: 8,
              }}
            >
              <div style={{ width: `${normalPct}%`, background: C.green }} />
              <div style={{ width: `${warnPct}%`, background: C.yellow }} />
              <div style={{ width: `${flagPct}%`, background: C.red }} />
            </div>
            <div style={{ display: "flex", gap: 16, fontSize: 12 }}>
              <span style={{ color: C.green }}>● Normal {normalPct}%</span>
              <span style={{ color: C.yellow }}>● Warn {warnPct}%</span>
              <span style={{ color: C.red }}>● Flag {flagPct}%</span>
            </div>
          </div>

          {/* Photos */}
          <div
            style={{
              padding: "16px",
              borderBottom: `1px solid ${C.border}`,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: 11,
                color: C.muted,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: 10,
              }}
            >
              Proof Photos
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              {[
                { label: "Start", url: proof.proof?.startPhotoUrl },
                { label: "End", url: proof.proof?.endPhotoUrl },
              ].map((p) => (
                <div key={p.label}>
                  <div
                    style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}
                  >
                    {p.label}
                  </div>
                  {p.url ? (
                    <img
                      src={p.url}
                      alt={p.label}
                      style={{
                        width: "100%",
                        aspectRatio: "4/3",
                        objectFit: "cover",
                        borderRadius: 8,
                        border: `1px solid ${C.border}`,
                        cursor: "pointer",
                      }}
                      onClick={() => window.open(p.url, "_blank")}
                    />
                  ) : (
                    <div
                      style={{
                        width: "100%",
                        aspectRatio: "4/3",
                        background: "rgba(255,255,255,0.04)",
                        borderRadius: 8,
                        border: `1px dashed ${C.border}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        color: C.muted,
                      }}
                    >
                      No photo
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Pause events */}
          {pauses.length > 0 && (
            <div
              style={{
                padding: "16px",
                borderBottom: `1px solid ${C.border}`,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: C.muted,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 10,
                }}
              >
                Pause Events ({pauses.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {pauses.map((p, i) => (
                  <div
                    key={p.id}
                    style={{
                      background: "rgba(245,158,11,0.06)",
                      border: `1px solid rgba(245,158,11,0.15)`,
                      borderRadius: 8,
                      padding: "10px 12px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <span>
                        #{i + 1} {p.reason}
                      </span>
                      <span
                        style={{
                          color: C.yellow,
                          fontFamily: "'JetBrains Mono',monospace",
                          fontSize: 12,
                        }}
                      >
                        {p.durationSeconds
                          ? `${Math.round(p.durationSeconds / 60)}min`
                          : "—"}
                      </span>
                    </div>
                    {p.note && (
                      <div style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>
                        {p.note}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                      {new Date(p.startedAt).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fraud flags */}
          {flags.length > 0 && (
            <div
              style={{
                padding: "16px",
                borderBottom: `1px solid ${C.border}`,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: C.red,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 10,
                }}
              >
                ⚠️ Fraud Flags ({flags.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {flags.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      background: "rgba(239,68,68,0.06)",
                      border: `1px solid rgba(239,68,68,0.2)`,
                      borderRadius: 8,
                      padding: "10px 12px",
                    }}
                  >
                    <div
                      style={{ fontSize: 12, fontWeight: 700, color: C.red }}
                    >
                      {f.type}
                    </div>
                    <div style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>
                      {f.detail}
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>
                      {new Date(f.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contractor notes */}
          {proof.proof?.notes && (
            <div
              style={{
                padding: "16px",
                borderBottom: `1px solid ${C.border}`,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: C.muted,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 8,
                }}
              >
                Contractor Notes
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: C.sub,
                  lineHeight: 1.6,
                  background: "rgba(255,255,255,0.03)",
                  borderRadius: 8,
                  padding: "10px 12px",
                  border: `1px solid ${C.border}`,
                }}
              >
                {proof.proof.notes}
              </div>
            </div>
          )}

          {/* ── DECISION PANEL ── */}
          <div style={{ padding: "16px", flexShrink: 0, marginTop: "auto" }}>
            <div
              style={{
                fontSize: 11,
                color: C.muted,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.6px",
                marginBottom: 12,
              }}
            >
              Admin Decision
            </div>

            {submitDone ? (
              <div
                style={{
                  background:
                    decision === "approve"
                      ? "rgba(34,197,94,0.1)"
                      : "rgba(239,68,68,0.1)",
                  border: `1px solid ${decision === "approve" ? C.green : C.red}33`,
                  borderRadius: 12,
                  padding: "16px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: 20, marginBottom: 8 }}>
                  {decision === "approve"
                    ? "✅"
                    : decision === "reject"
                      ? "❌"
                      : "🔄"}
                </div>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  Decision submitted
                </div>
                <div style={{ fontSize: 13, color: C.sub }}>
                  {decision === "approve"
                    ? `$${proof.campaign.earnings} credited to wallet`
                    : decision === "reject"
                      ? "Contractor notified of rejection"
                      : "Resubmission requested"}
                </div>
                <button
                  onClick={() => navigate("/admin/jobs")}
                  style={{
                    marginTop: 12,
                    background: "rgba(255,255,255,0.08)",
                    border: "none",
                    borderRadius: 8,
                    padding: "8px 20px",
                    color: C.text,
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  ← Back to queue
                </button>
              </div>
            ) : (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 8,
                    marginBottom: 12,
                  }}
                >
                  {(
                    [
                      {
                        key: "approve",
                        label: "Approve",
                        icon: "✅",
                        color: C.green,
                      },
                      {
                        key: "reject",
                        label: "Reject",
                        icon: "❌",
                        color: C.red,
                      },
                      {
                        key: "resubmit",
                        label: "Resubmit",
                        icon: "🔄",
                        color: C.yellow,
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      onClick={() => setDecision(opt.key)}
                      style={{
                        background:
                          decision === opt.key
                            ? opt.color + "22"
                            : "rgba(255,255,255,0.04)",
                        border: `1.5px solid ${decision === opt.key ? opt.color : C.border}`,
                        borderRadius: 10,
                        padding: "10px 6px",
                        fontSize: 12,
                        fontWeight: 700,
                        color: decision === opt.key ? opt.color : C.muted,
                        cursor: "pointer",
                        textAlign: "center",
                      }}
                    >
                      <div style={{ fontSize: 18, marginBottom: 4 }}>
                        {opt.icon}
                      </div>
                      {opt.label}
                    </button>
                  ))}
                </div>

                {decision && (
                  <>
                    <textarea
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder={
                        decision === "approve"
                          ? "Optional: note for records..."
                          : decision === "reject"
                            ? "Required: explain rejection reason..."
                            : "Required: what needs to be corrected?"
                      }
                      style={{
                        width: "100%",
                        background: "rgba(255,255,255,0.04)",
                        border: `1px solid ${C.border}`,
                        borderRadius: 10,
                        padding: "10px 12px",
                        color: C.text,
                        fontSize: 13,
                        resize: "none",
                        height: 80,
                        marginBottom: 10,
                        outline: "none",
                      }}
                    />
                    <button
                      onClick={submitDecision}
                      disabled={submitting}
                      style={{
                        width: "100%",
                        background:
                          decision === "approve"
                            ? "linear-gradient(135deg,#22C55E,#16A34A)"
                            : decision === "reject"
                              ? "linear-gradient(135deg,#EF4444,#DC2626)"
                              : "linear-gradient(135deg,#F59E0B,#D97706)",
                        border: "none",
                        borderRadius: 12,
                        padding: "14px",
                        fontSize: 15,
                        fontWeight: 800,
                        color: "#fff",
                        cursor: "pointer",
                        opacity: submitting ? 0.7 : 1,
                      }}
                    >
                      {submitting
                        ? "Submitting..."
                        : decision === "approve"
                          ? `✅ Approve — Credit $${proof.campaign.earnings}`
                          : decision === "reject"
                            ? "❌ Reject Submission"
                            : "🔄 Request Resubmission"}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
