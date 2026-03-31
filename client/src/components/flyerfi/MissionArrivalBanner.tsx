import React from "react";
import { MissionStatus } from "../../game/types";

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
