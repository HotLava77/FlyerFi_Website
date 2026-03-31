export type AdminStatus = "draft" | "scheduled" | "active" | "paused" | "archived";

export type RewardKind =
  | "discount_percent"
  | "discount_amount"
  | "free_item"
  | "bonus_coins"
  | "mystery";

export type EventKind =
  | "coin_multiplier"
  | "flash_drop"
  | "set_bonus"
  | "mystery_upgrade"
  | "streak_bonus"
  | "inventory_push"
  | "category_rush";

export type PlacementKind =
  | "top_banner"
  | "map_hot"
  | "mission_priority"
  | "reward_boost"
  | "reward_skin";

export interface AdminAuditFields {
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface AdminMerchant {
  id: string;
  status: AdminStatus;
  name: string;
  icon?: string;
  address?: string;
  lat: number;
  lng: number;
  category: string;
  setId: string;
  rarity: "common" | "rare" | "mega";
  baseCoins: number;
  proxRadiusM: number;
  rewardId: string;
  activeFrom?: string;
  activeUntil?: string;
  tags?: string[];
  audit: AdminAuditFields;
}

export interface AdminRewardInventory {
  total?: number;
  remaining?: number;
  perUserLimit?: number;
  dailyLimit?: number;
}

export interface AdminReward {
  id: string;
  status: AdminStatus;
  label: string;
  kind: RewardKind;
  title: string;
  description?: string;
  codeTemplate?: string;
  expiresAfterHours?: number;
  value?: number;
  itemName?: string;
  inventory?: AdminRewardInventory;
  audit: AdminAuditFields;
}

export interface AdminSet {
  id: string;
  status: AdminStatus;
  name: string;
  color: string;
  icon?: string;
  merchantIds: string[];
  completionBonusCoins: number;
  completionRewardId?: string;
  activeFrom?: string;
  activeUntil?: string;
  tags?: string[];
  audit: AdminAuditFields;
}

export interface AdminEventTargeting {
  merchantIds?: string[];
  setIds?: string[];
  categories?: string[];
  tags?: string[];
  radiusFromUserM?: number;
}

export interface AdminEventPlacement {
  placement: PlacementKind;
  priority: number;
  label?: string;
  color?: string;
}

export interface AdminEventBase {
  id: string;
  status: AdminStatus;
  kind: EventKind;
  title: string;
  subtitle?: string;
  startsAt: string;
  endsAt: string;
  targeting: AdminEventTargeting;
  placement: AdminEventPlacement[];
  audit: AdminAuditFields;
}

export interface CoinMultiplierAdminEvent extends AdminEventBase {
  kind: "coin_multiplier";
  config: { multiplier: number; };
}

export interface FlashDropAdminEvent extends AdminEventBase {
  kind: "flash_drop";
  config: { bonusCoins: number; rewardOverrideId?: string; capClaims?: number; };
}

export interface SetBonusAdminEvent extends AdminEventBase {
  kind: "set_bonus";
  config: { bonusCoins: number; rewardOverrideId?: string; };
}

export interface MysteryUpgradeAdminEvent extends AdminEventBase {
  kind: "mystery_upgrade";
  config: { chance: number; bonusCoinsMin?: number; bonusCoinsMax?: number; rewardOverrideId?: string; };
}

export interface StreakBonusAdminEvent extends AdminEventBase {
  kind: "streak_bonus";
  config: { requiredScans: number; bonusCoins: number; };
}

export interface InventoryPushAdminEvent extends AdminEventBase {
  kind: "inventory_push";
  config: { rewardIds: string[]; message?: string; };
}

export interface CategoryRushAdminEvent extends AdminEventBase {
  kind: "category_rush";
  config: { categories: string[]; bonusCoins: number; };
}

export type AdminEvent =
  | CoinMultiplierAdminEvent
  | FlashDropAdminEvent
  | SetBonusAdminEvent
  | MysteryUpgradeAdminEvent
  | StreakBonusAdminEvent
  | InventoryPushAdminEvent
  | CategoryRushAdminEvent;

export interface AdminCampaign {
  id: string;
  status: AdminStatus;
  name: string;
  description?: string;
  merchantIds: string[];
  setIds: string[];
  eventIds: string[];
  rewardIds: string[];
  startsAt?: string;
  endsAt?: string;
  audit: AdminAuditFields;
}

export interface LiveOpsConfig {
  merchants: AdminMerchant[];
  rewards: AdminReward[];
  sets: AdminSet[];
  events: AdminEvent[];
  campaigns: AdminCampaign[];
}
