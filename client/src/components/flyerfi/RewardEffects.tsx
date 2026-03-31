import React, { useEffect, useMemo, useState } from "react";
import { RewardPhase } from "../../game/types";
import { getNextRewardPhase, rewardPhaseTimeline } from "../../game/rewardPhase";

interface RewardUIModel {
  phase: RewardPhase;
  businessName?: string;
  rewardTitle?: string;
  earnedCoins: number;
  didCompleteSet: boolean;
  setName?: string;
  setColor?: string;
  progressBefore: number;
  progressAfter: number;
  progressTotal: number;
  setBonusCoins?: number;
  rewardCode?: string;
  rewardExpiresAt?: string;
}

interface RewardEffectsProps {
  rewardUI: RewardUIModel | null;
  visible: boolean;
  onPhaseChange: (phase: RewardPhase) => void;
  onDone: () => void;
}

interface CoinParticle {
  id: number;
  tx: number;
  ty: number;
}

export function RewardEffects({
  rewardUI,
  visible,
  onPhaseChange,
  onDone,
}: RewardEffectsProps) {
  const [coins, setCoins] = useState<CoinParticle[]>([]);

  useEffect(() => {
    if (!visible || !rewardUI) return;
    if (rewardUI.phase === "idle" || rewardUI.phase === "done") return;

    const duration = rewardPhaseTimeline[rewardUI.phase];
    const id = window.setTimeout(() => {
      const next = getNextRewardPhase(rewardUI.phase, rewardUI.didCompleteSet);
      onPhaseChange(next);
      if (next === "idle" || next === "done") {
        window.setTimeout(onDone, 250);
      }
    }, duration);

    return () => window.clearTimeout(id);
  }, [visible, rewardUI, onPhaseChange, onDone]);

  useEffect(() => {
    if (!visible || !rewardUI) return;

    if (rewardUI.phase === "coinBurst") {
      setCoins(
        Array.from({ length: 20 }, (_, i) => ({
          id: i,
          tx: (Math.random() - 0.5) * 280,
          ty: -80 - Math.random() * 180,
        }))
      );

      const t = window.setTimeout(() => setCoins([]), 1000);
      return () => window.clearTimeout(t);
    }
  }, [visible, rewardUI]);

  const showFlash = visible && rewardUI?.phase === "successHit";
  const showCoinBurst = visible && rewardUI?.phase === "coinBurst";
  const showRewardCard =
    visible &&
    rewardUI &&
    (rewardUI.phase === "rewardCard" ||
      rewardUI.phase === "progressUpdate" ||
      rewardUI.phase === "setComplete");

  const showSetComplete = visible && rewardUI?.phase === "setComplete";

  const progressBars = useMemo(() => {
    if (!rewardUI) return [];
    return Array.from(
      { length: rewardUI.progressTotal },
      (_, i) => i < rewardUI.progressAfter
    );
  }, [rewardUI]);

  if (!visible || !rewardUI) return null;

  return (
    <>
      {showFlash && <div className="ff-flash" />}

      {showCoinBurst &&
        coins.map((coin) => (
          <div
            key={coin.id}
            className="ff-coin-p"
            style={{
              left: window.innerWidth / 2,
              top: window.innerHeight / 2,
              ["--tx" as any]: `${coin.tx}px`,
              ["--ty" as any]: `${coin.ty}px`,
              animationDelay: `${coin.id * 0.028}s`,
            }}
          >
            🪙
          </div>
        ))}

      {showCoinBurst && (
        <div className="ff-earned-pop">+{rewardUI.earnedCoins} 🪙</div>
      )}

      {showRewardCard && (
        <div className="ff-result-ol" style={{ zIndex: 520 }}>
          <div className="ff-result-card">
            <div className="ff-result-icon">
              {rewardUI.didCompleteSet ? "🏆" : "🎉"}
            </div>
            <div className="ff-result-title" style={{ color: "#10b981" }}>
              {rewardUI.rewardTitle || "Reward Unlocked!"}
            </div>
            <div className="ff-result-sub">
              {rewardUI.businessName
                ? `Claimed at ${rewardUI.businessName}`
                : "Success"}
            </div>

            <div className="ff-result-coin">🪙 +{rewardUI.earnedCoins} coins</div>

            <div
              style={{
                fontSize: 12,
                color: "rgba(255,255,255,0.45)",
                marginBottom: 6,
              }}
            >
              {rewardUI.setName} Progress
            </div>

            <div className="ff-card-prog" style={{ marginBottom: 14 }}>
              {progressBars.map((on, i) => (
                <div
                  key={i}
                  className={on ? "ff-card-prog-on" : "ff-card-prog-off"}
                  style={
                    on && rewardUI.setColor
                      ? { background: rewardUI.setColor }
                      : undefined
                  }
                />
              ))}
            </div>

            {rewardUI.rewardCode && (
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
                <div className="ff-reward-code">{rewardUI.rewardCode}</div>
              </>
            )}
          </div>
        </div>
      )}

      {showSetComplete && (
        <div className="ff-win">
          <div className="ff-win-card">
            <div className="ff-win-trophy">🏆</div>
            <div className="ff-win-title">SET COMPLETE!</div>
            <div className="ff-win-sub">{rewardUI.setName}</div>
            <div className="ff-win-bonus">
              <div className="ff-win-bonus-lbl">Bonus Reward Unlocked</div>
              <div className="ff-win-bonus-amt">
                +{rewardUI.setBonusCoins ?? 0} 🪙
              </div>
            </div>
            <div className="ff-win-dismiss">Amazing — next mission loading</div>
          </div>
        </div>
      )}
    </>
  );
}
