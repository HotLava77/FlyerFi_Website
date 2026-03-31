import { AdminEvent, AdminMerchant, AdminReward, AdminSet, LiveOpsConfig } from "./adminTypes";

export function selectActiveAdminMerchants(config: LiveOpsConfig): AdminMerchant[] {
  return config.merchants.filter((m) => m.status === "active");
}

export function selectActiveAdminRewards(config: LiveOpsConfig): AdminReward[] {
  return config.rewards.filter((r) => r.status === "active");
}

export function selectActiveAdminSets(config: LiveOpsConfig): AdminSet[] {
  return config.sets.filter((s) => s.status === "active");
}

export function selectActiveAdminEvents(config: LiveOpsConfig): AdminEvent[] {
  return config.events.filter((e) => e.status === "active");
}

export function selectMerchantOptions(config: LiveOpsConfig) {
  return config.merchants.map((m) => ({ value: m.id, label: m.name }));
}

export function selectRewardOptions(config: LiveOpsConfig) {
  return config.rewards.map((r) => ({ value: r.id, label: r.label }));
}

export function selectSetOptions(config: LiveOpsConfig) {
  return config.sets.map((s) => ({ value: s.id, label: s.name }));
}
