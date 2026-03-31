import {
  Business,
  CategoryKey,
  GameEvent,
  GameSet,
  MarkerTier,
  Mission,
  MissionProgress,
  MissionType,
  PlayerState,
  Reward,
  RewardResolution,
} from "./types";

export function nowIso(): string {
  return new Date().toISOString();
}

export function isEventActive(event: GameEvent, now: Date = new Date()): boolean {
  const start = new Date(event.startAt).getTime();
  const end = new Date(event.endAt).getTime();
  const t = now.getTime();
  return t >= start && t <= end;
}

export function getActiveEvents(events: GameEvent[], now: Date = new Date()): GameEvent[] {
  return events.filter((e) => e.active !== false && isEventActive(e, now));
}

export function getBusinessById(businesses: Business[], businessId?: string): Business | undefined {
  if (!businessId) return undefined;
  return businesses.find((b) => b.id === businessId);
}

export function getSetById(sets: GameSet[], setId?: string): GameSet | undefined {
  if (!setId) return undefined;
  return sets.find((s) => s.id === setId);
}

export function getSetBusinesses(businesses: Business[], set: GameSet): Business[] {
  const ids = new Set(set.businessIds);
  return businesses.filter((b) => ids.has(b.id));
}

export function isOwned(player: PlayerState, businessId: string): boolean {
  return player.ownedBusinessIds.includes(businessId);
}

export function getOwnedCountInSet(set: GameSet, player: PlayerState): number {
  const owned = new Set(player.ownedBusinessIds);
  return set.businessIds.filter((id) => owned.has(id)).length;
}

export function getRemainingBusinessIdsInSet(set: GameSet, player: PlayerState): string[] {
  const owned = new Set(player.ownedBusinessIds);
  return set.businessIds.filter((id) => !owned.has(id));
}

export function buildMissionProgress(set: GameSet, player: PlayerState): MissionProgress {
  const ownedCount = getOwnedCountInSet(set, player);
  const total = set.size || set.businessIds.length;
  const remainingBusinessIds = getRemainingBusinessIdsInSet(set, player);

  return {
    setId: set.id,
    ownedCount,
    total,
    remainingBusinessIds,
    isComplete: ownedCount >= total,
  };
}

export function getBusinessDistanceM(business: Business): number {
  return business.distanceM ?? Number.MAX_SAFE_INTEGER;
}

export function sortByDistance(businesses: Business[]): Business[] {
  return [...businesses].sort((a, b) => getBusinessDistanceM(a) - getBusinessDistanceM(b));
}

export function isBusinessInCategory(business: Business, category?: CategoryKey): boolean {
  if (!category) return true;
  return String(business.category).toLowerCase() === String(category).toLowerCase();
}

export function getHotEventBonusCoins(business: Business, activeEvents: GameEvent[]): number {
  let bonus = 0;

  for (const event of activeEvents) {
    if (event.type === "flash_drop" && event.config.businessIds.includes(business.id)) {
      bonus += event.config.bonusCoins;
    }

    if (event.type === "set_bonus" && event.config.setIds.includes(business.setId)) {
      bonus += event.config.bonusCoins;
    }
  }

  return bonus;
}

export function getCoinMultiplier(business: Business, activeEvents: GameEvent[]): number {
  let multiplier = 1;

  for (const event of activeEvents) {
    if (event.type !== "coin_multiplier") continue;

    const byBusiness = event.config.businessIds?.includes(business.id) ?? false;

    const byCategory =
      event.config.categoryKeys?.some(
        (c) => c.toLowerCase() === String(business.category).toLowerCase()
      ) ?? false;

    const applies =
      (!event.config.businessIds?.length && !event.config.categoryKeys?.length) ||
      byBusiness ||
      byCategory;

    if (applies) {
      multiplier *= event.config.multiplier;
    }
  }

  return multiplier;
}

