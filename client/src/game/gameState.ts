import {
  AppUIState,
  GameAction,
  GameState,
  PlayerState,
  ProximityState,
  RouteState,
} from "./types";
import {
  computeScanResolution,
  createMission,
  getActiveEvents,
  getBusinessById,
  getSetById,
  nowIso,
} from "./gameUtils";

export const defaultPlayerState: PlayerState = {
  coins: 0,
  ownedBusinessIds: [],
  completedSetIds: [],
  streak: 0,
};

export const defaultUIState: AppUIState = {
  loading: true,
  scanning: false,
  rewardUI: { visible: false, phase: "idle" },
};

export const defaultRouteState: RouteState = { status: "idle" };

export const defaultProximityState: ProximityState = {
  withinRadius: false,
  withinArrivalWindow: false,
  canScan: false,
};

export const initialGameState: GameState = {
  data: { businesses: [], sets: [], events: [] },
  player: defaultPlayerState,
  mission: null,
  route: defaultRouteState,
  proximity: defaultProximityState,
  ui: defaultUIState,
};

function recomputeMission(state: GameState): GameState {
  const mission = createMission({
    businesses: state.data.businesses,
    sets: state.data.sets,
    player: state.player,
    events: state.data.events,
    activeCategory: state.ui.activeCategory,
  });
  return {
    ...state,
    mission,
    route: {
      ...state.route,
      targetBusinessId: mission?.targetBusinessId,
      status: mission ? "idle" : state.route.status,
    },
    proximity: { ...defaultProximityState, businessId: mission?.targetBusinessId },
    ui: { ...state.ui, selectedBusinessId: mission?.targetBusinessId },
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "BOOTSTRAP": {
      const player: PlayerState = {
        ...defaultPlayerState,
        ...action.payload.player,
        ownedBusinessIds: action.payload.player?.ownedBusinessIds ?? [],
        completedSetIds: action.payload.player?.completedSetIds ?? [],
      };
      const next: GameState = {
        userPosition: action.payload.userPosition,
        data: {
          businesses: action.payload.businesses,
          sets: action.payload.sets,
          events: action.payload.events ?? [],
        },
        player,
        mission: null,
        route: defaultRouteState,
        proximity: defaultProximityState,
        ui: { ...defaultUIState, loading: false },
      };
      return recomputeMission(next);
    }

    case "SET_USER_POSITION":
      return { ...state, userPosition: action.payload };

    case "SET_ACTIVE_CATEGORY":
      return recomputeMission({ ...state, ui: { ...state.ui, activeCategory: action.payload } });

    case "SELECT_BUSINESS": {
      const business = getBusinessById(state.data.businesses, action.payload.businessId);
      if (!business) return state;
      return {
        ...state,
        mission: state.mission
          ? {
              ...state.mission,
              targetBusinessId: business.id,
              setId: business.setId,
              distanceM: business.distanceM,
              rewardPreview: {
                ...state.mission.rewardPreview,
                coins: business.coins,
                rewardTitle: business.reward.title,
              },
            }
          : state.mission,
        route: { ...state.route, targetBusinessId: business.id, status: "idle" },
        proximity: { ...defaultProximityState, businessId: business.id },
        ui: { ...state.ui, selectedBusinessId: business.id },
      };
    }

    case "SET_EVENTS":
      return recomputeMission({ ...state, data: { ...state.data, events: action.payload.events } });

    case "START_NAVIGATION":
      return {
        ...state,
        route: {
          ...state.route,
          targetBusinessId: state.mission?.targetBusinessId,
          startedAt: nowIso(),
          status: "navigating",
        },
      };

    case "UPDATE_PROXIMITY": {
      const nextStatus =
        state.route.status === "claimed"
          ? "claimed"
          : action.payload.canScan
          ? "eligibleToScan"
          : action.payload.withinArrivalWindow
          ? "arrived"
          : state.route.status === "navigating"
          ? "navigating"
          : "idle";
      return {
        ...state,
        proximity: action.payload,
        route: { ...state.route, status: nextStatus },
      };
    }

    case "START_SCAN":
      if (!state.proximity.canScan) return state;
      return { ...state, ui: { ...state.ui, scanning: true } };

    case "CANCEL_SCAN":
      return { ...state, ui: { ...state.ui, scanning: false } };

    case "SCAN_SUCCESS": {
      const business = getBusinessById(state.data.businesses, action.payload.businessId);
      if (!business) return state;
      const set = getSetById(state.data.sets, business.setId);
      if (!set) return state;

      const activeEvents = getActiveEvents(state.data.events);
      const resolution = computeScanResolution({ business, set, player: state.player, activeEvents });

      const ownedSet = new Set(state.player.ownedBusinessIds);
      ownedSet.add(business.id);
      const completedSets = new Set(state.player.completedSetIds);
      if (resolution.didCompleteSet) completedSets.add(set.id);

      const nextPlayer: PlayerState = {
        ...state.player,
        coins:
          state.player.coins +
          resolution.earnedCoins +
          (resolution.didCompleteSet ? resolution.setBonusCoins ?? 0 : 0),
        ownedBusinessIds: [...ownedSet],
        completedSetIds: [...completedSets],
        streak: state.player.streak + 1,
        lastScanAt: action.payload.scannedAt ?? nowIso(),
      };

      return recomputeMission({
        ...state,
        player: nextPlayer,
        route: { ...state.route, status: "claimed" as const },
        ui: {
          ...state.ui,
          scanning: false,
          rewardUI: { visible: true, phase: "successHit" as const, resolution },
        },
      });
    }

    case "DISMISS_REWARD_UI":
      return { ...state, ui: { ...state.ui, rewardUI: { visible: false, phase: "idle" } } };

    case "SET_REWARD_PHASE":
      return {
        ...state,
        ui: { ...state.ui, rewardUI: { ...state.ui.rewardUI, phase: action.payload.phase } },
      };

    case "RECOMPUTE_MISSION":
      return recomputeMission(state);

    default:
      return state;
  }
}
