import React from "react";

interface RewardResultModalProps {
  open: boolean;
  success: boolean;
  title: string;
  message: string;
  rewardCode?: string;
  earnedCoins?: number;
  onClose: () => void;
}

export function RewardResultModal({
  open,
  success,
  title,
  message,
  rewardCode,
  earnedCoins,
  onClose,
}: RewardResultModalProps) {
  if (!open) return null;

  return (
    <div className="ff-result-ol">
      <div
        className="ff-result-card"
        style={{
          border: success
            ? "1px solid rgba(16,185,129,0.28)"
            : "1px solid rgba(244,63,94,0.28)",
        }}
      >
        <div className="ff-result-icon">{success ? "🎉" : "❌"}</div>
        <div
          className="ff-result-title"
          style={{ color: success ? "#10b981" : "#f43f5e" }}
        >
          {title}
        </div>
        <div className="ff-result-sub">{message}</div>

        {success && earnedCoins != null && (
          <div className="ff-result-coin">🪙 +{earnedCoins} coins</div>
        )}

        {rewardCode && (
          <>
            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                marginBottom: 6,
              }}
            >
              Reward code
            </div>
            <div className="ff-reward-code">{rewardCode}</div>
          </>
        )}

        <button className="ff-result-ok" onClick={onClose}>
          {success ? "Awesome!" : "Got it"}
        </button>
      </div>
    </div>
  );
}
