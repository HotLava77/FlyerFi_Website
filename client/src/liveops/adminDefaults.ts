import {
  AdminCampaign,
  AdminEvent,
  AdminMerchant,
  AdminReward,
  AdminSet,
} from "./adminTypes";

/** Safe UUID — falls back when crypto.randomUUID isn't available (older Android WebView) */
function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function now(): string {
  return new Date().toISOString();
}

function oneHourLater(): string {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString();
}

export function createDefaultMerchant(): AdminMerchant {
  return {
    id: uuid(),
    status: "draft",
    name: "",
    lat: 0,
    lng: 0,
    category: "food",
    setId: "",
    rarity: "common",
    baseCoins: 20,
    proxRadiusM: 40,
    rewardId: "",
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultReward(): AdminReward {
  return {
    id: uuid(),
    status: "draft",
    label: "New Reward",
    kind: "discount_percent",
    title: "",
    description: "",
    value: 10,
    expiresAfterHours: 24,
    inventory: {
      total: 100,
      remaining: 100,
      perUserLimit: 1,
      dailyLimit: 100,
    },
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultSet(): AdminSet {
  return {
    id: uuid(),
    status: "draft",
    name: "New Set",
    color: "#f59e0b",
    merchantIds: [],
    completionBonusCoins: 50,
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultFlashDropEvent(): AdminEvent {
  return {
    id: uuid(),
    status: "draft",
    kind: "flash_drop",
    title: "Flash Drop",
    startsAt: now(),
    endsAt: oneHourLater(),
    targeting: {},
    placement: [
      { placement: "top_banner", priority: 1, label: "Hot Drop", color: "#ef4444" },
      { placement: "map_hot", priority: 1 },
    ],
    config: { bonusCoins: 50, capClaims: 100 },
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultCoinMultiplierEvent(): AdminEvent {
  return {
    id: uuid(),
    status: "draft",
    kind: "coin_multiplier",
    title: "2x Coins",
    startsAt: now(),
    endsAt: oneHourLater(),
    targeting: {},
    placement: [
      { placement: "top_banner", priority: 2, label: "2x Coins", color: "#f59e0b" },
    ],
    config: { multiplier: 2 },
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultSetBonusEvent(): AdminEvent {
  return {
    id: uuid(),
    status: "draft",
    kind: "set_bonus",
    title: "Set Bonus Day",
    startsAt: now(),
    endsAt: oneHourLater(),
    targeting: { setIds: [] },
    placement: [
      { placement: "top_banner", priority: 1, label: "Set Bonus", color: "#8b5cf6" },
    ],
    config: { bonusCoins: 25 },
    audit: { createdAt: now(), updatedAt: now() },
  };
}

export function createDefaultCampaign(): AdminCampaign {
  return {
    id: uuid(),
    status: "draft",
    name: "New Campaign",
    merchantIds: [],
    setIds: [],
    eventIds: [],
    rewardIds: [],
    audit: { createdAt: now(), updatedAt: now() },
  };
}
