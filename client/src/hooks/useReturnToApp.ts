/**
 * Phase 4 bonus — useReturnToApp
 * Detects when player returns from Google Maps and recomputes mission.
 * Drop-in ready. Add to ResidentMap3D when ready.
 */
import { useEffect, useRef } from "react";

interface UseReturnToAppParams {
  onReturn: () => void;
}

export function useReturnToApp({ onReturn }: UseReturnToAppParams) {
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    function onVisibilityChange() {
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (hiddenAtRef.current) {
        const elapsed = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (elapsed > 1500) onReturn();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, [onReturn]);
}