export function resolveMysteryReward(
  business: Business,
  activeEvents: GameEvent[]
): { extraCoins: number; upgradedReward?: Reward } {
  let extraCoins = 0;
  let upgradedReward: Reward | undefined;

  for (const event of activeEvents) {
    if (event.type !== "mystery") continue;

    const applies =
      !event.config.categoryKeys?.length ||
      event.config.categoryKeys.some(
        (c) => c.toLowerCase() === String(business.category).toLowerCase()
      );

    if (!applies) continue;

    const min = event.config.bonusCoinsMin ?? 0;
    const max = event.config.bonusCoinsMax ?? 0;
    if (max > min) {
      extraCoins += Math.floor(Math.random() * (max - min + 1)) + min;
    } else {
      extraCoins += min;
    }

    const chance = event.config.upgradeChance ?? 0;
    if (Math.random() < chance) {
      upgradedReward = {
        ...business.reward,
        title: `Mystery Upgrade: ${business.reward.title}`,
      };
    }
  }

  return { extraCoins, upgradedReward };
}

export function computeScanResolution(params: {
  business: Business;
  set: GameSet;
  player: PlayerState;
  activeEvents: GameEvent[];
}): RewardResolution {
  const { business, set, player, activeEvents } = params;

  const progressBefore = getOwnedCountInSet(set, player);

  const multiplier = getCoinMultiplier(business, activeEvents);
  const hotBonus = getHotEventBonusCoins(business, activeEvents);
  const mystery = resolveMysteryReward(business, activeEvents);

  const earnedCoins =
    Math.round(business.coins * multiplier) + hotBonus + mystery.extraCoins;
  const progressAfter = Math.min(
    progressBefore + 1,
    set.size || set.businessIds.length
  );
  const didCompleteSet = progressAfter >= (set.size || set.businessIds.length);

  return {
    businessId: business.id,
    setId: set.id,
    earnedCoins,
    reward: mystery.upgradedReward ?? business.reward,
    progressBefore,
    progressAfter,
    progressTotal: set.size || set.businessIds.length,
    didCompleteSet,
    setBonusCoins: didCompleteSet ? set.bonus.coins : undefined,
    setBonusReward: didCompleteSet ? set.bonus.reward : undefined,
  };
}

export function getIncompleteSets(sets: GameSet[], player: PlayerState): GameSet[] {
  const completed = new Set(player.completedSetIds);
  return sets.filter((s) => s.active !== false && !completed.has(s.id));
}

export function getSetPriorityScore(params: {
  set: GameSet;
  businesses: Business[];
  player: PlayerState;
  activeEvents: GameEvent[];
}): number {
  const { set, businesses, player, activeEvents } = params;

  const progress = getOwnedCountInSet(set, player);
  const remainingIds = getRemainingBusinessIdsInSet(set, player);

  const remainingBusinesses = businesses.filter((b) => remainingIds.includes(b.id));
  const nearest = sortByDistance(remainingBusinesses)[0];
  const nearestDistance = nearest?.distanceM ?? 99999;

  const setBonusBoost = activeEvents.some(
    (e) => e.type === "set_bonus" && e.config.setIds.includes(set.id)
  )
    ? 40
    : 0;

  const finisherBoost =
    progress === (set.size || set.businessIds.length) - 1 ? 100 : 0;

  const distanceScore = Math.max(0, 50 - nearestDistance / 100);

  return progress * 30 + finisherBoost + setBonusBoost + distanceScore;
}

