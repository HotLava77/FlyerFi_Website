/**
 * fetchRuntimeGameData
 *
 * Called on app boot. Replaces the temporary buildSetsFromBusinesses() derivation.
 * Once /api/liveops/runtime exists, this is the only data fetch needed.
 *
 * Falls back to /api/businesses if runtime endpoint not yet available.
 */
import { buildRuntimeBusinesses, buildRuntimeEvents, buildRuntimeSets } from "../liveops/liveOpsEngine";
import { LiveOpsConfig } from "../liveops/adminTypes";
import { Business, GameEvent, GameSet } from "../game/types";

export interface RuntimeGameData {
  businesses: Business[];
  sets: GameSet[];
  events: GameEvent[];
}

/**
 * Primary: fetch from live-ops runtime endpoint.
 * Returns resolved Business[], GameSet[], GameEvent[] ready for the game reducer.
 */
export async function fetchRuntimeGameData(
  userPos?: { lat: number; lng: number }
): Promise<RuntimeGameData> {
  try {
    const url = userPos
      ? `/api/liveops/runtime?lat=${userPos.lat}&lng=${userPos.lng}`
      : `/api/liveops/runtime`;

    const res = await fetch(url);
    if (!res.ok) throw new Error(`Runtime fetch failed: ${res.status}`);

    const config: LiveOpsConfig = await res.json();

    return {
      businesses: buildRuntimeBusinesses(config),
      sets: buildRuntimeSets(config),
      events: buildRuntimeEvents(config),
    };
  } catch (err) {
    console.warn("[FlyerFi] Live-ops runtime fetch failed, falling back to /api/businesses", err);
    return fetchFallbackGameData(userPos);
  }
}

/**
 * Fallback: fetch from legacy /api/businesses endpoint.
 * Used while /api/liveops/runtime is being built.
 * Derives sets client-side (the temporary behaviour from Phase 2).
 */
async function fetchFallbackGameData(
  userPos?: { lat: number; lng: number }
): Promise<RuntimeGameData> {
  const bizUrl = userPos
    ? `/api/businesses?lat=${userPos.lat}&lng=${userPos.lng}&radius=50000`
    : `/api/businesses`;

  const [bizRes, eventsRes] = await Promise.all([
    fetch(bizUrl),
    fetch("/api/public/ff/events").catch(() => null),
  ]);

  const businesses: Business[] = bizRes.ok ? await bizRes.json() : [];
  const events: GameEvent[] = eventsRes?.ok ? await eventsRes.json() : [];
  const sets = buildSetsFromBusinesses(businesses);

  return { businesses, sets, events };
}

/** Temporary set derivation — remove once /api/liveops/runtime is live */
function buildSetsFromBusinesses(businesses: Business[]): GameSet[] {
  const grouped = new Map<string, Business[]>();
  for (const b of businesses) {
    const key = b.setId || String(b.category || "other");
    const g = grouped.get(key) ?? [];
    g.push(b);
    grouped.set(key, g);
  }
  const colors = ["#f59e0b", "#8b5cf6", "#10b981", "#3b82f6", "#ec4899", "#f43f5e"];
  return Array.from(grouped.entries()).map(([setId, members], i) => ({
    id: setId,
    name: `${capitalize(String(members[0]?.category || "Neighborhood"))} Set`,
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
