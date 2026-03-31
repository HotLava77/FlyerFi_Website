import { useEffect, useRef } from "react";

/**
 * Runs a RAF loop that calls the latest version of `callback` each frame.
 * Uses a ref so the callback can close over current state without restarting the loop.
 * Pauses automatically when `enabled` is false.
 */
export function useStableRaf(callback: () => void, enabled = true): void {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!enabled) return;

    let raf = 0;

    const loop = () => {
      cbRef.current();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled]);
}
