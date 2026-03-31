import { useEffect, useMemo, useReducer } from "react";
import { gameReducer, initialGameState } from "../game/gameState";
import { loadPlayerState, savePlayerState } from "../game/persistence";
import {
  selectActiveEvents,
  selectMarkers,
  selectMarkerRenderModels,
  selectMissionPanelModel,
  selectMissionPanelExtended,
  selectMissionStatusLabel,
  selectRewardUIModel,
  selectSelectedBusiness,
} from "../game/gameSelectors";
import { Business, GameEvent, GameSet } from "../game/types";

interface UseFlyerFiGameModelParams {
  businesses: Business[];
  sets: GameSet[];
  events: GameEvent[];
  userPosition?: { lat: number; lng: number };
}

export function useFlyerFiGameModel(params: UseFlyerFiGameModelParams) {
  const [state, dispatch] = useReducer(gameReducer, initialGameState);

  useEffect(() => {
    dispatch({
      type: "BOOTSTRAP",
      payload: {
        businesses: params.businesses,
        sets: params.sets,
        events: params.events,
        userPosition: params.userPosition,
        player: loadPlayerState(),
      },
    });
  }, [params.businesses, params.sets, params.events, params.userPosition]);

  useEffect(() => {
    savePlayerState(state.player);
  }, [state.player]);

  const activeEvents      = useMemo(() => selectActiveEvents(state),           [state]);
  const markers           = useMemo(() => selectMarkers(state),                [state]);
  const markerRenderModels = useMemo(() => selectMarkerRenderModels(state),    [state]);
  const missionPanel      = useMemo(() => selectMissionPanelModel(state),      [state]);
  const missionExtended   = useMemo(() => selectMissionPanelExtended(state),   [state]);
  const missionStatusLabel = useMemo(() => selectMissionStatusLabel(state),    [state]);
  const rewardUI          = useMemo(() => selectRewardUIModel(state),          [state]);
  const selectedBusiness  = useMemo(() => selectSelectedBusiness(state),       [state]);

  return {
    state,
    dispatch,
    // Data
    activeEvents,
    markers,
    markerRenderModels,
    // Mission
    missionPanel,
    missionExtended,
    missionStatusLabel,
    // Reward
    rewardUI,
    // Selection
    selectedBusiness,
    // Phase 3: route + proximity (direct state access)
    route: state.route,
    proximity: state.proximity,
  };
}
