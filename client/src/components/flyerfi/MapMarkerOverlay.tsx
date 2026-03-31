import React from "react";
import { MarkerRenderModel } from "../../game/types";

interface MapMarkerOverlayProps {
  markers: MarkerRenderModel[];
  onSelect: (businessId: string) => void;
}

function markerAccent(marker: MarkerRenderModel): string {
  if (marker.tier === "primary") return "#f59e0b";
  if (marker.tier === "owned")   return "#3b82f6";
  if (marker.tier === "mega")    return "#f43f5e";
  if (marker.tier === "rare")    return "#a855f7";
  return "#708bfc";
}

export function MapMarkerOverlay({ markers, onSelect }: MapMarkerOverlayProps) {
  return (
    <div id="ff-ol">
      {markers
        .filter((m) => m.tier !== "hidden" && m.screen?.visible)
        .map((marker) => {
          const accent = markerAccent(marker);
          const scale =
            marker.tier === "primary" ? 1.18 :
            marker.tier === "mega"    ? 1.10 :
            marker.tier === "rare"    ? 1.05 :
            marker.tier === "owned"   ? 0.82 : 1;

          const pinClass = `ff-pin ${
            marker.tier === "primary" ? "prim" :
            marker.tier === "rare" || marker.tier === "mega" ? "rare" :
            marker.tier === "owned" ? "owned" : ""
          }`;

          return (
            <button
              key={marker.businessId}
              className={pinClass}
              onClick={() => onSelect(marker.businessId)}
              style={{
                left: marker.screen?.x,
                top: marker.screen?.y,
                transform: `translate(-50%,-100%) scale(${scale})`,
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
              }}
            >
              {/* Value chip */}
              <div style={{
                background:
                  marker.tier === "primary" ? "rgba(245,158,11,0.96)" :
                  marker.tier === "owned"   ? "rgba(22,42,90,0.94)"   :
                  marker.tier === "mega"    ? "rgba(120,25,40,0.94)"  :
                  "rgba(7,10,22,0.94)",
                border: `2px solid ${accent}`,
                borderRadius: "8px 8px 0 0",
                padding: "3px 10px",
                minWidth: 58,
                textAlign: "center",
                color: marker.tier === "primary" ? "#000" : "#fff",
                fontWeight: 900,
                fontSize: 13,
                fontFamily: "Inter, sans-serif",
                boxShadow: `0 0 14px ${accent}99`,
              }}>
                {marker.isOwned ? "✓" : "$"}{marker.coins}
              </div>

              {/* Name chip */}
              <div style={{
                background: `${accent}20`,
                border: `2px solid ${accent}`,
                borderTop: "none",
                borderRadius: "0 0 8px 8px",
                padding: "2px 10px 3px",
                minWidth: 58,
                textAlign: "center",
                color: "rgba(255,255,255,0.88)",
                fontWeight: 700,
                fontSize: 9,
                fontFamily: "Inter, sans-serif",
                maxWidth: 82,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}>
                {marker.isOwned ? "Owned" : marker.name.slice(0, 12)}
              </div>

              {/* Pointer tail */}
              <div style={{
                width: 0,
                height: 0,
                borderLeft: "7px solid transparent",
                borderRight: "7px solid transparent",
                borderTop: `7px solid ${accent}`,
                alignSelf: "center",
              }} />
            </button>
          );
        })}
    </div>
  );
}
