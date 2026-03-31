import { useMemo, useRef, useState } from "react";
import { MarkerRenderModel } from "../game/types";
import { useStableRaf } from "./useStableRaf";
import { useVisibilityState } from "./useVisibilityState";

function shallowEqualScreens(a: MarkerRenderModel[], b: MarkerRenderModel[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const sa = a[i].screen, sb = b[i].screen;
    if (a[i].businessId !== b[i].businessId) return false;
    if (!!sa !== !!sb) return false;
    if (!sa || !sb) continue;
    if (Math.abs(sa.x - sb.x) > 1 || Math.abs(sa.y - sb.y) > 1 || sa.visible !== sb.visible) return false;
  }
  return true;
}

export function useMarkerProjection({ map3d, markers }: { map3d: any; markers: MarkerRenderModel[] }): MarkerRenderModel[] {
  const [projected, setProjected] = useState<MarkerRenderModel[]>(markers);
  const lastRef = useRef<MarkerRenderModel[]>(markers);
  const isVisible = useVisibilityState();

  useStableRaf(() => {
    if (!map3d || !isVisible) return;
    const parts = (map3d.getAttribute("center") || "").split(",").map(Number);
    const clat = parts[0] || 0, clng = parts[1] || 0;
    const range = parseFloat(map3d.getAttribute("range") || "700");
    const t = parseFloat(map3d.getAttribute("tilt") || "67.5") * Math.PI / 180;
    const h = parseFloat(map3d.getAttribute("heading") || "0") * Math.PI / 180;
    const camE = -range*Math.sin(t)*Math.sin(h), camN = -range*Math.sin(t)*Math.cos(h), camU = range*Math.cos(t);
    const fwdE = -camE/range, fwdN = -camN/range, fwdU = -camU/range;
    const rLen = Math.sqrt(fwdN*fwdN + fwdE*fwdE) || 1;
    const rE = fwdN/rLen, rN = -fwdE/rLen;
    const uE = rN*fwdU, uN = -rE*fwdU, uU = rE*fwdN - rN*fwdE;
    const W = window.innerWidth, H = window.innerHeight;
    const fov = Math.tan((45*Math.PI/180)/2);
    const next = markers.map((marker) => {
      const dE = (marker.lng - clng)*111320*Math.cos(clat*Math.PI/180), dN = (marker.lat - clat)*110540;
      const vE = dE-camE, vN = dN-camN, vU = -camU;
      const right = vE*rE+vN*rN, up = vE*uE+vN*uN+vU*uU, depth = vE*fwdE+vN*fwdN+vU*fwdU;
      if (depth <= 0) return { ...marker, screen: { x: 0, y: 0, visible: false } };
      return { ...marker, screen: { x: ((right/depth/fov/(W/H))+1)*0.5*W, y: (1-up/depth/fov)*0.5*H, visible: true } };
    });
    if (!shallowEqualScreens(lastRef.current, next)) { lastRef.current = next; setProjected(next); }
  }, Boolean(map3d && isVisible));

  return useMemo(() => projected, [projected]);
}
