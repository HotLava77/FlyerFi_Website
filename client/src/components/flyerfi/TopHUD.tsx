import React from "react";
import { GameEvent } from "../../game/types";

interface TopHUDProps {
  balance: number;
  setProgressText: string;
  missionCoins?: number;
  missionName?: string;
  activeEvents: GameEvent[];
  qaMode?: boolean;
  onOpen2D?: () => void;
}

function fmtCoins(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

function eventBadge(event: GameEvent): { icon: string; color: string } {
  switch (event.type) {
    case "coin_multiplier":
      return { icon: "⚡", color: "#f59e0b" };
    case "flash_drop":
      return { icon: "🔥", color: "#ef4444" };
    case "set_bonus":
      return { icon: "🏆", color: "#8b5cf6" };
    case "mystery":
      return { icon: "🎲", color: "#ec4899" };
    case "streak":
      return { icon: "📈", color: "#10b981" };
    default:
      return { icon: "🎁", color: "#60a5fa" };
  }
}

export function TopHUD({
  balance,
  setProgressText,
  missionCoins,
  missionName,
  activeEvents,
  qaMode,
  onOpen2D,
}: TopHUDProps) {
  return (
    <div className="ff-hud">
      <div className="ff-hud-row">
        <div className="ff-drop">
          <span style={{ fontSize: 18, lineHeight: 1 }}>🪙</span>
          <div>
            <div className="ff-drop-val">
              {missionCoins != null ? `${missionCoins} DROP` : "HUNT MODE"}
            </div>
            <div className="ff-drop-sub">
              {missionName ?? "Find your next target"}
            </div>
          </div>
        </div>

        <div className="ff-bal">
          <div className="ff-bal-lbl">Balance</div>
          <div className="ff-bal-val">{fmtCoins(balance)} 🪙</div>
        </div>

        <div className="ff-set-hud">
          <div className="ff-set-lbl">Set</div>
          <div className="ff-set-val">{setProgressText}</div>
        </div>

        {qaMode && <span className="ff-qa-tag">QA</span>}
      </div>

      <div className="ff-event-bar">
        {activeEvents.map((event) => {
          const badge = eventBadge(event);
          return (
            <div
              key={event.id}
              className="ff-ev-pill"
              style={{
                background: `${badge.color}18`,
                color: badge.color,
                border: `1px solid ${badge.color}33`,
              }}
            >
              {badge.icon} {event.title}
            </div>
          );
        })}

        {onOpen2D && (
          <button className="ff-2d-btn" onClick={onOpen2D}>
            ← 2D Map
          </button>
        )}
      </div>
    </div>
  );
}
