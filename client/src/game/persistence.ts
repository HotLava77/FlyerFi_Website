import { PlayerState } from "../game/types";
import { storage } from "../services/storage";

/** v2 key — previous localStorage keys are abandoned, not migrated */
const PLAYER_KEY = "ff_player_state_v2";

export function loadPlayerState(): Partial<PlayerState> {
  return storage.get<Partial<PlayerState>>(PLAYER_KEY, {});
}

export function savePlayerState(player: PlayerState): void {
  storage.set(PLAYER_KEY, player);
}
