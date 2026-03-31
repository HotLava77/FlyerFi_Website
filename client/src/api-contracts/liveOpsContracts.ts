/**
 * API contracts for all Phase 5 liveops endpoints.
 * Backend uses these shapes. Admin UI uses these shapes.
 * Source of truth for the publish pipeline.
 */
import { AdminCampaign, AdminEvent, AdminMerchant, AdminReward, AdminSet, LiveOpsConfig } from "../liveops/adminTypes";

/* ── Merchant ────────────────────────────────────────────────────────────── */
export interface CreateMerchantRequest  { merchant: AdminMerchant; }
export interface UpdateMerchantRequest  { id: string; patch: Partial<AdminMerchant>; }
export interface MerchantResponse       { merchant: AdminMerchant; }
export interface MerchantsListResponse  { merchants: AdminMerchant[]; }

/* ── Reward ──────────────────────────────────────────────────────────────── */
export interface CreateRewardRequest  { reward: AdminReward; }
export interface UpdateRewardRequest  { id: string; patch: Partial<AdminReward>; }
export interface RewardResponse       { reward: AdminReward; }
export interface RewardsListResponse  { rewards: AdminReward[]; }

/* ── Set ─────────────────────────────────────────────────────────────────── */
export interface CreateSetRequest  { set: AdminSet; }
export interface UpdateSetRequest  { id: string; patch: Partial<AdminSet>; }
export interface SetResponse       { set: AdminSet; }
export interface SetsListResponse  { sets: AdminSet[]; }

/* ── Event ───────────────────────────────────────────────────────────────── */
export interface CreateEventRequest  { event: AdminEvent; }
export interface UpdateEventRequest  { id: string; patch: Partial<AdminEvent>; }
export interface EventResponse       { event: AdminEvent; }
export interface EventsListResponse  { events: AdminEvent[]; }

/* ── Campaign ────────────────────────────────────────────────────────────── */
export interface CreateCampaignRequest  { campaign: AdminCampaign; }
export interface UpdateCampaignRequest  { id: string; patch: Partial<AdminCampaign>; }
export interface CampaignResponse       { campaign: AdminCampaign; }
export interface CampaignsListResponse  { campaigns: AdminCampaign[]; }

/* ── Publish ─────────────────────────────────────────────────────────────── */
export interface PublishRequest {
  config: LiveOpsConfig;
}

export interface PublishSuccessResponse {
  ok: true;
  publishedAt: string;
  runtime: LiveOpsConfig & { publishedAt: string };
}

export interface PublishErrorResponse {
  ok: false;
  issues: Array<{
    entityType: string;
    entityId: string;
    field: string;
    message: string;
  }>;
}

export type PublishResponse = PublishSuccessResponse | PublishErrorResponse;

/* ── Runtime (what the resident app fetches on boot) ────────────────────── */
export interface RuntimeResponse {
  businesses: unknown[];  // typed as Business[] after liveOpsEngine resolves
  sets: unknown[];        // typed as GameSet[] after liveOpsEngine resolves
  events: unknown[];      // typed as GameEvent[] after liveOpsEngine resolves
  publishedAt?: string;
}

/**
 * Recommended API endpoints for Replit to implement:
 *
 * GET    /api/liveops/config              → LiveOpsConfig (full admin view)
 * PUT    /api/liveops/config              → LiveOpsConfig (replace full config)
 *
 * POST   /api/liveops/merchants           → MerchantResponse
 * PATCH  /api/liveops/merchants/:id       → MerchantResponse
 * DELETE /api/liveops/merchants/:id       → { ok: true }
 *
 * POST   /api/liveops/rewards             → RewardResponse
 * PATCH  /api/liveops/rewards/:id         → RewardResponse
 *
 * POST   /api/liveops/sets                → SetResponse
 * PATCH  /api/liveops/sets/:id            → SetResponse
 *
 * POST   /api/liveops/events              → EventResponse
 * PATCH  /api/liveops/events/:id          → EventResponse
 *
 * POST   /api/liveops/campaigns           → CampaignResponse
 * PATCH  /api/liveops/campaigns/:id       → CampaignResponse
 *
 * POST   /api/liveops/publish             → PublishResponse (validates + activates)
 * GET    /api/liveops/runtime             → RuntimeResponse (resident app uses this)
 */
