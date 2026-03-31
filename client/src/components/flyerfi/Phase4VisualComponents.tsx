/**
 * Phase 4 bonus visual components
 * All three are drop-in ready. Wire into ResidentMap3D when ready.
 */
import React from "react";
import { MissionStatus } from "../../game/types";

/* ── MissionArrivalBanner ────────────────────────────────────────────────── */
interface MissionArrivalBannerProps {
  status: MissionStatus;
  canScan: boolean;
}

export function MissionArrivalBanner({ status, canScan }: MissionArrivalBannerProps) {
  if (canScan) {
    return <div className="ff-arrival-banner ff-arrival-banner-scan">✅ In range — scan now to claim reward</div>;
  }
  if (status === "arrived") {
    return <div className="ff-arrival-banner ff-arrival-banner-arrived">📍 You're close — move a little nearer to scan</div>;
  }
  if (status === "navigating") {
    return <div className="ff-arrival-banner ff-arrival-banner-nav">→ Mission active — head to your target</div>;
  }
  return null;
}

/* ── TargetPulseRing ─────────────────────────────────────────────────────── */
interface TargetPulseRingProps {
  x: number;
  y: number;
  canScan: boolean;
  arrived: boolean;
}

export function TargetPulseRing({ x, y, canScan, arrived }: TargetPulseRingProps) {
  const color = canScan ? "#10b981" : arrived ? "#f59e0b" : "#60a5fa";
  return (
    <div style={{
      position: "fixed", left: x, top: y,
      width: 44, height: 44,
      transform: "translate(-50%, -50%)",
      pointerEvents: "none", zIndex: 50,
    }}>
      <div className="ff-target-ring" style={{ borderColor: color, boxShadow: `0 0 24px ${color}66` }} />
      <div className="ff-target-ring ff-target-ring-2" style={{ borderColor: color, boxShadow: `0 0 28px ${color}44` }} />
    </div>
  );
}

/* ── MarkerBeam ──────────────────────────────────────────────────────────── */
interface MarkerBeamProps {
  x: number;
  y: number;
  color?: string;
}

export function MarkerBeam({ x, y, color = "#f59e0b" }: MarkerBeamProps) {
  return (
    <div style={{
      position: "fixed", left: x, top: y - 120,
      width: 20, height: 120,
      transform: "translateX(-50%)",
      pointerEvents: "none", zIndex: 45,
      background: `linear-gradient(to top, ${color}66 0%, ${color}18 45%, transparent 100%)`,
      filter: "blur(2px)", opacity: 0.9,
    }} />
  );
}