export function createMission(params: {
  businesses: Business[];
  sets: GameSet[];
  player: PlayerState;
  events: GameEvent[];
  activeCategory?: CategoryKey;
}): Mission | null {
  const { businesses, sets, player, events, activeCategory } = params;

  const activeEvents = getActiveEvents(events);
  const activeBusinesses = businesses.filter((b) => b.active !== false);

  const filteredBusinesses = activeCategory
    ? activeBusinesses.filter((b) => isBusinessInCategory(b, activeCategory))
    : activeBusinesses;

  if (!filteredBusinesses.length) return null;

  const incompleteSets = getIncompleteSets(sets, player)
    .filter((set) => {
      const setBiz = filteredBusinesses.filter((b) => b.setId === set.id);
      return setBiz.length > 0;
    })
    .sort((a, b) => {
      const aScore = getSetPriorityScore({
        set: a,
        businesses: filteredBusinesses,
        player,
        activeEvents,
      });
      const bScore = getSetPriorityScore({
        set: b,
        businesses: filteredBusinesses,
        player,
        activeEvents,
      });
      return bScore - aScore;
    });

  const chosenSet = incompleteSets[0];
  if (!chosenSet) return null;

  const remainingIds = new Set(getRemainingBusinessIdsInSet(chosenSet, player));
  let candidateBusinesses = filteredBusinesses.filter((b) => remainingIds.has(b.id));
  if (!candidateBusinesses.length) return null;

  const target = sortByDistance(candidateBusinesses).sort((a, b) => {
    const aHot = getHotEventBonusCoins(a, activeEvents);
    const bHot = getHotEventBonusCoins(b, activeEvents);

    const aScore =
      aHot * 10 +
      (a.rarity === "mega" ? 30 : a.rarity === "rare" ? 15 : 0) -
      getBusinessDistanceM(a) / 100;

    const bScore =
      bHot * 10 +
      (b.rarity === "mega" ? 30 : b.rarity === "rare" ? 15 : 0) -
      getBusinessDistanceM(b) / 100;

    return bScore - aScore;
  })[0];

  if (!target) return null;

  const progress = getOwnedCountInSet(chosenSet, player);
  const isSetFinisher =
    progress === (chosenSet.size || chosenSet.businessIds.length) - 1;

  const hotBonus = getHotEventBonusCoins(target, activeEvents);
  const multiplier = getCoinMultiplier(target, activeEvents);

  const type: MissionType =
    hotBonus > 0
      ? "event"
      : target.rarity === "rare" || target.rarity === "mega"
      ? "rare"
      : isSetFinisher
      ? "set_finisher"
      : "standard";

  return {
    id: `mission_${Date.now()}_${target.id}`,
    type,
    targetBusinessId: target.id,
    setId: chosenSet.id,
    rewardPreview: {
      coins: Math.round(target.coins * multiplier) + hotBonus,
      bonusCoins: isSetFinisher ? chosenSet.bonus.coins : undefined,
      rewardTitle: target.reward.title,
    },
    distanceM: target.distanceM,
    isActive: true,
  };
}

export function buildMarkerViewModel(params: {
  business: Business;
  mission: Mission | null;
  player: PlayerState;
  activeEvents: GameEvent[];
  activeCategory?: CategoryKey;
}): {
  businessId: string;
  tier: MarkerTier;
  isOwned: boolean;
  isTarget: boolean;
  isInMissionSet: boolean;
  isEventHot: boolean;
  distanceM?: number;
} {
  const { business, mission, player, activeEvents, activeCategory } = params;

  const owned = isOwned(player, business.id);
  const isTarget = mission?.targetBusinessId === business.id;
  const isInMissionSet = mission?.setId === business.setId;
  const isEventHot = getHotEventBonusCoins(business, activeEvents) > 0;

  const categoryBlocked =
    activeCategory && !isBusinessInCategory(business, activeCategory);

  let tier: MarkerTier = "secondary";

  if (categoryBlocked) tier = "hidden";
  else if (owned) tier = "owned";
  else if (isTarget) tier = "primary";
  else if (business.rarity === "mega") tier = "mega";
  else if (business.rarity === "rare" || isEventHot) tier = "rare";

  return {
    businessId: business.id,
    tier,
    isOwned: owned,
    isTarget,
    isInMissionSet,
    isEventHot,
    distanceM: business.distanceM,
  };
}

/* ─── Phase 3: Distance + Proximity ──────────────────────────────────────── */

export function toRad(value: number): number {
  return (value * Math.PI) / 180;
}

export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

import { ProximityState } from "./types";

export function computeProximityState(params: {
  userPosition?: { lat: number; lng: number };
  targetBusiness?: Business;
  arrivalBufferM?: number;
  scanBufferM?: number;
}): ProximityState {
  const { userPosition, targetBusiness, arrivalBufferM = 75, scanBufferM = 0 } = params;

  if (!userPosition || !targetBusiness) {
    return {
      businessId: targetBusiness?.id,
      withinRadius: false,
      withinArrivalWindow: false,
      canScan: false,
    };
  }

  const distanceM = distanceMeters(userPosition, {
    lat: targetBusiness.lat,
    lng: targetBusiness.lng,
  });

  const scanRadius = targetBusiness.proxRadiusM + scanBufferM;
  const arrivalRadius = Math.max(scanRadius, arrivalBufferM);

  return {
    businessId: targetBusiness.id,
    distanceM,
    withinRadius: distanceM <= scanRadius,
    withinArrivalWindow: distanceM <= arrivalRadius,
    canScan: distanceM <= scanRadius,
  };
}
