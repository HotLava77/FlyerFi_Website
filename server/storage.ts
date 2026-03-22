import { eq, and, desc, asc, sql, count } from "drizzle-orm";
import { db } from "./db";
import {
  users, clients, contractors, campaigns, assignments,
  gpsSessions, proofReports, qrScans, leads, wallets,
  transactions, withdrawals, notifications,
  achievements, leaderboard, streaks, contractorRatings, campaignTemplates,
  type User, type InsertUser, type Client, type InsertClient,
  type Contractor, type InsertContractor, type Campaign, type InsertCampaign,
  type Assignment, type InsertAssignment, type GpsSession, type ProofReport,
  type QrScan, type Lead, type InsertLead, type Wallet, type Transaction,
  type Withdrawal, type Notification, type InsertNotification,
  type Achievement, type LeaderboardEntry, type Streak, type ContractorRating,
  type CampaignTemplate, type InsertCampaignTemplate,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  createClient(data: InsertClient): Promise<Client>;
  getClientById(id: string): Promise<Client | undefined>;
  getClientByUserId(userId: string): Promise<Client | undefined>;

  createContractor(data: InsertContractor): Promise<Contractor>;
  getContractorByUserId(userId: string): Promise<Contractor | undefined>;
  getContractor(id: string): Promise<Contractor | undefined>;
  getContractors(status?: string): Promise<Contractor[]>;
  updateContractor(id: string, data: Partial<Contractor>): Promise<Contractor | undefined>;

  createCampaign(data: InsertCampaign): Promise<Campaign>;
  getCampaign(id: string): Promise<Campaign | undefined>;
  getCampaignsByClientId(clientId: string): Promise<Campaign[]>;
  getCampaigns(status?: string): Promise<Campaign[]>;
  updateCampaign(id: string, data: Partial<Campaign>): Promise<Campaign | undefined>;

  createAssignment(data: InsertAssignment): Promise<Assignment>;
  getAssignment(id: string): Promise<Assignment | undefined>;
  getAssignmentsByCampaignId(campaignId: string): Promise<Assignment[]>;
  getAssignmentsByContractorId(contractorId: string): Promise<Assignment[]>;
  updateAssignment(id: string, data: Partial<Assignment>): Promise<Assignment | undefined>;

  createGpsSession(data: Partial<GpsSession> & { assignmentId: string; startTime: Date; dayNumber: number }): Promise<GpsSession>;
  getGpsSession(id: string): Promise<GpsSession | undefined>;
  getGpsSessionsByAssignmentId(assignmentId: string): Promise<GpsSession[]>;
  updateGpsSession(id: string, data: Partial<GpsSession>): Promise<GpsSession | undefined>;

  createProofReport(data: Partial<ProofReport> & { campaignId: string }): Promise<ProofReport>;
  getProofReportByCampaignId(campaignId: string): Promise<ProofReport | undefined>;
  updateProofReport(id: string, data: Partial<ProofReport>): Promise<ProofReport | undefined>;

  createQrScan(data: Partial<QrScan> & { campaignId: string }): Promise<QrScan>;
  getQrScansByCampaignId(campaignId: string): Promise<QrScan[]>;

  createLead(data: InsertLead): Promise<Lead>;
  getLeadsByCampaignId(campaignId: string): Promise<Lead[]>;

  createWallet(contractorId: string): Promise<Wallet>;
  getWalletByContractorId(contractorId: string): Promise<Wallet | undefined>;
  updateWallet(id: string, data: Partial<Wallet>): Promise<Wallet | undefined>;

  createTransaction(data: Partial<Transaction> & { walletId: string; type: string; amountCents: number; description: string }): Promise<Transaction>;
  getTransactionsByWalletId(walletId: string): Promise<Transaction[]>;

  createWithdrawal(data: Partial<Withdrawal> & { walletId: string; amountCents: number }): Promise<Withdrawal>;
  getWithdrawals(status?: string): Promise<Withdrawal[]>;
  updateWithdrawal(id: string, data: Partial<Withdrawal>): Promise<Withdrawal | undefined>;

  createNotification(data: InsertNotification): Promise<Notification>;
  getNotificationsByUserId(userId: string): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;

  createAchievement(data: Omit<Achievement, "id" | "unlockedAt">): Promise<Achievement>;
  getAchievementsByContractorId(contractorId: string): Promise<Achievement[]>;

  getLeaderboard(period: string, limit?: number): Promise<LeaderboardEntry[]>;
  upsertLeaderboardEntry(contractorId: string, period: string, data: Partial<LeaderboardEntry>): Promise<void>;

  getStreak(contractorId: string): Promise<Streak | undefined>;
  upsertStreak(contractorId: string, data: Partial<Streak>): Promise<Streak>;

  createRating(data: Omit<ContractorRating, "id" | "createdAt">): Promise<ContractorRating>;
  getRatingsByContractorId(contractorId: string): Promise<ContractorRating[]>;
  getAverageRating(contractorId: string): Promise<number>;

  getDashboardStats(clientId: string): Promise<{
    activeCampaigns: number;
    totalHomes: number;
    totalScans: number;
    totalSpent: number;
  }>;

  getAdminDashboardStats(): Promise<{
    totalCampaigns: number;
    pendingAssignment: number;
    inProgress: number;
    proofAwaitingReview: number;
    pendingContractors: number;
    pendingWithdrawals: number;
    totalRevenue: number;
  }>;

  getCampaignTemplates(): Promise<CampaignTemplate[]>;
  getCampaignTemplate(id: string): Promise<CampaignTemplate | undefined>;
  createCampaignTemplate(data: InsertCampaignTemplate): Promise<CampaignTemplate>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async createClient(data: InsertClient): Promise<Client> {
    const [client] = await db.insert(clients).values(data).returning();
    return client;
  }

  async getClientById(id: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client;
  }

  async getClientByUserId(userId: string): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.userId, userId));
    return client;
  }

  async createContractor(data: InsertContractor): Promise<Contractor> {
    const [contractor] = await db.insert(contractors).values(data).returning();
    return contractor;
  }

  async getContractorByUserId(userId: string): Promise<Contractor | undefined> {
    const [contractor] = await db.select().from(contractors).where(eq(contractors.userId, userId));
    return contractor;
  }

  async getContractor(id: string): Promise<Contractor | undefined> {
    const [contractor] = await db.select().from(contractors).where(eq(contractors.id, id));
    return contractor;
  }

  async getContractors(status?: string): Promise<Contractor[]> {
    if (status) {
      return db.select().from(contractors).where(eq(contractors.status, status as any)).orderBy(desc(contractors.createdAt));
    }
    return db.select().from(contractors).orderBy(desc(contractors.createdAt));
  }

  async updateContractor(id: string, data: Partial<Contractor>): Promise<Contractor | undefined> {
    const [contractor] = await db.update(contractors).set(data).where(eq(contractors.id, id)).returning();
    return contractor;
  }

  async createCampaign(data: InsertCampaign): Promise<Campaign> {
    const [campaign] = await db.insert(campaigns).values(data).returning();
    return campaign;
  }

  async getCampaign(id: string): Promise<Campaign | undefined> {
    const [campaign] = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return campaign;
  }

  async getCampaignsByClientId(clientId: string): Promise<Campaign[]> {
    return db.select().from(campaigns).where(eq(campaigns.clientId, clientId)).orderBy(desc(campaigns.createdAt));
  }

  async getCampaigns(status?: string): Promise<Campaign[]> {
    if (status) {
      return db.select().from(campaigns).where(eq(campaigns.status, status as any)).orderBy(desc(campaigns.createdAt));
    }
    return db.select().from(campaigns).orderBy(desc(campaigns.createdAt));
  }

  async updateCampaign(id: string, data: Partial<Campaign>): Promise<Campaign | undefined> {
    const [campaign] = await db.update(campaigns).set({ ...data, updatedAt: new Date() }).where(eq(campaigns.id, id)).returning();
    return campaign;
  }

  async createAssignment(data: InsertAssignment): Promise<Assignment> {
    const [assignment] = await db.insert(assignments).values(data).returning();
    return assignment;
  }

  async getAssignment(id: string): Promise<Assignment | undefined> {
    const [assignment] = await db.select().from(assignments).where(eq(assignments.id, id));
    return assignment;
  }

  async getAssignmentsByCampaignId(campaignId: string): Promise<Assignment[]> {
    return db.select().from(assignments).where(eq(assignments.campaignId, campaignId));
  }

  async getAssignmentsByContractorId(contractorId: string): Promise<Assignment[]> {
    return db.select().from(assignments).where(eq(assignments.contractorId, contractorId)).orderBy(desc(assignments.createdAt));
  }

  async updateAssignment(id: string, data: Partial<Assignment>): Promise<Assignment | undefined> {
    const [assignment] = await db.update(assignments).set(data).where(eq(assignments.id, id)).returning();
    return assignment;
  }

  async createGpsSession(data: Partial<GpsSession> & { assignmentId: string; startTime: Date; dayNumber: number }): Promise<GpsSession> {
    const [session] = await db.insert(gpsSessions).values(data).returning();
    return session;
  }

  async getGpsSession(id: string): Promise<GpsSession | undefined> {
    const [session] = await db.select().from(gpsSessions).where(eq(gpsSessions.id, id));
    return session;
  }

  async getGpsSessionsByAssignmentId(assignmentId: string): Promise<GpsSession[]> {
    return db.select().from(gpsSessions).where(eq(gpsSessions.assignmentId, assignmentId)).orderBy(gpsSessions.dayNumber);
  }

  async updateGpsSession(id: string, data: Partial<GpsSession>): Promise<GpsSession | undefined> {
    const [session] = await db.update(gpsSessions).set(data).where(eq(gpsSessions.id, id)).returning();
    return session;
  }

  async createProofReport(data: Partial<ProofReport> & { campaignId: string }): Promise<ProofReport> {
    const [report] = await db.insert(proofReports).values(data).returning();
    return report;
  }

  async getProofReportByCampaignId(campaignId: string): Promise<ProofReport | undefined> {
    const [report] = await db.select().from(proofReports).where(eq(proofReports.campaignId, campaignId));
    return report;
  }

  async updateProofReport(id: string, data: Partial<ProofReport>): Promise<ProofReport | undefined> {
    const [report] = await db.update(proofReports).set(data).where(eq(proofReports.id, id)).returning();
    return report;
  }

  async createQrScan(data: Partial<QrScan> & { campaignId: string }): Promise<QrScan> {
    const [scan] = await db.insert(qrScans).values(data).returning();
    return scan;
  }

  async getQrScansByCampaignId(campaignId: string): Promise<QrScan[]> {
    return db.select().from(qrScans).where(eq(qrScans.campaignId, campaignId)).orderBy(desc(qrScans.scannedAt));
  }

  async createLead(data: InsertLead): Promise<Lead> {
    const [lead] = await db.insert(leads).values(data).returning();
    return lead;
  }

  async getLeadsByCampaignId(campaignId: string): Promise<Lead[]> {
    return db.select().from(leads).where(eq(leads.campaignId, campaignId)).orderBy(desc(leads.createdAt));
  }

  async createWallet(contractorId: string): Promise<Wallet> {
    const [wallet] = await db.insert(wallets).values({ contractorId }).returning();
    return wallet;
  }

  async getWalletByContractorId(contractorId: string): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.contractorId, contractorId));
    return wallet;
  }

  async updateWallet(id: string, data: Partial<Wallet>): Promise<Wallet | undefined> {
    const [wallet] = await db.update(wallets).set(data).where(eq(wallets.id, id)).returning();
    return wallet;
  }

  async createTransaction(data: Partial<Transaction> & { walletId: string; type: string; amountCents: number; description: string }): Promise<Transaction> {
    const [transaction] = await db.insert(transactions).values(data).returning();
    return transaction;
  }

  async getTransactionsByWalletId(walletId: string): Promise<Transaction[]> {
    return db.select().from(transactions).where(eq(transactions.walletId, walletId)).orderBy(desc(transactions.createdAt));
  }

  async createWithdrawal(data: Partial<Withdrawal> & { walletId: string; amountCents: number }): Promise<Withdrawal> {
    const [withdrawal] = await db.insert(withdrawals).values(data).returning();
    return withdrawal;
  }

  async getWithdrawals(status?: string): Promise<Withdrawal[]> {
    if (status) {
      return db.select().from(withdrawals).where(eq(withdrawals.status, status as any)).orderBy(desc(withdrawals.requestedAt));
    }
    return db.select().from(withdrawals).orderBy(desc(withdrawals.requestedAt));
  }

  async updateWithdrawal(id: string, data: Partial<Withdrawal>): Promise<Withdrawal | undefined> {
    const [withdrawal] = await db.update(withdrawals).set(data).where(eq(withdrawals.id, id)).returning();
    return withdrawal;
  }

  async createNotification(data: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(data).returning();
    return notification;
  }

  async getNotificationsByUserId(userId: string): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ read: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ read: true }).where(eq(notifications.userId, userId));
  }

  async createAchievement(data: Omit<Achievement, "id" | "unlockedAt">): Promise<Achievement> {
    const [achievement] = await db.insert(achievements).values(data).returning();
    return achievement;
  }

  async getAchievementsByContractorId(contractorId: string): Promise<Achievement[]> {
    return db.select().from(achievements).where(eq(achievements.contractorId, contractorId)).orderBy(desc(achievements.unlockedAt));
  }

  async getLeaderboard(period: string, limit = 100): Promise<LeaderboardEntry[]> {
    return db.select().from(leaderboard).where(eq(leaderboard.period, period)).orderBy(asc(leaderboard.rank)).limit(limit);
  }

  async upsertLeaderboardEntry(contractorId: string, period: string, data: Partial<LeaderboardEntry>): Promise<void> {
    const [existing] = await db.select().from(leaderboard).where(and(eq(leaderboard.contractorId, contractorId), eq(leaderboard.period, period))).limit(1);
    if (existing) {
      await db.update(leaderboard).set({ ...data, updatedAt: new Date() }).where(eq(leaderboard.id, existing.id));
    } else {
      await db.insert(leaderboard).values({ contractorId, period, rank: 999, score: 0, earningsCents: 0, completionRate: 0, ...data });
    }
  }

  async getStreak(contractorId: string): Promise<Streak | undefined> {
    const [streak] = await db.select().from(streaks).where(eq(streaks.contractorId, contractorId)).limit(1);
    return streak;
  }

  async upsertStreak(contractorId: string, data: Partial<Streak>): Promise<Streak> {
    const existing = await this.getStreak(contractorId);
    if (existing) {
      const [updated] = await db.update(streaks).set(data).where(eq(streaks.contractorId, contractorId)).returning();
      return updated;
    }
    const [created] = await db.insert(streaks).values({ contractorId, currentStreak: 0, longestStreak: 0, bonusMultiplier: 1.0, ...data }).returning();
    return created;
  }

  async createRating(data: Omit<ContractorRating, "id" | "createdAt">): Promise<ContractorRating> {
    const [rating] = await db.insert(contractorRatings).values(data).returning();
    const avgRating = await this.getAverageRating(data.contractorId);
    await this.updateContractor(data.contractorId, { reliabilityScore: Math.round(avgRating * 20) });
    return rating;
  }

  async getRatingsByContractorId(contractorId: string): Promise<ContractorRating[]> {
    return db.select().from(contractorRatings).where(eq(contractorRatings.contractorId, contractorId)).orderBy(desc(contractorRatings.createdAt));
  }

  async getAverageRating(contractorId: string): Promise<number> {
    const ratings = await this.getRatingsByContractorId(contractorId);
    if (ratings.length === 0) return 5.0;
    return ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
  }

  async getDashboardStats(clientId: string) {
    const allCampaigns = await this.getCampaignsByClientId(clientId);
    const activeCampaigns = allCampaigns.filter(c => !["completed", "cancelled", "draft"].includes(c.status)).length;
    const totalHomes = allCampaigns.reduce((sum, c) => sum + c.estimatedHomes, 0);
    const totalSpent = allCampaigns.filter(c => c.paidAt).reduce((sum, c) => sum + c.totalPriceCents, 0);

    let totalScans = 0;
    for (const campaign of allCampaigns) {
      const scans = await this.getQrScansByCampaignId(campaign.id);
      totalScans += scans.length;
    }

    return { activeCampaigns, totalHomes, totalScans, totalSpent };
  }

  async getAdminDashboardStats() {
    const allCampaigns = await this.getCampaigns();
    const totalCampaigns = allCampaigns.length;
    const pendingAssignment = allCampaigns.filter(c => c.status === "pending_assignment").length;
    const inProgress = allCampaigns.filter(c => c.status === "in_progress").length;
    const proofAwaitingReview = allCampaigns.filter(c => c.status === "proof_submitted").length;

    const pendingContractorsList = await this.getContractors("pending_review");
    const pendingContractors = pendingContractorsList.length;

    const pendingWithdrawalsList = await this.getWithdrawals("pending");
    const pendingWithdrawals = pendingWithdrawalsList.length;

    const totalRevenue = allCampaigns.filter(c => c.paidAt).reduce((sum, c) => sum + c.totalPriceCents, 0);

    return {
      totalCampaigns, pendingAssignment, inProgress,
      proofAwaitingReview, pendingContractors, pendingWithdrawals, totalRevenue
    };
  }

  async getCampaignTemplates(): Promise<CampaignTemplate[]> {
    return await db.select().from(campaignTemplates)
      .where(eq(campaignTemplates.isPublic, true))
      .orderBy(asc(campaignTemplates.createdAt));
  }

  async getCampaignTemplate(id: string): Promise<CampaignTemplate | undefined> {
    const [template] = await db.select().from(campaignTemplates).where(eq(campaignTemplates.id, id));
    return template;
  }

  async createCampaignTemplate(data: InsertCampaignTemplate): Promise<CampaignTemplate> {
    const [template] = await db.insert(campaignTemplates).values(data).returning();
    return template;
  }
}

export const storage = new DatabaseStorage();
