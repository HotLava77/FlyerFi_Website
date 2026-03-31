/**
 * useAdminLiveOps
 *
 * React hook for the admin dashboard.
 * Handles: fetch config, CRUD for merchants/rewards/sets/events/campaigns, publish.
 *
 * Usage:
 *   const admin = useAdminLiveOps();
 *   admin.merchants        → AdminMerchant[]
 *   admin.createMerchant() → Promise<void>
 *   admin.publish()        → Promise<PublishResponse>
 */
import { useCallback, useEffect, useReducer } from "react";
import {
  AdminCampaign,
  AdminEvent,
  AdminMerchant,
  AdminReward,
  AdminSet,
  LiveOpsConfig,
} from "../liveops/adminTypes";
import { validateLiveOpsConfig, ValidationIssue } from "../liveops/adminValidators";
import { PublishResponse } from "../api-contracts/liveOpsContracts";

/* ── State ── */
interface AdminLiveOpsState {
  config: LiveOpsConfig;
  loading: boolean;
  saving: boolean;
  publishing: boolean;
  issues: ValidationIssue[];
  error: string | null;
  lastPublishedAt: string | null;
}

const emptyConfig: LiveOpsConfig = {
  merchants: [], rewards: [], sets: [], events: [], campaigns: [],
};

const initialState: AdminLiveOpsState = {
  config: emptyConfig,
  loading: false,
  saving: false,
  publishing: false,
  issues: [],
  error: null,
  lastPublishedAt: null,
};

/* ── Reducer ── */
type AdminAction =
  | { type: "LOAD_START" }
  | { type: "LOAD_OK"; config: LiveOpsConfig }
  | { type: "LOAD_ERR"; error: string }
  | { type: "SAVE_START" }
  | { type: "SAVE_OK"; config: LiveOpsConfig }
  | { type: "SAVE_ERR"; error: string }
  | { type: "PUBLISH_START" }
  | { type: "PUBLISH_OK"; publishedAt: string }
  | { type: "PUBLISH_ERR"; issues: ValidationIssue[] }
  | { type: "SET_CONFIG"; config: LiveOpsConfig };

function adminReducer(state: AdminLiveOpsState, action: AdminAction): AdminLiveOpsState {
  switch (action.type) {
    case "LOAD_START":   return { ...state, loading: true, error: null };
    case "LOAD_OK":      return { ...state, loading: false, config: action.config };
    case "LOAD_ERR":     return { ...state, loading: false, error: action.error };
    case "SAVE_START":   return { ...state, saving: true, error: null };
    case "SAVE_OK":      return { ...state, saving: false, config: action.config };
    case "SAVE_ERR":     return { ...state, saving: false, error: action.error };
    case "PUBLISH_START":return { ...state, publishing: true, issues: [] };
    case "PUBLISH_OK":   return { ...state, publishing: false, lastPublishedAt: action.publishedAt };
    case "PUBLISH_ERR":  return { ...state, publishing: false, issues: action.issues };
    case "SET_CONFIG":   return { ...state, config: action.config, issues: validateLiveOpsConfig(action.config) };
    default:             return state;
  }
}

