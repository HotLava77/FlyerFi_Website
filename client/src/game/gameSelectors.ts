import {
  Business,
  GameSet,
  GameState,
  MarkerViewModel,
  MissionProgress,
} from "./types";
import {
  buildMarkerViewModel,
  buildMissionProgress,
  getActiveEvents,
  getBusinessById,
  getSetById,
} from "./gameUtils";

export function selectBusinesses(state: GameState): Business[] {
  return state.data.businesses;
}

export function selectSets(state: GameState): GameSet[] {
  return state.data.sets;
}

export function selectActiveEvents(state: GameState) {
  return getActiveEvents(state.data.events);
}

export function selectMissionBusiness(state: GameState): Business | undefined {
  return getBusinessById(state.data.businesses, state.mission?.targetBusinessId);
}

export function selectSelectedBusiness(state: GameState): Business | undefined {
  return getBusinessById(state.data.businesses, state.ui.selectedBusinessId);
}

export function selectMissionSet(state: GameState): GameSet | undefined {
  return getSetById(state.data.sets, state.mission?.setId);
}

export function selectMissionProgress(state: GameState): MissionProgress | null {
  const set = selectMissionSet(state);
  if (!set) return null;
  return buildMissionProgress(set, state.player);
}

export function selectMarkers(state: GameState): Record<string, MarkerViewModel> {
  const activeEvents = selectActiveEvents(state);
  const map: Record<string, MarkerViewModel> = {};

  for (const business of state.data.businesses) {
    map[business.id] = buildMarkerViewModel({
      business,
      mission: state.mission,
      player: state.player,
      activeEvents,
      activeCategory: state.ui.activeCategory,
    });
  }

  return map;
}

export function selectMissionPanelModel(state: GameState) {
  const business = selectMissionBusiness(state);
  const set = selectMissionSet(state);
  const progress = selectMissionProgress(state);

  if (!business || !set || !progress || !state.mission) return null;

  const remaining = Math.max(progress.total - progress.ownedCount, 0);

  let motivation = `Visit this location to claim your reward.`;

  if (progress.ownedCount === progress.total - 1) {
    motivation = `Visit this location to complete your set and unlock +${set.bonus.coins} bonus coins.`;
  } else if (business.rarity === "rare" || business.rarity === "mega") {
    motivation = `Rare target — higher value, faster payoff.`;
  }

  return {
    missionId: state.mission.id,
    missionType: state.mission.type,
    businessId: business.id,
    name: business.name,
    rewardTitle: business.reward.title,
    coins: state.mission.rewardPreview.coins,
    bonusCoins: state.mission.rewardPreview.bonusCoins,
    distanceM: state.mission.distanceM ?? business.distanceM,
    setName: set.name,
    setColor: set.color,
    setProgressOwned: progress.ownedCount,
    setProgressTotal: progress.total,
    remainingCount: remaining,
    isSetFinisher: progress.ownedCount === progress.total - 1,
    isOwned: state.player.ownedBusinessIds.includes(business.id),
    motivation,
  };
}

export function selectRewardUIModel(state: GameState) {
  const rewardUI = state.ui.rewardUI;
  if (!rewardUI.visible || !rewardUI.resolution) return null;

  const resolution = rewardUI.resolution;
  const business = getBusinessById(state.data.businesses, resolution.businessId);
  const set = getSetById(state.data.sets, resolution.setId);

  return {
    phase: rewardUI.phase,
    businessName: business?.name,
    rewardTitle: resolution.reward?.title,
    earnedCoins: resolution.earnedCoins,
    didCompleteSet: resolution.didCompleteSet,
    setName: set?.name,
    setColor: set?.color,
    progressBefore: resolution.progressBefore,
    progressAfter: resolution.progressAfter,
    progressTotal: resolution.progressTotal,
    setBonusCoins: resolution.setBonusCoins,
    rewardCode: resolution.reward?.code,
    rewardExpiresAt: resolution.reward?.expiresAt,
  };
}

/* ─── Phase 3: Route + Proximity selectors ───────────────────────────────── */
import { MarkerRenderModel, MissionStatus } from "./types";

export function selectMissionStatusLabel(state: GameState): string {
  switch (state.route.status) {
    case "navigating":     return "En Route";
    case "arrived":        return "Arrived";
    case "eligibleToScan": return "Scan Now";
    case "claimed":        return "Claimed";
    default:               return "Current Mission";
  }
}

export function selectMarkerRenderModels(state: GameState): MarkerRenderModel[] {
  const activeEvents = getActiveEvents(state.data.events);

  return state.data.businesses.map((business) => {
    const base = buildMarkerViewModel({
      business,
      mission: state.mission,
      player: state.player,
      activeEvents,
      activeCategory: state.ui.activeCategory,
    });

    // Boost primary tier when scan-eligible
    const tier =
      state.route.status === "eligibleToScan" && base.isTarget
        ? "primary"
        : base.tier;

    return {
      ...base,
      tier,
      lat: business.lat,
      lng: business.lng,
      name: business.name,
      category: String(business.category),
      coins: business.coins,
      rewardTitle: business.reward.title,
      rarity: business.rarity,
    };
  });
}

export function selectMissionPanelExtended(state: GameState) {
  const target = getBusinessById(state.data.businesses, state.mission?.targetBusinessId);
  if (!target || !state.mission) return null;

  return {
    missionId: state.mission.id,
    missionType: state.mission.type,
    status: state.route.status,
    businessId: target.id,
    name: target.name,
    rewardTitle: target.reward.title,
    coins: state.mission.rewardPreview.coins,
    bonusCoins: state.mission.rewardPreview.bonusCoins,
    distanceM: state.proximity.distanceM ?? state.mission.distanceM ?? target.distanceM,
    canScan: state.proximity.canScan,
    withinArrivalWindow: state.proximity.withinArrivalWindow,
  };
}
