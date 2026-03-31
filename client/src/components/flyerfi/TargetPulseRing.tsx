import React from "react";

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
