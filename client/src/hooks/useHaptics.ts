/**
 * Phase 4 bonus — useHaptics
 * Drop-in ready. Wire into RewardEffects and ResidentMap3D when ready.
 * No dependencies, no state, pure navigator.vibrate calls.
 */
export function useHaptics() {
  function vibrate(pattern: number | number[]) {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  }

  return {
    tap:         () => vibrate(10),
    success:     () => vibrate([20, 50, 20]),
    arrival:     () => vibrate([30, 40, 30]),
    setComplete: () => vibrate([60, 80, 60, 80, 120]),
  };
}
