import {
  AdminCampaign,
  AdminEvent,
  AdminMerchant,
  AdminReward,
  AdminSet,
  LiveOpsConfig,
} from "./adminTypes";

export interface ValidationIssue {
  entityType: "merchant" | "reward" | "set" | "event" | "campaign";
  entityId: string;
  field: string;
  message: string;
}

export function validateMerchant(merchant: AdminMerchant): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!merchant.name.trim()) {
    issues.push({ entityType: "merchant", entityId: merchant.id, field: "name", message: "Merchant name is required." });
  }
  if (!merchant.rewardId) {
    issues.push({ entityType: "merchant", entityId: merchant.id, field: "rewardId", message: "Merchant must have a reward." });
  }
  if (!merchant.setId) {
    issues.push({ entityType: "merchant", entityId: merchant.id, field: "setId", message: "Merchant must belong to a set." });
  }
  if (!Number.isFinite(merchant.lat) || !Number.isFinite(merchant.lng)) {
    issues.push({ entityType: "merchant", entityId: merchant.id, field: "location", message: "Merchant must have valid coordinates." });
  }

  return issues;
}

export function validateReward(reward: AdminReward): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!reward.title.trim()) {
    issues.push({ entityType: "reward", entityId: reward.id, field: "title", message: "Reward title is required." });
  }
  if (
    reward.inventory?.remaining != null &&
    reward.inventory?.total != null &&
    reward.inventory.remaining > reward.inventory.total
  ) {
    issues.push({ entityType: "reward", entityId: reward.id, field: "inventory.remaining", message: "Remaining inventory cannot exceed total inventory." });
  }

  return issues;
}

export function validateSet(set: AdminSet): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!set.name.trim()) {
    issues.push({ entityType: "set", entityId: set.id, field: "name", message: "Set name is required." });
  }
  if (set.merchantIds.length < 1) {
    issues.push({ entityType: "set", entityId: set.id, field: "merchantIds", message: "Set must contain at least one merchant." });
  }

  return issues;
}

export function validateEvent(event: AdminEvent): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!event.title.trim()) {
    issues.push({ entityType: "event", entityId: event.id, field: "title", message: "Event title is required." });
  }
  if (new Date(event.endsAt).getTime() <= new Date(event.startsAt).getTime()) {
    issues.push({ entityType: "event", entityId: event.id, field: "endsAt", message: "Event end must be after start." });
  }
  if (event.kind === "coin_multiplier" && event.config.multiplier <= 1) {
    issues.push({ entityType: "event", entityId: event.id, field: "config.multiplier", message: "Multiplier must be greater than 1." });
  }
  if (event.kind === "mystery_upgrade") {
    if (event.config.chance < 0 || event.config.chance > 1) {
      issues.push({ entityType: "event", entityId: event.id, field: "config.chance", message: "Chance must be between 0 and 1." });
    }
  }

  return issues;
}

export function validateCampaign(campaign: AdminCampaign): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!campaign.name.trim()) {
    issues.push({ entityType: "campaign", entityId: campaign.id, field: "name", message: "Campaign name is required." });
  }

  return issues;
}

export function validateLiveOpsConfig(config: LiveOpsConfig): ValidationIssue[] {
  return [
    ...config.merchants.flatMap(validateMerchant),
    ...config.rewards.flatMap(validateReward),
    ...config.sets.flatMap(validateSet),
    ...config.events.flatMap(validateEvent),
    ...config.campaigns.flatMap(validateCampaign),
  ];
}
