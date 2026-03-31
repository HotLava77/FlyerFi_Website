import { retry } from "./retry";
import { log } from "./logger";
import { LiveOpsConfig } from "../liveops/adminTypes";
import {
  buildRuntimeBusinesses,
  buildRuntimeEvents,
  buildRuntimeSets,
} from "../liveops/liveOpsEngine";
import { Business, GameEvent, GameSet } from "../game/types";

export interface RuntimeGameData {
  businesses: Business[];
  sets: GameSet[];
  events: GameEvent[];
}

/**
 * Primary: fetch from /api/liveops/runtime with retry + exponential backoff.
 * Falls back to /api/businesses if the live-ops endpoint doesn't exist yet.
 */
export async function fetchRuntimeGameData(
  userPos?: { lat: number; lng: number }
): Promise<RuntimeGameData> {
  try {
    const config = await retry(async () => {
      const url = userPos
        ? `/api/liveops/runtime?lat=${userPos.lat}&lng=${userPos.lng}`
        : `/api/liveops/runtime`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Runtime fetch failed: ${res.status}`);
      return (await res.json()) as LiveOpsConfig;
    }, { retries: 2, delayMs: 400, backoff: 2 });

    return {
      businesses: buildRuntimeBusinesses(config),
      sets: buildRuntimeSets(config),
      events: buildRuntimeEvents(config),
    };
  } catch (err) {
    log("warn", "runtime_endpoint_unavailable_using_fallback", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return fetchFallbackData(userPos);
  }
}

/** Fallback: legacy /api/businesses while /api/liveops/runtime is being built */
async function fetchFallbackData(
  userPos?: { lat: number; lng: number }
): Promise<RuntimeGameData> {
  const bizUrl = userPos
    ? `/api/businesses?lat=${userPos.lat}&lng=${userPos.lng}&radius=50000`
    : `/api/businesses`;

  const [bizRes, eventsRes] = await Promise.all([
    retry(() => fetch(bizUrl).then((r) => { if (!r.ok) throw new Error(r.status.toString()); return r; })),
    fetch("/api/public/ff/events").catch(() => null),
  ]);

  const businesses: Business[] = await bizRes.json();
  const events: GameEvent[]    = eventsRes?.ok ? await eventsRes.json() : [];
  const sets                   = buildSetsFromBusinesses(businesses);

  return { businesses, sets, events };
}

function buildSetsFromBusinesses(businesses: Business[]): GameSet[] {
  const grouped = new Map<string, Business[]>();
  for (const b of businesses) {
    const key = (b as any).setId || String(b.category || "other");
    const g = grouped.get(key) ?? [];
    g.push(b);
    grouped.set(key, g);
  }
  const colors = ["#f59e0b","#8b5cf6","#10b981","#3b82f6","#ec4899","#f43f5e"];
  return Array.from(grouped.entries()).map(([setId, members], i) => ({
    id: setId,
    name: `${capitalize(String((members[0] as any)?.category || "Neighborhood"))} Set`,
    color: colors[i % colors.length],
    businessIds: members.map((b) => b.id),
    size: members.length,
    bonus: { coins: Math.max(25, members.length * 10) },
    active: true,
  }));
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
