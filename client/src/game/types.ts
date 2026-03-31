export type CategoryKey =
  | "food"
  | "auto"
  | "grocery"
  | "service"
  | "style"
  | "social"
  | "other";

export type RewardType = "discount" | "free_item" | "bonus" | "mystery";

export type Rarity = "common" | "rare" | "mega";

export type MissionType = "standard" | "event" | "rare" | "set_finisher";

export type MarkerTier =
  | "primary"
  | "secondary"
  | "owned"
  | "rare"
  | "mega"
  | "hidden";

export type RewardPhase =
  | "idle"
  | "successHit"
  | "coinBurst"
  | "rewardCard"
  | "progressUpdate"
  | "setComplete"
  | "done";

export type GameEventType =
  | "coin_multiplier"
  | "flash_drop"
  | "set_bonus"
  | "mystery"
  | "streak";

export interface Reward {
  type: RewardType;
  title: string;
  description?: string;
  code?: string;
  expiresAt?: string;
}

export interface Business {
  id: string;
  name: string;
  icon?: string;
  address?: string;
  lat: number;
  lng: number;

  category: CategoryKey | string;
  setId: string;

  reward: Reward;
  coins: number;
  rarity: Rarity;

  proxRadiusM: number;
  distanceM?: number;

  active?: boolean;
}

export interface SetBonus {
  coins: number;
  reward?: Reward;
}

export interface GameSet {
  id: string;
  name: string;
  color: string;
  icon?: string;

  businessIds: string[];
  size: number;

  bonus: SetBonus;
  active?: boolean;
}

export interface PlayerState {
  coins: number;
  ownedBusinessIds: string[];
  completedSetIds: string[];
  streak: number;
  lastScanAt?: string;
}

export interface MissionRewardPreview {
  coins: number;
  bonusCoins?: number;
  rewardTitle?: string;
}

export interface Mission {
  id: string;
  type: MissionType;

  targetBusinessId: string;
  setId: string;

  expiresAt?: string;
  sourceEventId?: string;

  rewardPreview: MissionRewardPreview;
  distanceM?: number;

  isActive: boolean;
}

export interface MissionProgress {
  setId: string;
  ownedCount: number;
  total: number;
  remainingBusinessIds: string[];
  isComplete: boolean;
}

export interface RewardResolution {
  businessId: string;
  setId: string;

  earnedCoins: number;
  reward?: Reward;

  progressBefore: number;
  progressAfter: number;
  progressTotal: number;

  didCompleteSet: boolean;
  setBonusCoins?: number;
  setBonusReward?: Reward;
}

export interface RewardUIState {
  visible: boolean;
  phase: RewardPhase;
  resolution?: RewardResolution;
}

export interface GameEventBase {
  id: string;
  type: GameEventType;
  title: string;
  startAt: string;
  endAt: string;
  active?: boolean;
}

export interface CoinMultiplierEvent extends GameEventBase {
  type: "coin_multiplier";
  config: {
    multiplier: number;
    categoryKeys?: CategoryKey[];
    businessIds?: string[];
  };
}

export interface FlashDropEvent extends GameEventBase {
  type: "flash_drop";
  config: {
    businessIds: string[];
    bonusCoins: number;
  };
}

export interface SetBonusEvent extends GameEventBase {
  type: "set_bonus";
  config: {
    setIds: string[];
    bonusCoins: number;
  };
}

export interface MysteryEvent extends GameEventBase {
  type: "mystery";
  config: {
    categoryKeys?: CategoryKey[];
    bonusCoinsMin?: number;
    bonusCoinsMax?: number;
    upgradeChance?: number;
  };
}

export interface StreakEvent extends GameEventBase {
  type: "streak";
  config: {
    requiredScans: number;
    bonusCoins: number;
  };
}

export type GameEvent =
  | CoinMultiplierEvent
  | FlashDropEvent
  | SetBonusEvent
  | MysteryEvent
  | StreakEvent;

export interface MarkerViewModel {
  businessId: string;
  tier: MarkerTier;
  isOwned: boolean;
  isTarget: boolean;
  isInMissionSet: boolean;
  isEventHot: boolean;
  distanceM?: number;
}

export interface ActiveEventState {
  activeEvents: GameEvent[];
}

export interface GameDataState {
  businesses: Business[];
  sets: GameSet[];
  events: GameEvent[];
}

export interface AppUIState {
  loading: boolean;
  scanning: boolean;

  activeCategory?: CategoryKey;
  selectedBusinessId?: string;

  rewardUI: RewardUIState;
}

export interface GameState {
  userPosition?: {
    lat: number;
    lng: number;
  };

  data: GameDataState;
  player: PlayerState;

  mission: Mission | null;
  route: RouteState;
  proximity: ProximityState;

  ui: AppUIState;
}

/* ─── Phase 3: Proximity + Route state ─────────────────────────────────── */

export type MissionStatus =
  | "idle"
  | "navigating"
  | "arrived"
  | "eligibleToScan"
  | "claimed";

export interface ProximityState {
  businessId?: string;
  distanceM?: number;
  withinRadius: boolean;
  withinArrivalWindow: boolean;
  canScan: boolean;
}

export interface RouteState {
  startedAt?: string;
  targetBusinessId?: string;
  status: MissionStatus;
}

export interface MapCameraState {
  center?: { lat: number; lng: number };
  heading?: number;
  tilt?: number;
  range?: number;
}

export interface OverlayMarkerScreenPosition {
  x: number;
  y: number;
  visible: boolean;
}

export interface MarkerRenderModel extends MarkerViewModel {
  lat: number;
  lng: number;
  name: string;
  category: string;
  coins: number;
  rewardTitle?: string;
  rarity: Rarity;
  screen?: OverlayMarkerScreenPosition;
}

export type GameAction =
  | {
      type: "BOOTSTRAP";
      payload: {
        businesses: Business[];
        sets: GameSet[];
        events?: GameEvent[];
        player?: Partial<PlayerState>;
        userPosition?: { lat: number; lng: number };
      };
    }
  | {
      type: "SET_USER_POSITION";
      payload: { lat: number; lng: number };
    }
  | {
      type: "SET_ACTIVE_CATEGORY";
      payload?: CategoryKey;
    }
  | {
      type: "SELECT_BUSINESS";
      payload: { businessId: string };
    }
  | {
      type: "SET_EVENTS";
      payload: { events: GameEvent[] };
    }
  | {
      type: "START_NAVIGATION";
    }
  | {
      type: "UPDATE_PROXIMITY";
      payload: ProximityState;
    }
  | {
      type: "START_SCAN";
    }
  | {
      type: "CANCEL_SCAN";
    }
  | {
      type: "SCAN_SUCCESS";
      payload: {
        businessId: string;
        scannedAt?: string;
      };
    }
  | {
      type: "DISMISS_REWARD_UI";
    }
  | {
      type: "SET_REWARD_PHASE";
      payload: { phase: RewardPhase };
    }
  | {
      type: "RECOMPUTE_MISSION";
    };
