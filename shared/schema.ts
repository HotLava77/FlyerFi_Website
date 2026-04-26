import { pgTable, text, integer, boolean, real, timestamp, json, jsonb, pgEnum, date, uniqueIndex, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const roleEnum = pgEnum("role", ["client", "contractor", "admin"]);
export const contractorStatusEnum = pgEnum("contractor_status", [
  "pending_review", "approved", "rejected", "suspended"
]);
export const campaignStatusEnum = pgEnum("campaign_status", [
  "draft", "pending_assignment", "assigned", "in_progress",
  "paused", "proof_submitted", "proof_rejected", "completed", "cancelled"
]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", [
  "pending", "approved", "rejected"
]);

export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const clients = pgTable("clients", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  businessName: text("business_name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const contractors = pgTable("contractors", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  status: contractorStatusEnum("status").default("pending_review").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull().default("FL"),
  zip: text("zip").notNull(),
  transportTypes: json("transport_types").$type<string[]>().default([]),
  idFrontUrl: text("id_front_url"),
  idBackUrl: text("id_back_url"),
  ssnOrEinDoc: text("ssn_or_ein_doc"),
  insuranceDoc: text("insurance_doc"),
  businessDoc: text("business_doc"),
  adminNotes: text("admin_notes"),
  isAvailable: boolean("is_available").default(false).notNull(),
  reliabilityScore: real("reliability_score").default(100).notNull(),
  totalJobsCompleted: integer("total_jobs_completed").default(0).notNull(),
  stripeAccountId: text("stripe_account_id"),
  stripeOnboardingComplete: boolean("stripe_onboarding_complete").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const campaigns = pgTable("campaigns", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientId: text("client_id").notNull().references(() => clients.id),
  name: text("name").notNull(),
  businessType: text("business_type").notNull(),
  status: campaignStatusEnum("status").default("draft").notNull(),
  flyerUrl: text("flyer_url"),
  printOrdered: boolean("print_ordered").default(false).notNull(),
  printQuantity: integer("print_quantity"),
  deliveryAreaGeo: json("delivery_area_geo"),
  areaType: text("area_type").default("polygon"),
  estimatedHomes: integer("estimated_homes").default(0).notNull(),
  flyersNeeded: integer("flyers_needed").default(0).notNull(),
  totalPriceCents: integer("total_price_cents").default(0).notNull(),
  scheduledDate: timestamp("scheduled_date"),
  isRecurring: boolean("is_recurring").default(false).notNull(),
  recurringFreq: text("recurring_freq"),
  campaignType: text("campaign_type").default("residential").notNull(),
  flyerType: text("flyer_type").default("flyer").notNull(),
  hasQR: boolean("has_qr").default(false).notNull(),
  qrUrl: text("qr_url"),
  landingPageSlug: text("landing_page_slug").unique(),
  landingPageData: json("landing_page_data"),
  hasSms: boolean("has_sms").default(false).notNull(),
  smsMessage: text("sms_message"),
  smsDripCount: integer("sms_drip_count").default(1),
  smsMmsUrl: text("sms_mms_url"),
  stripePaymentId: text("stripe_payment_id"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const assignments = pgTable("assignments", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  contractorEarningsCents: integer("contractor_earnings_cents").notNull(),
  pickupLocation: text("pickup_location").notNull(),
  pickupAddress: text("pickup_address").notNull(),
  timeline: text("timeline").notNull(),
  adminNotes: text("admin_notes"),
  acceptedAt: timestamp("accepted_at"),
  rejectedAt: timestamp("rejected_at"),
  startedAt: timestamp("started_at"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gpsSessions = pgTable("gps_sessions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time"),
  startPhotoUrl: text("start_photo_url"),
  endPhotoUrl: text("end_photo_url"),
  pathCoords: json("path_coords").$type<Array<{lat: number, lng: number, speed: number, timestamp: string}>>().default([]),
  totalSteps: integer("total_steps"),
  avgSpeed: real("avg_speed"),
  maxSpeed: real("max_speed"),
  anomalyFlags: json("anomaly_flags").$type<Array<{reason: string, timestamp: string}>>().default([]),
  dayNumber: integer("day_number").default(1).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const proofReports = pgTable("proof_reports", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  approvedAt: timestamp("approved_at"),
  rejectedAt: timestamp("rejected_at"),
  rejectReason: text("reject_reason"),
  pdfUrl: text("pdf_url"),
  gpsSummary: json("gps_summary"),
  photoUrls: json("photo_urls").$type<string[]>().default([]),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const qrScans = pgTable("qr_scans", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  scannedAt: timestamp("scanned_at").defaultNow().notNull(),
  deviceType: text("device_type"),
  lat: real("lat"),
  lng: real("lng"),
  ip: text("ip"),
});

export const leads = pgTable("leads", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  firstName: text("first_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  optedInSms: boolean("opted_in_sms").default(false).notNull(),
  smsSent: integer("sms_sent").default(0).notNull(),
  smsReplied: boolean("sms_replied").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wallets = pgTable("wallets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  balanceCents: integer("balance_cents").default(0).notNull(),
  totalEarnedCents: integer("total_earned_cents").default(0).notNull(),
});

export const transactions = pgTable("transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  type: text("type").notNull(),
  amountCents: integer("amount_cents").notNull(),
  description: text("description").notNull(),
  campaignId: text("campaign_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const withdrawals = pgTable("withdrawals", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id),
  amountCents: integer("amount_cents").notNull(),
  status: withdrawalStatusEnum("status").default("pending").notNull(),
  adminNotes: text("admin_notes"),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at"),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  body: text("body").notNull(),
  type: text("type").notNull(),
  read: boolean("read").default(false).notNull(),
  link: text("link"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const achievements = pgTable("achievements", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  type: text("type").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  tier: text("tier").notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
});

export const leaderboard = pgTable("leaderboard", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  period: text("period").notNull(),
  rank: integer("rank").notNull(),
  score: integer("score").notNull(),
  earningsCents: integer("earnings_cents").notNull(),
  completionRate: real("completion_rate").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const streaks = pgTable("streaks", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  contractorId: text("contractor_id").notNull().references(() => contractors.id).unique(),
  currentStreak: integer("current_streak").default(0).notNull(),
  longestStreak: integer("longest_streak").default(0).notNull(),
  lastActiveDate: timestamp("last_active_date"),
  bonusMultiplier: real("bonus_multiplier").default(1.0).notNull(),
});

export const contractorRatings = pgTable("contractor_ratings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  contractorId: text("contractor_id").notNull().references(() => contractors.id),
  clientId: text("client_id").notNull().references(() => clients.id),
  rating: integer("rating").notNull(),
  feedback: text("feedback"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertClientSchema = createInsertSchema(clients).omit({ id: true, createdAt: true });
export const insertContractorSchema = createInsertSchema(contractors).omit({ id: true, createdAt: true });
export const insertCampaignSchema = createInsertSchema(campaigns).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAssignmentSchema = createInsertSchema(assignments).omit({ id: true, createdAt: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Contractor = typeof contractors.$inferSelect;
export type InsertContractor = z.infer<typeof insertContractorSchema>;
export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;
export type Assignment = typeof assignments.$inferSelect;
export type InsertAssignment = z.infer<typeof insertAssignmentSchema>;
export type GpsSession = typeof gpsSessions.$inferSelect;
export type ProofReport = typeof proofReports.$inferSelect;
export type QrScan = typeof qrScans.$inferSelect;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Wallet = typeof wallets.$inferSelect;
export type Transaction = typeof transactions.$inferSelect;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

export type Achievement = typeof achievements.$inferSelect;
export type LeaderboardEntry = typeof leaderboard.$inferSelect;
export type Streak = typeof streaks.$inferSelect;
export type ContractorRating = typeof contractorRatings.$inferSelect;

export const registerClientSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  businessName: z.string().min(1),
});

export const registerContractorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().min(1),
  city: z.string().min(1),
  state: z.string().default("FL"),
  zip: z.string().min(5),
  transportTypes: z.array(z.string()).default([]),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const campaignTemplates = pgTable("campaign_templates", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  businessType: text("business_type").notNull(),
  defaultEstimatedHomes: integer("default_estimated_homes").default(100),
  defaultHasQR: boolean("default_has_qr").default(false),
  defaultHasSMS: boolean("default_has_sms").default(false),
  defaultSmsMessage: text("default_sms_message"),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type CampaignTemplate = typeof campaignTemplates.$inferSelect;
export type InsertCampaignTemplate = typeof campaignTemplates.$inferInsert;

// ============================================
// CLIENT GAMIFICATION TABLES
// ============================================

export const clientAchievements = pgTable("client_achievements", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientId: text("client_id").notNull().references(() => clients.id),
  type: text("type").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  tier: text("tier").notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
});

export const clientLeaderboard = pgTable("client_leaderboard", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  clientId: text("client_id").notNull().references(() => clients.id),
  period: text("period").notNull(),
  businessType: text("business_type").notNull(),
  rank: integer("rank").notNull(),
  totalCampaigns: integer("total_campaigns").notNull(),
  totalHomesReached: integer("total_homes_reached").notNull(),
  totalScans: integer("total_scans").notNull(),
  totalLeads: integer("total_leads").notNull(),
  avgRoi: real("avg_roi").notNull(),
  score: integer("score").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============================================
// RESIDENT/CONSUMER GAMIFICATION (SCAVENGER HUNT)
// ============================================

export const huntParticipants = pgTable("hunt_participants", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  totalPoints: integer("total_points").default(0).notNull(),
  totalScans: integer("total_scans").default(0).notNull(),
  uniqueBusinesses: integer("unique_businesses").default(0).notNull(),
  tier: text("tier").default("bronze").notNull(),
  prizesClaimed: integer("prizes_claimed").default(0).notNull(),
  xpTotal: integer("xp_total").default(0).notNull(),
  level: integer("level").default(1).notNull(),
  currentStreak: integer("current_streak").default(0).notNull(),
  longestStreak: integer("longest_streak").default(0).notNull(),
  lastScanDate: date("last_scan_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastScanAt: timestamp("last_scan_at"),
});

export const huntScans = pgTable("hunt_scans", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  participantId: text("participant_id").notNull().references(() => huntParticipants.id),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  qrScanId: text("qr_scan_id").references(() => qrScans.id),
  pointsEarned: integer("points_earned").default(10).notNull(),
  bonusPoints: integer("bonus_points").default(0).notNull(),
  xpEarned: integer("xp_earned").default(15).notNull(),
  stampEarned: integer("stamp_earned").default(1).notNull(),
  wasFirstScanToday: boolean("was_first_scan_today").default(false).notNull(),
  streakAfterScan: integer("streak_after_scan").default(0).notNull(),
  bonusEventType: text("bonus_event_type"),
  scanDate: date("scan_date").notNull(),
  scannedAt: timestamp("scanned_at").defaultNow().notNull(),
});

export const huntStampBoards = pgTable("hunt_stamp_boards", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  participantId: text("participant_id").notNull().references(() => huntParticipants.id).unique(),
  boardNumber: integer("board_number").default(1).notNull(),
  slotsFilled: integer("slots_filled").default(0).notNull(),
  slotsTotal: integer("slots_total").default(6).notNull(),
  completedCount: integer("completed_count").default(0).notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const huntMissions = pgTable("hunt_missions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  missionType: text("mission_type").notNull(),
  goalType: text("goal_type").notNull(),
  goalValue: integer("goal_value").notNull(),
  rewardPoints: integer("reward_points").default(0).notNull(),
  rewardXp: integer("reward_xp").default(0).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const huntMissionProgress = pgTable(
  "hunt_mission_progress",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    participantId: text("participant_id").notNull().references(() => huntParticipants.id),
    missionId: text("mission_id").notNull().references(() => huntMissions.id),
    progressDate: date("progress_date").notNull(),
    progressValue: integer("progress_value").default(0).notNull(),
    completed: boolean("completed").default(false).notNull(),
    completedAt: timestamp("completed_at"),
  },
  (table) => ({
    uniqueDailyProgress: uniqueIndex("hunt_mission_progress_unique_idx").on(
      table.participantId,
      table.missionId,
      table.progressDate
    ),
  })
);

export const huntPrizes = pgTable("hunt_prizes", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description").notNull(),
  tier: text("tier").notNull(),
  pointsRequired: integer("points_required").notNull(),
  prizeType: text("prize_type").notNull(),
  prizeValue: text("prize_value"),
  sponsorClientId: text("sponsor_client_id").references(() => clients.id),
  isActive: boolean("is_active").default(true).notNull(),
  totalAvailable: integer("total_available"),
  totalClaimed: integer("total_claimed").default(0).notNull(),
});

export const huntRedemptions = pgTable("hunt_redemptions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  participantId: text("participant_id").notNull().references(() => huntParticipants.id),
  prizeId: text("prize_id").notNull().references(() => huntPrizes.id),
  redeemedAt: timestamp("redeemed_at").defaultNow().notNull(),
  usedAt: timestamp("used_at"),
  redemptionCode: text("redemption_code").notNull().unique(),
});

// ============================================
// GAMIFICATION CHALLENGES & CONTESTS
// ============================================

export const challenges = pgTable("challenges", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description").notNull(),
  challengeType: text("challenge_type").notNull(),
  targetMetric: text("target_metric").notNull(),
  targetValue: integer("target_value").notNull(),
  prizeDescription: text("prize_description"),
  prizeValue: integer("prize_value_cents"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  winnerId: text("winner_id"),
  createdBy: text("created_by").notNull(),
});

export const challengeParticipants = pgTable("challenge_participants", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  challengeId: text("challenge_id").notNull().references(() => challenges.id),
  participantId: text("participant_id").notNull(),
  participantType: text("participant_type").notNull(),
  currentProgress: integer("current_progress").default(0).notNull(),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

export type ClientAchievement = typeof clientAchievements.$inferSelect;
export type ClientLeaderboardEntry = typeof clientLeaderboard.$inferSelect;
export type HuntParticipant = typeof huntParticipants.$inferSelect;
export type HuntScan = typeof huntScans.$inferSelect;
export type HuntPrize = typeof huntPrizes.$inferSelect;
export type HuntRedemption = typeof huntRedemptions.$inferSelect;
export type Challenge = typeof challenges.$inferSelect;
export type ChallengeParticipant = typeof challengeParticipants.$inferSelect;

// ============================================
// FLYERFI RESIDENT SCAN PLATFORM
// ============================================

// Phase 5: Set Collection System
export const ffSets = pgTable("ff_sets", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").notNull(),
  size: integer("size").notNull(),
  bonusCoins: integer("bonus_coins").default(0),
  bonusMultiplier: real("bonus_multiplier").default(1.0),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type FfSet = typeof ffSets.$inferSelect;
export const insertFfSetSchema = createInsertSchema(ffSets).omit({ createdAt: true });
export type InsertFfSet = z.infer<typeof insertFfSetSchema>;

export const ffBusinesses = pgTable("ff_businesses", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  icon: text("icon").notNull().default("🏪"),
  address: text("address").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  rewardText: text("reward_text").notNull(),
  hours: text("hours"),
  category: text("category").notNull().default("any"),
  coins: integer("coins").notNull().default(10),
  scansPerDay: integer("scans_per_day").notNull().default(1),
  rewardType: text("reward_type").notNull().default("first"),
  requireProximity: boolean("require_proximity").notNull().default(true),
  proxRadiusM: integer("prox_radius_m").notNull().default(80),
  dailyBudgetUsd: real("daily_budget_usd").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
  env: text("env").notNull().default("prod"),
  // Phase 5 additions
  setId: text("set_id").references(() => ffSets.id),
  rarity: text("rarity").default("common"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ffQrNonces = pgTable("ff_qr_nonces", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  businessId: text("business_id").notNull().references(() => ffBusinesses.id),
  nonce: text("nonce").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  isUsed: boolean("is_used").notNull().default(false),
});

export const ffResidents = pgTable("ff_residents", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  deviceId: text("device_id").notNull().unique(),
  email: text("email"),
  coins: integer("coins").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  lastActive: timestamp("last_active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ffScans = pgTable("ff_scans", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  residentId: text("resident_id").references(() => ffResidents.id),
  businessId: text("business_id").references(() => ffBusinesses.id),
  nonceId: text("nonce_id").references(() => ffQrNonces.id),
  deviceId: text("device_id").notNull(),
  lat: real("lat"),
  lng: real("lng"),
  distanceM: real("distance_m"),
  earnedCoins: integer("earned_coins").notNull().default(0),
  rewardIssued: boolean("reward_issued").notNull().default(false),
  fraudBlocked: boolean("fraud_blocked").notNull().default(false),
  fraudReason: text("fraud_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ffRewards = pgTable("ff_rewards", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  scanId: text("scan_id").references(() => ffScans.id),
  residentId: text("resident_id").references(() => ffResidents.id),
  businessId: text("business_id").references(() => ffBusinesses.id),
  code: text("code").notNull().unique(),
  rewardText: text("reward_text").notNull(),
  isRedeemed: boolean("is_redeemed").notNull().default(false),
  redeemedAt: timestamp("redeemed_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const ffSetProgress = pgTable("ff_set_progress", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  residentId: text("resident_id").references(() => ffResidents.id),
  setId: text("set_id").notNull(),
  count: integer("count").notNull().default(0),
  completed: boolean("completed").notNull().default(false),
  weekStart: date("week_start"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const ffEventConfigs = pgTable("ff_event_configs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  type: text("type").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(false),
  config: jsonb("config").notNull().default({}),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type FfEventConfig = typeof ffEventConfigs.$inferSelect;

// Phase 6: Live Events (distinct from ffEventConfigs admin configs)
export const ffEvents = pgTable("ff_events", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  description: text("description"),
  eventType: text("event_type").notNull(),
  multiplier: real("multiplier").default(1.0),
  bonusCoins: integer("bonus_coins").default(0),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  active: boolean("active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
export type FfEvent = typeof ffEvents.$inferSelect;
export const insertFfEventSchema = createInsertSchema(ffEvents).omit({ id: true, createdAt: true });
export type InsertFfEvent = z.infer<typeof insertFfEventSchema>;

export type FfBusiness = typeof ffBusinesses.$inferSelect;
export type FfQrNonce = typeof ffQrNonces.$inferSelect;
export type FfResident = typeof ffResidents.$inferSelect;
export type FfScan = typeof ffScans.$inferSelect;
export type FfReward = typeof ffRewards.$inferSelect;
export type FfSetProgress = typeof ffSetProgress.$inferSelect;

export const insertFfBusinessSchema = createInsertSchema(ffBusinesses).omit({ id: true, createdAt: true });
export type InsertFfBusiness = z.infer<typeof insertFfBusinessSchema>;

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  deviceType: text("device_type"),
  subscription: jsonb("subscription").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});
export type PushSubscription = typeof pushSubscriptions.$inferSelect;
export const insertPushSubscriptionSchema = createInsertSchema(pushSubscriptions).omit({ id: true, createdAt: true });
export type InsertPushSubscription = z.infer<typeof insertPushSubscriptionSchema>;

// ============================================
// SMS DRIP SYSTEM (Plivo)
// ============================================

export const smsDrips = pgTable("sms_drips", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  leadId: text("lead_id").notNull().references(() => leads.id),
  campaignId: text("campaign_id").notNull().references(() => campaigns.id),
  sequence: integer("sequence").notNull(), // 0=instant, 1=day3, 2=day7
  scheduledAt: timestamp("scheduled_at").notNull(),
  sentAt: timestamp("sent_at"),
  messageId: text("message_id"),
  status: text("status").default("pending").notNull(), // pending|sent|failed|skipped
  errorMsg: text("error_msg"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const smsOptOuts = pgTable("sms_opt_outs", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  phone: text("phone").notNull().unique(),
  optedOutAt: timestamp("opted_out_at").defaultNow().notNull(),
  reason: text("reason").default("STOP reply"),
});

export type SmsDrip = typeof smsDrips.$inferSelect;
export type SmsOptOut = typeof smsOptOuts.$inferSelect;
export const insertSmsDripSchema = createInsertSchema(smsDrips).omit({ id: true, createdAt: true });
export type InsertSmsDrip = z.infer<typeof insertSmsDripSchema>;

// SESSION TABLE (required by express-session - do not remove)
export const session = pgTable("session", {
  sid: text("sid").primaryKey(),
  sess: jsonb("sess").notNull(),
  expire: timestamp("expire").notNull(),
});
