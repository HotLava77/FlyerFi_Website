import React from "react";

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
