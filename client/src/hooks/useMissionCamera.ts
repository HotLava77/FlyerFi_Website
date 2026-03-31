/**
 * Phase 4 bonus — useMissionCamera
 * Drives cinematic camera movement on the gmp-map-3d element.
 * Drop-in ready. Add to ResidentMap3D when ready.
 */
import { useEffect, useRef } from "react";
import { Business } from "../game/types";

interface UseMissionCameraParams {
  map3d: any;
  target?: Business;
  status?: string;
}

export function useMissionCamera({ map3d, target, status }: UseMissionCameraParams) {
  const lastTargetRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!map3d || !target) return;

    const changedTarget = lastTargetRef.current !== target.id;
    lastTargetRef.current = target.id;

    if (changedTarget) {
      map3d.setAttribute("center",  `${target.lat},${target.lng},0`);
      map3d.setAttribute("range",   "520");
      map3d.setAttribute("tilt",    "58");
      map3d.setAttribute("heading", "18");
      return;
    }

    if (status === "eligibleToScan") {
      map3d.setAttribute("center",  `${target.lat},${target.lng},0`);
      map3d.setAttribute("range",   "320");
      map3d.setAttribute("tilt",    "68");
      map3d.setAttribute("heading", "12");
      return;
    }

    if (status === "arrived") {
      map3d.setAttribute("center", `${target.lat},${target.lng},0`);
      map3d.setAttribute("range",  "420");
      map3d.setAttribute("tilt",   "62");
      return;
    }

    if (status === "navigating") {
      map3d.setAttribute("range", "620");
      map3d.setAttribute("tilt",  "56");
    }
  }, [map3d, target, status]);
}
