import {
  AdminEvent,
  AdminMerchant,
  AdminReward,
  AdminSet,
  LiveOpsConfig,
} from "./adminTypes";
import { Business, GameEvent, GameSet, Reward } from "../game/types";

function isActiveStatus(status: string): boolean {
  return status === "active" || status === "scheduled";
}

function isNowInWindow(start?: string, end?: string, now: Date = new Date()): boolean {
  const t = now.getTime();
  if (start && t < new Date(start).getTime()) return false;
  if (end && t > new Date(end).getTime()) return false;
  return true;
}

export function resolveReward(adminReward: AdminReward): Reward {
  return {
    type:
      adminReward.kind === "free_item"   ? "free_item"  :
      adminReward.kind === "bonus_coins" ? "bonus"      :
      adminReward.kind === "mystery"     ? "mystery"    :
      "discount",
    title: adminReward.title,
    description: adminReward.description,
  };
}

export function buildRuntimeBusinesses(config: LiveOpsConfig): Business[] {
  const rewardsById = new Map(config.rewards.map((r) => [r.id, r]));

  return config.merchants
    .filter((m) => isActiveStatus(m.status) && isNowInWindow(m.activeFrom, m.activeUntil))
    .map((merchant: AdminMerchant) => {
      const reward = rewardsById.get(merchant.rewardId);
      return {
        id: merchant.id,
        name: merchant.name,
        icon: merchant.icon,
        address: merchant.address,
        lat: merchant.lat,
        lng: merchant.lng,
        category: merchant.category,
        setId: merchant.setId,
        coins: merchant.baseCoins,
        reward: reward ? resolveReward(reward) : { type: "discount" as const, title: "Reward" },
        rarity: merchant.rarity,
        proxRadiusM: merchant.proxRadiusM,
        active: merchant.status === "active",
      };
    });
}

export function buildRuntimeSets(config: LiveOpsConfig): GameSet[] {
  const rewardsById = new Map(config.rewards.map((r) => [r.id, r]));

  return config.sets
    .filter((s) => isActiveStatus(s.status) && isNowInWindow(s.activeFrom, s.activeUntil))
    .map((set: AdminSet) => ({
      id: set.id,
      name: set.name,
      color: set.color,
      icon: set.icon,
      businessIds: set.merchantIds,
      size: set.merchantIds.length,
      bonus: {
        coins: set.completionBonusCoins,
        reward: set.completionRewardId
          ? resolveReward(rewardsById.get(set.completionRewardId)!)
          : undefined,
      },
      active: set.status === "active",
    }));
}

function mapAdminEventToGameEvent(event: AdminEvent): GameEvent | null {
  if (!isActiveStatus(event.status)) return null;
  if (!isNowInWindow(event.startsAt, event.endsAt)) return null;

  switch (event.kind) {
    case "coin_multiplier":
      return {
        id: event.id, type: "coin_multiplier", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          multiplier: event.config.multiplier,
          categoryKeys: event.targeting.categories as any,
          businessIds: event.targeting.merchantIds,
        },
      };

    case "flash_drop":
      return {
        id: event.id, type: "flash_drop", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          businessIds: event.targeting.merchantIds ?? [],
          bonusCoins: event.config.bonusCoins,
        },
      };

    case "set_bonus":
      return {
        id: event.id, type: "set_bonus", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          setIds: event.targeting.setIds ?? [],
          bonusCoins: event.config.bonusCoins,
        },
      };

    case "mystery_upgrade":
      return {
        id: event.id, type: "mystery", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          categoryKeys: event.targeting.categories as any,
          bonusCoinsMin: event.config.bonusCoinsMin,
          bonusCoinsMax: event.config.bonusCoinsMax,
          upgradeChance: event.config.chance,
        },
      };

    case "streak_bonus":
      return {
        id: event.id, type: "streak", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          requiredScans: event.config.requiredScans,
          bonusCoins: event.config.bonusCoins,
        },
      };

    case "category_rush":
      return {
        id: event.id, type: "coin_multiplier", title: event.title,
        startAt: event.startsAt, endAt: event.endsAt, active: true,
        config: {
          multiplier: 1,
          categoryKeys: event.config.categories as any,
          businessIds: [],
        },
      };

    default:
      return null;
  }
}

export function buildRuntimeEvents(config: LiveOpsConfig): GameEvent[] {
  return config.events
    .map(mapAdminEventToGameEvent)
    .filter((e): e is GameEvent => Boolean(e));
}

/** Publish pipeline — validates then returns runtime snapshot */
export function publishLiveOpsConfig(config: LiveOpsConfig) {
  // Import inline to avoid circular dependency in runtime use
  const { validateLiveOpsConfig } = require("./adminValidators");
  const issues = validateLiveOpsConfig(config);

  if (issues.length > 0) {
    return { ok: false as const, issues };
  }

  return {
    ok: true as const,
    runtime: {
      merchants: config.merchants,
      rewards:   config.rewards,
      sets:      config.sets,
      events:    config.events,
      campaigns: config.campaigns,
      publishedAt: new Date().toISOString(),
    },
  };
}
