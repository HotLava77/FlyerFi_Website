import { useEffect, useState } from "react";
import { fetchRuntimeGameData } from "../services/runtimeApi";
import { Business, GameEvent, GameSet } from "../game/types";
import { log } from "../services/logger";
import { track } from "../services/analytics";

export interface RuntimeGameDataState {
  businesses: Business[];
  sets: GameSet[];
  events: GameEvent[];
  loading: boolean;
  error: string;
}

/**
 * Loads game data from the live-ops runtime endpoint (with fallback).
 * Handles cancellation on unmount — no stale state updates.
 */
export function useRuntimeGameData(
  userPos?: { lat: number; lng: number }
): RuntimeGameDataState {
  const [state, setState] = useState<RuntimeGameDataState>({
    businesses: [],
    sets: [],
    events: [],
    loading: true,
    error: "",
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState((s) => ({ ...s, loading: true, error: "" }));

      try {
        const data = await fetchRuntimeGameData(userPos);
        if (cancelled) return;

        setState({
          businesses: data.businesses,
          sets: data.sets,
          events: data.events,
          loading: false,
          error: "",
        });

        track("app_bootstrap", {
          businessCount: data.businesses.length,
          setCount: data.sets.length,
          eventCount: data.events.length,
        });
      } catch (err) {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Unknown error";
        log("error", "runtime_load_failed", { error: message });
        track("runtime_load_failed", { error: message });
        setState((s) => ({ ...s, loading: false, error: "Failed to load game data." }));
      }
    }

    load();
    return () => { cancelled = true; };
  }, [userPos?.lat, userPos?.lng]);

  return state;
}
