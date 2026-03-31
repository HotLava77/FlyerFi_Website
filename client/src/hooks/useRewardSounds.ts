/**
 * Phase 4 bonus — useRewardSounds
 * Web Audio API sound hooks. Replace beeps with real audio files later.
 * Drop-in ready. Wire into RewardEffects when ready.
 */
import { useCallback, useRef } from "react";

type SoundKind = "tap" | "success" | "coins" | "setComplete" | "arrival";

export function useRewardSounds() {
  const ctxRef = useRef<AudioContext | null>(null);

  function getCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    return ctxRef.current;
  }

  const beep = useCallback(
    (freq: number, duration = 0.08, type: OscillatorType = "sine") => {
      const ctx = getCtx();
      if (!ctx) return;
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = 0.0001;
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    },
    []
  );

  const play = useCallback(
    (kind: SoundKind) => {
      switch (kind) {
        case "tap":
          beep(520, 0.04, "triangle");
          break;
        case "success":
          beep(780, 0.06, "sine");
          window.setTimeout(() => beep(1040, 0.08, "sine"), 60);
          break;
        case "coins":
          beep(900, 0.05, "triangle");
          window.setTimeout(() => beep(1200, 0.05, "triangle"), 35);
          window.setTimeout(() => beep(1500, 0.05, "triangle"), 70);
          break;
        case "setComplete":
          beep(523, 0.08, "sine");
          window.setTimeout(() => beep(659, 0.08, "sine"), 90);
          window.setTimeout(() => beep(784, 0.14, "sine"), 180);
          break;
        case "arrival":
          beep(640, 0.07, "triangle");
          break;
      }
    },
    [beep]
  );

  return { play };
}
