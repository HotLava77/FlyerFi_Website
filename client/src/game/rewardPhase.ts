import { RewardPhase } from "./types";

export function getNextRewardPhase(
  current: RewardPhase,
  didCompleteSet: boolean
): RewardPhase {
  switch (current) {
    case "successHit":
      return "coinBurst";
    case "coinBurst":
      return "rewardCard";
    case "rewardCard":
      return "progressUpdate";
    case "progressUpdate":
      return didCompleteSet ? "setComplete" : "done";
    case "setComplete":
      return "done";
    case "done":
    case "idle":
    default:
      return "idle";
  }
}

export const rewardPhaseTimeline: Record<string, number> = {
  successHit: 150,
  coinBurst: 700,
  rewardCard: 500,
  progressUpdate: 600,
  setComplete: 1200,
};
