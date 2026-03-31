import React from "react";
import { MissionStatus } from "../../game/types";
import { MissionStatusPill } from "./MissionStatusPill";

export interface MissionCardModel {
  missionId: string;
  missionType: string;
  businessId: string;
  name: string;
  rewardTitle?: string;
  coins: number;
  bonusCoins?: number;
  distanceM?: number;
  setName: string;
  setColor: string;
  setProgressOwned: number;
  setProgressTotal: number;
  remainingCount: number;
  isSetFinisher: boolean;
  isOwned: boolean;
  motivation: string;
}

interface MissionCardProps {
  mission: MissionCardModel | null;
  status: MissionStatus;
  canScan: boolean;
  isDemo?: boolean;
  simulating?: boolean;
  onGoThere: () => void;
  onScanNow: () => void;
  onSimulateScan?: () => void;
}

function formatDistance(distanceM?: number): string {
  if (distanceM == null) return "?";
  if (distanceM < 1000) return `${Math.round(distanceM)}m`;
  return `${(distanceM / 1000).toFixed(1)}km`;
}

export function MissionCard({
  mission, status, canScan,
  isDemo = false, simulating = false,
  onGoThere, onScanNow, onSimulateScan,
}: MissionCardProps) {
  if (!mission) return null;

  const isRare = mission.missionType === "rare" || mission.missionType === "event";

  return (
    <div className="ff-card">
      <div
        className="ff-card-mission-lbl"
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        <span>Current Mission</span>
        <MissionStatusPill status={status} />
      </div>

      <div className="ff-card-r1">
        <span className="ff-card-coins">+{mission.coins}</span>
        <span style={{ fontSize: 26, lineHeight: 1 }}>🪙</span>
        <span className="ff-card-name">{mission.name}</span>
        {isRare         && <span className="ff-badge ff-badge-rare">HOT</span>}
        {mission.isOwned && <span className="ff-badge ff-badge-owned">✓ Owned</span>}
        {mission.isSetFinisher && <span className="ff-badge ff-badge-set">🏆 SET</span>}
      </div>

      <div className="ff-card-r2">
        <span>🎁</span>
        <span>{mission.rewardTitle || "Reward available"}</span>
        <span style={{ marginLeft: "auto" }}>{formatDistance(mission.distanceM)} away</span>
      </div>

      <div className="ff-card-r3">
        <span className="ff-card-reward">{mission.setName}</span>
        <span className="ff-card-dist">{mission.setProgressOwned}/{mission.setProgressTotal}</span>
      </div>

      <div className="ff-card-prog">
        {Array.from({ length: mission.setProgressTotal }, (_, i) => (
          <div
            key={i}
            className={i < mission.setProgressOwned ? "ff-card-prog-on" : "ff-card-prog-off"}
            style={i < mission.setProgressOwned ? { background: mission.setColor } : undefined}
          />
        ))}
      </div>

      <div className="ff-card-motiv">
        {canScan
          ? "You're in range. Scan the flyer now to claim your reward."
          : mission.motivation}
      </div>

      {isDemo ? (
        <button className="ff-go" onClick={onSimulateScan} disabled={simulating}>
          <span>{simulating ? "⏳" : "⚡"}</span>
          <span>{simulating ? "Scanning…" : "Simulate Scan"}</span>
        </button>
      ) : canScan ? (
        <button className="ff-go" onClick={onScanNow}
          style={{ background: "linear-gradient(180deg,#34d399,#059669)" }}>
          <span>📸</span>
          <span>Scan to Claim</span>
        </button>
      ) : (
        <button className="ff-go" onClick={onGoThere}>
          <span>→</span>
          <span>Go There</span>
        </button>
      )}
    </div>
  );
}
