import React from "react";
import { MissionStatus } from "../../game/types";

interface MissionStatusPillProps {
  status: MissionStatus;
}

export function MissionStatusPill({ status }: MissionStatusPillProps) {
  const config =
    status === "eligibleToScan"
      ? { label: "SCAN NOW", color: "#10b981", bg: "rgba(16,185,129,0.18)" }
      : status === "arrived"
      ? { label: "ARRIVED",  color: "#f59e0b", bg: "rgba(245,158,11,0.18)" }
      : status === "navigating"
      ? { label: "EN ROUTE", color: "#60a5fa", bg: "rgba(59,130,246,0.18)" }
      : status === "claimed"
      ? { label: "CLAIMED",  color: "#a78bfa", bg: "rgba(168,139,250,0.18)" }
      : { label: "MISSION",  color: "rgba(255,255,255,0.72)", bg: "rgba(255,255,255,0.08)" };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 10,
        fontWeight: 800,
        letterSpacing: 1,
        textTransform: "uppercase",
        color: config.color,
        background: config.bg,
        border: `1px solid ${config.color}33`,
      }}
    >
      {config.label}
    </span>
  );
}