/* ── Hook ── */
export function useAdminLiveOps() {
  const [state, dispatch] = useReducer(adminReducer, initialState);

  /* Load full config from server */
  const loadConfig = useCallback(async () => {
    dispatch({ type: "LOAD_START" });
    try {
      const res = await fetch("/api/liveops/config");
      if (!res.ok) throw new Error(`Load failed: ${res.status}`);
      const config: LiveOpsConfig = await res.json();
      dispatch({ type: "LOAD_OK", config });
    } catch (err: any) {
      dispatch({ type: "LOAD_ERR", error: err.message ?? "Failed to load config" });
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  /* Generic patcher — updates local state and saves to server */
  const patchConfig = useCallback(async (next: LiveOpsConfig) => {
    dispatch({ type: "SET_CONFIG", config: next });
    dispatch({ type: "SAVE_START" });
    try {
      const res = await fetch("/api/liveops/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (!res.ok) throw new Error(`Save failed: ${res.status}`);
      const saved: LiveOpsConfig = await res.json();
      dispatch({ type: "SAVE_OK", config: saved });
    } catch (err: any) {
      dispatch({ type: "SAVE_ERR", error: err.message ?? "Failed to save" });
    }
  }, []);

  /* ── Merchant CRUD ── */
  const createMerchant = useCallback(async (merchant: AdminMerchant) => {
    const next = { ...state.config, merchants: [...state.config.merchants, merchant] };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const updateMerchant = useCallback(async (id: string, patch: Partial<AdminMerchant>) => {
    const next = {
      ...state.config,
      merchants: state.config.merchants.map((m) => m.id === id ? { ...m, ...patch, audit: { ...m.audit, updatedAt: new Date().toISOString() } } : m),
    };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const deleteMerchant = useCallback(async (id: string) => {
    const next = { ...state.config, merchants: state.config.merchants.filter((m) => m.id !== id) };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  /* ── Reward CRUD ── */
  const createReward = useCallback(async (reward: AdminReward) => {
    const next = { ...state.config, rewards: [...state.config.rewards, reward] };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const updateReward = useCallback(async (id: string, patch: Partial<AdminReward>) => {
    const next = {
      ...state.config,
      rewards: state.config.rewards.map((r) => r.id === id ? { ...r, ...patch, audit: { ...r.audit, updatedAt: new Date().toISOString() } } : r),
    };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  /* ── Set CRUD ── */
  const createSet = useCallback(async (set: AdminSet) => {
    const next = { ...state.config, sets: [...state.config.sets, set] };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const updateSet = useCallback(async (id: string, patch: Partial<AdminSet>) => {
    const next = {
      ...state.config,
      sets: state.config.sets.map((s) => s.id === id ? { ...s, ...patch, audit: { ...s.audit, updatedAt: new Date().toISOString() } } : s),
    };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  /* ── Event CRUD ── */
  const createEvent = useCallback(async (event: AdminEvent) => {
    const next = { ...state.config, events: [...state.config.events, event] };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const updateEvent = useCallback(async (id: string, patch: Partial<AdminEvent>) => {
    const next = {
      ...state.config,
      events: state.config.events.map((e) => e.id === id ? { ...e, ...patch, audit: { ...e.audit, updatedAt: new Date().toISOString() } } : e),
    };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const deleteEvent = useCallback(async (id: string) => {
    const next = { ...state.config, events: state.config.events.filter((e) => e.id !== id) };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  /* ── Campaign CRUD ── */
  const createCampaign = useCallback(async (campaign: AdminCampaign) => {
    const next = { ...state.config, campaigns: [...state.config.campaigns, campaign] };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  const updateCampaign = useCallback(async (id: string, patch: Partial<AdminCampaign>) => {
    const next = {
      ...state.config,
      campaigns: state.config.campaigns.map((c) => c.id === id ? { ...c, ...patch, audit: { ...c.audit, updatedAt: new Date().toISOString() } } : c),
    };
    await patchConfig(next);
  }, [state.config, patchConfig]);

  /* ── Publish ── */
  const publish = useCallback(async (): Promise<PublishResponse> => {
    dispatch({ type: "PUBLISH_START" });
    try {
      const res = await fetch("/api/liveops/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: state.config }),
      });
      const result: PublishResponse = await res.json();
      if (result.ok) {
        dispatch({ type: "PUBLISH_OK", publishedAt: result.publishedAt });
      } else {
        dispatch({ type: "PUBLISH_ERR", issues: result.issues as ValidationIssue[] });
      }
      return result;
    } catch (err: any) {
      const issues = [{ entityType: "system", entityId: "", field: "network", message: err.message ?? "Publish failed" }] as ValidationIssue[];
      dispatch({ type: "PUBLISH_ERR", issues });
      return { ok: false, issues };
    }
  }, [state.config]);

  return {
    /* State */
    config:           state.config,
    loading:          state.loading,
    saving:           state.saving,
    publishing:       state.publishing,
    issues:           state.issues,
    error:            state.error,
    lastPublishedAt:  state.lastPublishedAt,
    isValid:          state.issues.length === 0,

    /* Convenience accessors */
    merchants: state.config.merchants,
    rewards:   state.config.rewards,
    sets:      state.config.sets,
    events:    state.config.events,
    campaigns: state.config.campaigns,

    /* Actions */
    loadConfig,
    createMerchant, updateMerchant, deleteMerchant,
    createReward,   updateReward,
    createSet,      updateSet,
    createEvent,    updateEvent,   deleteEvent,
    createCampaign, updateCampaign,
    publish,
  };
}
