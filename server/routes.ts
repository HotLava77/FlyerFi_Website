import { registerHomeEstimateRoutes } from "./home-estimate-routes";
import { registerGeocodeRoutes } from "./routes/geocode";
import type { Express } from "express";
import type { Server } from "http";
import type { UploadedFile } from "express-fileupload";
import passport from "passport";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import webpush from "web-push";
import {
  calculateLevel,
  getNextStreak,
  getTier,
  rollBonusEvent,
  toDateOnly,
} from "./lib/huntRewards";
import { storage } from "./storage";
import {
  stripe,
  createStripeConnectAccount,
  createAccountLink,
  processWithdrawal,
} from "./stripe";
import { sendSMS, sendMMS, sendDripCampaign, handleIncomingSMS } from "./sms";
import {
  sendContractorApproved,
  sendContractorRejected,
  sendContractorJobAssigned,
  sendCampaignApproved,
  sendCampaignCompleted,
  sendProofRejected,
  sendWithdrawalProcessed,
} from "./email";
import { setupAuth, requireAuth, requireRole } from "./auth";
import { setupWebSocket, sendToUser } from "./websocket";
import {
  registerClientSchema,
  registerContractorSchema,
  loginSchema,
} from "@shared/schema";
import { db } from "./db";
import * as schema from "@shared/schema";
import { eq, desc, asc, and, inArray, sql, lte, gte } from "drizzle-orm";

export async function registerRoutes(
  httpServer: Server,
  app: Express,
): Promise<Server> {
  setupAuth(app);
  setupWebSocket(httpServer);
  registerHomeEstimateRoutes(app);
  registerGeocodeRoutes(app);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(
      process.env.VAPID_EMAIL || "mailto:admin@flyerfi.com",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY,
    );
  }

  app.post("/api/auth/register-client", async (req, res, next) => {
    try {
      const parsed = registerClientSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ message: "Invalid input", errors: parsed.error.flatten() });
      }
      const { email, password, firstName, lastName, businessName } =
        parsed.data;

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        passwordHash,
        role: "client",
        firstName,
        lastName,
      });
      await storage.createClient({ userId: user.id, businessName });

      req.login(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
        },
        (err) => {
          if (err) return next(err);
          res.json({
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
          });
        },
      );
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/auth/register-contractor", async (req, res, next) => {
    try {
      const parsed = registerContractorSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ message: "Invalid input", errors: parsed.error.flatten() });
      }
      const {
        email,
        password,
        firstName,
        lastName,
        phone,
        city,
        state,
        zip,
        transportTypes,
      } = parsed.data;

      const existing = await storage.getUserByEmail(email);
      if (existing) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        passwordHash,
        role: "contractor",
        firstName,
        lastName,
        phone,
      });
      await storage.createContractor({
        userId: user.id,
        city,
        state,
        zip,
        transportTypes,
      });

      req.login(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          firstName: user.firstName,
          lastName: user.lastName,
        },
        (err) => {
          if (err) return next(err);
          res.json({
            id: user.id,
            email: user.email,
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
          });
        },
      );
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Invalid input" });
    }

    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) return next(err);
      if (!user)
        return res
          .status(401)
          .json({ message: info?.message || "Invalid credentials" });
      req.login(user, (err) => {
        if (err) return next(err);
        res.json(user);
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Logout failed" });
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    const user = req.user!;
    let profile: any = { ...user };

    if (user.role === "client") {
      const client = await storage.getClientByUserId(user.id);
      profile.client = client;
    } else if (user.role === "contractor") {
      const contractor = await storage.getContractorByUserId(user.id);
      profile.contractor = contractor;
    }

    res.json(profile);
  });

  app.get(
    "/api/client/dashboard",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });

        const stats = await storage.getDashboardStats(client.id);
        const recentCampaigns = await storage.getCampaignsByClientId(client.id);

        res.json({ stats, recentCampaigns: recentCampaigns.slice(0, 5) });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/client/dashboard-stats",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });
        const stats = await storage.getDashboardStats(client.id);
        res.json(stats);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/client/campaigns",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });
        const campaignList = await storage.getCampaignsByClientId(client.id);
        const withScans = await Promise.all(
          campaignList.map(async (c) => {
            const scans = await storage.getQrScansByCampaignId(c.id);
            return { ...c, qrScans: scans.length };
          }),
        );
        res.json(withScans);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/client/campaigns",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });
        const campaign = await storage.createCampaign({
          ...req.body,
          clientId: client.id,
        });
        res.json(campaign);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/client/upload-flyer",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        if (!req.files || !req.files.flyer) {
          return res.status(400).json({ message: "No file uploaded" });
        }
        const file = Array.isArray(req.files.flyer)
          ? (req.files.flyer[0] as UploadedFile)
          : (req.files.flyer as UploadedFile);
        const fileName = `${crypto.randomUUID()}-${file.name}`;
        const uploadsDir = path.join(process.cwd(), "uploads");
        if (!fs.existsSync(uploadsDir))
          fs.mkdirSync(uploadsDir, { recursive: true });
        await file.mv(path.join(uploadsDir, fileName));
        res.json({ url: `/uploads/${fileName}`, fileName });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/campaigns",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });

        const campaign = await storage.createCampaign({
          ...req.body,
          clientId: client.id,
        });
        res.json(campaign);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/campaigns",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });

        const campaignList = await storage.getCampaignsByClientId(client.id);
        res.json(campaignList);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get("/api/campaigns/:id", requireAuth, async (req, res, next) => {
    try {
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign)
        return res.status(404).json({ message: "Campaign not found" });

      const assignmentList = await storage.getAssignmentsByCampaignId(
        campaign.id,
      );
      const qrScanList = await storage.getQrScansByCampaignId(campaign.id);
      const leadList = await storage.getLeadsByCampaignId(campaign.id);
      const proofReport = await storage.getProofReportByCampaignId(campaign.id);

      let gpsSessList: any[] = [];
      for (const a of assignmentList) {
        const sessions = await storage.getGpsSessionsByAssignmentId(a.id);
        gpsSessList.push(...sessions);
      }

      res.json({
        ...campaign,
        assignments: assignmentList,
        qrScans: qrScanList,
        leads: leadList,
        proofReport,
        gpsSessions: gpsSessList,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/campaigns/calculate-price", async (req, res) => {
    const {
      flyerType,
      campaignType,
      printOrdered,
      hasQR,
      hasSMS,
      smsDripCount,
      estimatedHomes,
    } = req.body;
    const homes = estimatedHomes || 500;
    const flyersNeeded = Math.ceil(homes * 1.1);

    let baseCost = homes * 50;
    if (flyerType === "door_hanger") baseCost += homes * 10;
    if (printOrdered) baseCost += flyersNeeded * 8;
    if (hasQR) baseCost += 4900;
    if (hasSMS)
      baseCost +=
        (smsDripCount || 1) <= 1 ? 2900 : smsDripCount <= 2 ? 5900 : 7900;

    res.json({
      estimatedHomes: homes,
      flyersNeeded,
      totalPriceCents: baseCost,
      breakdown: {
        delivery: homes * 50,
        doorHanger: flyerType === "door_hanger" ? homes * 10 : 0,
        printing: printOrdered ? flyersNeeded * 8 : 0,
        qr: hasQR ? 4900 : 0,
        sms: hasSMS
          ? (smsDripCount || 1) <= 1
            ? 2900
            : smsDripCount <= 2
              ? 5900
              : 7900
          : 0,
      },
    });
  });

  app.get(
    "/api/campaigns/:id/analytics",
    requireAuth,
    async (req, res, next) => {
      try {
        const scans = await storage.getQrScansByCampaignId(req.params.id);
        const leadList = await storage.getLeadsByCampaignId(req.params.id);
        const conversionRate =
          scans.length > 0 ? (leadList.length / scans.length) * 100 : 0;
        res.json({
          scans,
          leads: leadList,
          conversionRate: Math.round(conversionRate * 10) / 10,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/dashboard-stats",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const stats = await storage.getAdminDashboardStats();
        res.json(stats);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/campaigns",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const filter = req.query.filter as string | undefined;
        const campaignList = await storage.getCampaigns(filter);
        res.json(campaignList);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/campaigns/:id/assign",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const {
          contractorId,
          pickupLocation,
          pickupAddress,
          timeline,
          earningsCents,
          adminNotes,
        } = req.body;
        const campaign = await storage.getCampaign(req.params.id);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        const assignment = await storage.createAssignment({
          campaignId: campaign.id,
          contractorId,
          contractorEarningsCents: earningsCents,
          pickupLocation,
          pickupAddress,
          timeline,
          adminNotes,
        });

        await storage.updateCampaign(campaign.id, { status: "assigned" });

        const contractor = await storage.getContractor(contractorId);
        if (contractor) {
          await storage.createNotification({
            userId: contractor.userId,
            title: "New Job Assignment",
            body: `You've been assigned to campaign: ${campaign.name}`,
            type: "assignment",
            link: `/app/jobs/${assignment.id}`,
          });
          sendToUser(contractor.userId, {
            type: "notification",
            title: "New Job Assignment",
            body: `You've been assigned to: ${campaign.name}`,
          });
          const assignedUser = await storage.getUser(contractor.userId);
          if (assignedUser) {
            sendContractorJobAssigned(
              assignedUser.email,
              assignedUser.firstName,
              campaign.name,
            ).catch(() => {});
          }
        }

        const campaignClient = await storage.getClientById(campaign.clientId);
        if (campaignClient) {
          const campaignClientUser = await storage.getUser(
            campaignClient.userId,
          );
          if (campaignClientUser)
            sendCampaignApproved(campaignClientUser.email, campaign.name).catch(
              () => {},
            );
        }

        res.json(assignment);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/contractors",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const tab = req.query.tab as string | undefined;
        const contractorList = await storage.getContractors(tab);
        res.json(contractorList);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/contractors/:id/approve",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractor(req.params.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        await storage.updateContractor(contractor.id, { status: "approved" });
        await storage.createWallet(contractor.id);

        await storage.createNotification({
          userId: contractor.userId,
          title: "Application Approved!",
          body: "Your contractor application has been approved. You can now accept jobs.",
          type: "approval",
          link: "/app",
        });

        sendToUser(contractor.userId, {
          type: "notification",
          title: "Application Approved!",
          body: "Your contractor application has been approved!",
        });

        const contractorUser = await storage.getUser(contractor.userId);
        if (contractorUser) {
          sendContractorApproved(
            contractorUser.email,
            contractorUser.firstName,
          ).catch(() => {});
        }

        res.json({ message: "Contractor approved" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/contractors/:id/reject",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractor(req.params.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        await storage.updateContractor(contractor.id, {
          status: "rejected",
          adminNotes: req.body.reason,
        });

        await storage.createNotification({
          userId: contractor.userId,
          title: "Application Update",
          body: `Your application was not approved. Reason: ${req.body.reason || "Not specified"}`,
          type: "rejection",
        });

        const rejectedUser = await storage.getUser(contractor.userId);
        if (rejectedUser) {
          sendContractorRejected(
            rejectedUser.email,
            rejectedUser.firstName,
            req.body.reason,
          ).catch(() => {});
        }

        res.json({ message: "Contractor rejected" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/proof-submissions",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const campaignList = await storage.getCampaigns("proof_submitted");
        res.json(campaignList);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/proof-review/:campaignId",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const campaign = await storage.getCampaign(req.params.campaignId);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        const assignmentList = await storage.getAssignmentsByCampaignId(
          campaign.id,
        );
        let gpsSessList: any[] = [];
        for (const a of assignmentList) {
          const sessions = await storage.getGpsSessionsByAssignmentId(a.id);
          gpsSessList.push(...sessions);
        }
        const proofReport = await storage.getProofReportByCampaignId(
          campaign.id,
        );

        res.json({
          campaign,
          assignments: assignmentList,
          gpsSessions: gpsSessList,
          proofReport,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/proof/:campaignId/approve",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const campaign = await storage.getCampaign(req.params.campaignId);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        await storage.updateCampaign(campaign.id, { status: "completed" });
        const proofReport = await storage.getProofReportByCampaignId(
          campaign.id,
        );
        if (proofReport) {
          await storage.updateProofReport(proofReport.id, {
            approvedAt: new Date(),
          });
        }

        const assignmentList = await storage.getAssignmentsByCampaignId(
          campaign.id,
        );
        for (const a of assignmentList) {
          const contractor = await storage.getContractor(a.contractorId);
          if (contractor) {
            const wallet = await storage.getWalletByContractorId(contractor.id);
            if (wallet) {
              await storage.updateWallet(wallet.id, {
                balanceCents: wallet.balanceCents + a.contractorEarningsCents,
                totalEarnedCents:
                  wallet.totalEarnedCents + a.contractorEarningsCents,
              });
              await storage.createTransaction({
                walletId: wallet.id,
                type: "credit",
                amountCents: a.contractorEarningsCents,
                description: `Payment for campaign: ${campaign.name}`,
                campaignId: campaign.id,
              });
            }
            await storage.createNotification({
              userId: contractor.userId,
              title: "Proof Approved!",
              body: `Your proof for "${campaign.name}" was approved. Payment credited to your wallet.`,
              type: "proof_approved",
              link: "/app/wallet",
            });
          }
        }

        const clientRecord = await storage.getClientById(campaign.clientId);
        if (clientRecord) {
          const clientUser = await storage.getUser(clientRecord.userId);
          if (clientUser)
            sendCampaignCompleted(
              clientUser.email,
              campaign.name,
              campaign.estimatedHomes,
            ).catch(() => {});
        }

        res.json({ message: "Proof approved" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/proof/:campaignId/reject",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const campaign = await storage.getCampaign(req.params.campaignId);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        await storage.updateCampaign(campaign.id, { status: "proof_rejected" });
        const proofReport = await storage.getProofReportByCampaignId(
          campaign.id,
        );
        if (proofReport) {
          await storage.updateProofReport(proofReport.id, {
            rejectedAt: new Date(),
            rejectReason: req.body.reason,
          });
        }

        const assignmentList = await storage.getAssignmentsByCampaignId(
          campaign.id,
        );
        for (const a of assignmentList) {
          const c = await storage.getContractor(a.contractorId);
          if (c) {
            const u = await storage.getUser(c.userId);
            if (u)
              sendProofRejected(
                u.email,
                u.firstName,
                campaign.name,
                req.body.reason || "Not specified",
              ).catch(() => {});
          }
        }

        res.json({ message: "More proof requested" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/withdrawals",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const status = req.query.status as string | undefined;
        const withdrawalList = await storage.getWithdrawals(status);
        res.json(withdrawalList);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/withdrawals/:id/approve",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const withdrawal = await storage.updateWithdrawal(req.params.id, {
          status: "approved",
          resolvedAt: new Date(),
        });
        if (!withdrawal)
          return res.status(404).json({ message: "Withdrawal not found" });

        const wallet = await getWalletById(withdrawal.walletId);
        if (wallet) {
          await storage.updateWallet(wallet.id, {
            balanceCents: wallet.balanceCents - withdrawal.amountCents,
          });
          await storage.createTransaction({
            walletId: wallet.id,
            type: "debit",
            amountCents: withdrawal.amountCents,
            description: "Withdrawal approved",
          });
          const walletContractor = await storage
            .getContractors()
            .then((list) => list.find((c) => c.id === wallet.contractorId));
          if (walletContractor) {
            const walletUser = await storage.getUser(walletContractor.userId);
            if (walletUser)
              sendWithdrawalProcessed(
                walletUser.email,
                walletUser.firstName,
                withdrawal.amountCents,
              ).catch(() => {});
          }
        }

        res.json({ message: "Withdrawal approved" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/withdrawals/:id/reject",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        await storage.updateWithdrawal(req.params.id, {
          status: "rejected",
          resolvedAt: new Date(),
          adminNotes: req.body.reason,
        });
        res.json({ message: "Withdrawal rejected" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/profile",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });
        res.json(contractor);
      } catch (err) {
        next(err);
      }
    },
  );

  app.put(
    "/api/contractor/profile",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const { city, zip, transportTypes, isAvailable } = req.body;
        const updated = await storage.updateContractor(contractor.id, {
          ...(city && { city }),
          ...(zip && { zip }),
          ...(transportTypes && { transportTypes }),
          ...(isAvailable !== undefined && { isAvailable }),
        });
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.put(
    "/api/contractor/availability",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const updated = await storage.updateContractor(contractor.id, {
          isAvailable: req.body.isAvailable,
        });
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/jobs",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const assignmentList = await storage.getAssignmentsByContractorId(
          contractor.id,
        );
        const jobsWithCampaigns = await Promise.all(
          assignmentList.map(async (a) => {
            const campaign = await storage.getCampaign(a.campaignId);
            return { ...a, campaign };
          }),
        );

        res.json(jobsWithCampaigns);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/jobs/:assignmentId",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const assignment = await storage.getAssignment(req.params.assignmentId);
        if (!assignment)
          return res.status(404).json({ message: "Assignment not found" });

        const campaign = await storage.getCampaign(assignment.campaignId);
        const sessions = await storage.getGpsSessionsByAssignmentId(
          assignment.id,
        );

        res.json({ ...assignment, campaign, gpsSessions: sessions });
      } catch (err) {
        next(err);
      }
    },
  );

  app.put(
    "/api/contractor/jobs/:assignmentId/accept",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const updated = await storage.updateAssignment(
          req.params.assignmentId,
          { acceptedAt: new Date() },
        );
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.put(
    "/api/contractor/jobs/:assignmentId/reject",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const updated = await storage.updateAssignment(
          req.params.assignmentId,
          { rejectedAt: new Date() },
        );
        if (updated) {
          await storage.updateCampaign(updated.campaignId, {
            status: "pending_assignment",
          });
        }
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:assignmentId/start",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const assignment = await storage.getAssignment(req.params.assignmentId);
        if (!assignment)
          return res.status(404).json({ message: "Assignment not found" });

        const session = await storage.createGpsSession({
          assignmentId: assignment.id,
          startTime: new Date(),
          dayNumber: 1,
        });

        await storage.updateAssignment(assignment.id, {
          startedAt: new Date(),
        });
        await storage.updateCampaign(assignment.campaignId, {
          status: "in_progress",
        });

        res.json({ sessionId: session.id });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:assignmentId/gps-ping",
    requireAuth,
    requireRole("contractor"),
    async (req, res) => {
      try {
        const { lat, lng, speed, timestamp, sessionId } = req.body;

        if (typeof lat !== "number" || typeof lng !== "number") {
          return res.status(400).json({ message: "lat and lng required" });
        }

        const assignment = await storage
          .getAssignment(req.params.assignmentId)
          .catch(() => null);
        if (!assignment) {
          return res.status(404).json({ message: "Assignment not found" });
        }

        if (sessionId) {
          const session = await storage.getGpsSession(sessionId).catch(() => null);
          if (!session)
            return res.status(404).json({ message: "Session not found" });
          const coords = (session.pathCoords || []) as Array<{
            lat: number;
            lng: number;
            speed: number;
            timestamp: string;
          }>;
          coords.push({
            lat,
            lng,
            speed: speed || 0,
            timestamp: timestamp || new Date().toISOString(),
          });
          const anomalies = (session.anomalyFlags || []) as Array<{
            reason: string;
            timestamp: string;
          }>;
          if (speed && speed > 3.58) {
            anomalies.push({
              reason: `Speed exceeded 8mph (${(speed * 2.237).toFixed(1)}mph)`,
              timestamp: timestamp || new Date().toISOString(),
            });
          }
          await storage.updateGpsSession(sessionId, {
            pathCoords: coords,
            anomalyFlags: anomalies,
          });
        } else {
          // Simple ping from Phase 2 client — store in latest session or create one
          const sessions = await storage.getGpsSessionsByAssignmentId(
            req.params.assignmentId,
          );
          let session = sessions[sessions.length - 1];
          if (!session) {
            session = await storage.createGpsSession({
              assignmentId: req.params.assignmentId,
              startTime: new Date(),
              dayNumber: 1,
            });
          }
          const coords = (session.pathCoords || []) as Array<{
            lat: number;
            lng: number;
            timestamp: string;
          }>;
          coords.push({
            lat,
            lng,
            timestamp: timestamp || new Date().toISOString(),
          });
          await storage.updateGpsSession(session.id, { pathCoords: coords });
        }

        res.json({ ok: true });
      } catch (err) {
        console.error("gps-ping error:", err);
        res.status(500).json({ message: "gps-ping failed" });
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:assignmentId/pause",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const { sessionId } = req.body;
        await storage.updateGpsSession(sessionId, { endTime: new Date() });
        const assignment = await storage.getAssignment(req.params.assignmentId);
        if (assignment) {
          await storage.updateCampaign(assignment.campaignId, {
            status: "paused",
          });
        }
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:assignmentId/resume",
    requireAuth,
    requireRole("contractor"),
    async (req, res) => {
      try {
        const assignment = await storage
          .getAssignment(req.params.assignmentId)
          .catch(() => null);
        if (!assignment) {
          return res.status(404).json({ message: "Assignment not found" });
        }

        const existingSessions = await storage.getGpsSessionsByAssignmentId(
          req.params.assignmentId,
        );
        const session = await storage.createGpsSession({
          assignmentId: req.params.assignmentId,
          startTime: new Date(),
          dayNumber: existingSessions.length + 1,
        });

        await storage.updateCampaign(assignment.campaignId, {
          status: "in_progress",
        });

        res.json({ sessionId: session.id });
      } catch (err) {
        console.error("resume error:", err);
        res.status(500).json({ message: "resume failed" });
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:assignmentId/end",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const { endPhotoUrl, notes, sessionId } = req.body;
        const assignment = await storage.getAssignment(req.params.assignmentId);
        if (!assignment)
          return res.status(404).json({ message: "Assignment not found" });

        if (sessionId) {
          const session = await storage.getGpsSession(sessionId);
          if (session) {
            const coords = (session.pathCoords || []) as Array<{
              lat: number;
              lng: number;
              speed: number;
              timestamp: string;
            }>;
            let totalSpeed = 0,
              maxSpd = 0;
            coords.forEach((c) => {
              totalSpeed += c.speed;
              if (c.speed > maxSpd) maxSpd = c.speed;
            });
            const avgSpd = coords.length > 0 ? totalSpeed / coords.length : 0;

            await storage.updateGpsSession(sessionId, {
              endTime: new Date(),
              endPhotoUrl,
              avgSpeed: avgSpd,
              maxSpeed: maxSpd,
            });
          }
        }

        await storage.updateAssignment(assignment.id, {
          completedAt: new Date(),
        });

        const allSessions = await storage.getGpsSessionsByAssignmentId(
          assignment.id,
        );
        await storage.createProofReport({
          campaignId: assignment.campaignId,
          photoUrls: endPhotoUrl ? [endPhotoUrl] : [],
          gpsSummary: {
            totalSessions: allSessions.length,
            totalPoints: allSessions.reduce(
              (sum, s) => sum + ((s.pathCoords as any[])?.length || 0),
              0,
            ),
          },
        });

        await storage.updateCampaign(assignment.campaignId, {
          status: "proof_submitted",
        });

        res.json({ message: "Campaign ended, proof submitted" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/wallet",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const wallet = await storage.getWalletByContractorId(contractor.id);
        res.json(wallet || { balanceCents: 0, totalEarnedCents: 0 });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/wallet/transactions",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const wallet = await storage.getWalletByContractorId(contractor.id);
        if (!wallet) return res.json([]);

        const txns = await storage.getTransactionsByWalletId(wallet.id);
        res.json(txns);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/wallet/withdraw",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        const wallet = await storage.getWalletByContractorId(contractor.id);
        if (!wallet)
          return res.status(400).json({ message: "No wallet found" });

        const { amountCents } = req.body;
        if (!amountCents || amountCents <= 0) {
          return res.status(400).json({ message: "Invalid withdrawal amount" });
        }
        if (amountCents > wallet.balanceCents) {
          return res.status(400).json({ message: "Insufficient balance" });
        }
        if (!contractor.stripeAccountId) {
          return res
            .status(400)
            .json({ message: "Please complete Stripe Connect setup first" });
        }

        const withdrawal = await storage.createWithdrawal({
          walletId: wallet.id,
          amountCents,
        });
        res.json({
          message: "Withdrawal requested. Awaiting admin approval.",
          withdrawalId: withdrawal.id,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/wallet/withdrawals",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });
        const wallet = await storage.getWalletByContractorId(contractor.id);
        if (!wallet) return res.json([]);
        const all = await storage.getWithdrawals();
        const mine = all.filter((w: any) => w.walletId === wallet.id);
        res.json(mine);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:id/submit-proof",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const jobId = req.params.id;
        const { notes } = req.body;
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res
            .status(400)
            .json({ message: "Contractor profile not found" });

        const assignment = await storage.getAssignment(jobId);
        if (!assignment || assignment.contractorId !== contractor.id) {
          return res.status(404).json({ message: "Assignment not found" });
        }

        const photoUrls: string[] = [];
        if (req.files) {
          const uploadsDir = path.join(process.cwd(), "uploads", "proofs");
          if (!fs.existsSync(uploadsDir))
            fs.mkdirSync(uploadsDir, { recursive: true });

          for (const [key, file] of Object.entries(req.files)) {
            if (key.startsWith("photo")) {
              const uploadedFile = Array.isArray(file)
                ? file[0]
                : (file as UploadedFile);
              const fileName = `${crypto.randomUUID()}-${uploadedFile.name}`;
              await uploadedFile.mv(path.join(uploadsDir, fileName));
              photoUrls.push(`/uploads/proofs/${fileName}`);
            }
          }
        }

        const proofReport = await storage.createProofReport({
          campaignId: assignment.campaignId,
          photoUrls,
          gpsSummary: { notes: notes || null },
        });

        await storage.updateCampaign(assignment.campaignId, {
          status: "proof_submitted",
        });

        res.json({
          message: "Proof submitted successfully",
          proofReportId: proofReport.id,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/jobs/:id/complete",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const jobId = req.params.id;
        const { gpsPath, totalDistanceMeters, flyersDelivered } = req.body;
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res
            .status(400)
            .json({ message: "Contractor profile not found" });

        const assignment = await storage.getAssignment(jobId);
        if (!assignment || assignment.contractorId !== contractor.id) {
          return res.status(404).json({ message: "Assignment not found" });
        }

        const sessions = await storage.getGpsSessionsByAssignmentId(jobId);
        const activeSession = sessions[sessions.length - 1];
        if (activeSession) {
          await storage.updateGpsSession(activeSession.id, {
            endTime: new Date(),
            pathCoords: gpsPath || activeSession.pathCoords,
          });
        }

        await storage.updateAssignment(assignment.id, {
          completedAt: new Date(),
        });
        await storage.updateCampaign(assignment.campaignId, {
          status: "proof_submitted",
        });

        res.json({ message: "Job completed successfully" });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/contractor/stripe-connect/start",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });

        if (contractor.stripeAccountId) {
          return res.json({
            message: "Stripe account already exists",
            accountId: contractor.stripeAccountId,
          });
        }

        const account = await createStripeConnectAccount(
          req.user!.email,
          contractor.id,
        );
        await storage.updateContractor(contractor.id, {
          stripeAccountId: account.id,
        });

        const appUrl = process.env.APP_URL || `https://${req.hostname}`;
        const accountLink = await createAccountLink(
          account.id,
          `${appUrl}/app/wallet?stripe=refresh`,
          `${appUrl}/app/wallet?stripe=success`,
        );

        res.json({ accountId: account.id, onboardingUrl: accountLink.url });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/client/campaigns/:id/send-sms",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { phoneNumbers, message, mediaUrl, isDrip, dripCount } = req.body;

        const campaign = await storage.getCampaign(id);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        if (!Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
          return res.status(400).json({ message: "Phone numbers required" });
        }
        if (!message) {
          return res.status(400).json({ message: "Message is required" });
        }

        let results: any[];
        if (isDrip && dripCount > 1) {
          const messages = Array(dripCount).fill(message);
          results = await sendDripCampaign(phoneNumbers, messages, 60);
        } else if (mediaUrl) {
          results = await Promise.all(
            phoneNumbers.map((phone: string) =>
              sendMMS(phone, message, mediaUrl),
            ),
          );
        } else {
          results = await Promise.all(
            phoneNumbers.map((phone: string) => sendSMS(phone, message)),
          );
        }

        await storage.updateCampaign(id, {
          hasSms: true,
          smsMessage: message,
          smsDripCount: isDrip ? dripCount : 1,
          smsMmsUrl: mediaUrl || null,
        });

        res.json({
          message: "SMS sent successfully",
          sent: results.length,
          results,
        });
      } catch (err: any) {
        console.error("SMS send error:", err);
        res.status(500).json({ message: err.message || "Failed to send SMS" });
      }
    },
  );

  app.get("/api/public/campaign-templates", async (req, res, next) => {
    try {
      const templates = await storage.getCampaignTemplates();
      res.json(templates);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/public/campaign-templates/:id", async (req, res, next) => {
    try {
      const template = await storage.getCampaignTemplate(req.params.id);
      if (!template)
        return res.status(404).json({ message: "Template not found" });
      res.json(template);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/public/sms-webhook", async (req, res, next) => {
    try {
      const { from, body, mediaUrl } = handleIncomingSMS(req.body);
      const campaignIdMatch = body?.match(/campaign:(\w+)/i);
      const campaignId = campaignIdMatch ? campaignIdMatch[1] : null;

      if (campaignId) {
        try {
          await storage.createLead({
            campaignId,
            firstName: "SMS Lead",
            phone: from,
            email: null,
            optedInSms: true,
          });
        } catch (e) {}
      }

      res.type("text/xml");
      res.send(
        `<Response><Message>Thank you for your interest! We'll be in touch soon. - FlyerFi</Message></Response>`,
      );
    } catch (err) {
      next(err);
    }
  });

  app.post(
    "/api/admin/withdrawals/:id/process",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { approve, adminNotes } = req.body;

        const allWithdrawals = await storage.getWithdrawals("pending");
        const withdrawal = allWithdrawals.find((w: any) => w.id === id);
        if (!withdrawal)
          return res.status(404).json({ message: "Withdrawal not found" });

        if (approve) {
          const wallet = await getWalletById(withdrawal.walletId);
          if (!wallet)
            return res.status(404).json({ message: "Wallet not found" });

          const contractor = await storage.getContractor(wallet.contractorId);
          if (!contractor || !contractor.stripeAccountId) {
            return res
              .status(400)
              .json({ message: "Contractor has no Stripe account" });
          }

          const { transfer, stripeFee, netAmount } = await processWithdrawal(
            contractor.stripeAccountId,
            withdrawal.amountCents,
            `FlyerFi payout`,
          );

          await storage.updateWallet(wallet.id, {
            balanceCents: wallet.balanceCents - withdrawal.amountCents,
          });
          await storage.createTransaction({
            walletId: wallet.id,
            type: "debit",
            amountCents: withdrawal.amountCents,
            description: `ACH withdrawal processed (Fee: $${(stripeFee / 100).toFixed(2)})`,
          });
          await storage.updateWithdrawal(id, {
            status: "approved",
            resolvedAt: new Date(),
            adminNotes: adminNotes || `Stripe Transfer ID: ${transfer.id}`,
          });

          res.json({
            message: "Withdrawal approved and processed",
            transferId: transfer.id,
            netAmount,
            stripeFee,
          });
        } else {
          await storage.updateWithdrawal(id, {
            status: "rejected",
            resolvedAt: new Date(),
            adminNotes: adminNotes || "Withdrawal rejected by admin",
          });
          res.json({ message: "Withdrawal rejected" });
        }
      } catch (err) {
        next(err);
      }
    },
  );

  app.get("/api/lp/:slug", async (req, res, next) => {
    try {
      const allCampaigns = await storage.getCampaigns();
      const campaign = allCampaigns.find(
        (c) => c.landingPageSlug === req.params.slug,
      );
      if (!campaign || !campaign.landingPageData) {
        return res.status(404).json({ message: "Landing page not found" });
      }
      res.json({
        campaignId: campaign.id,
        ...(campaign.landingPageData as any),
      });
    } catch (err) {
      next(err);
    }
  });

  // Non-API landing page route: return 404 when slug doesn't exist so tests
  // can assert on the HTTP status code (SPA would return 200 for unknown slugs).
  app.get("/lp/:slug", async (req, res, next) => {
    try {
      const allCampaigns = await storage.getCampaigns();
      const campaign = allCampaigns.find(
        (c) => c.landingPageSlug === req.params.slug,
      );
      if (!campaign || !campaign.landingPageData) {
        return res.status(404).send("Not Found");
      }
      next();
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/lp/:slug/submit", async (req, res, next) => {
    try {
      const allCampaigns = await storage.getCampaigns();
      const campaign = allCampaigns.find(
        (c) => c.landingPageSlug === req.params.slug,
      );
      if (!campaign)
        return res.status(404).json({ message: "Campaign not found" });

      const { firstName, phone, email } = req.body;
      const optedInSms = Boolean(req.body?.optedInSms ?? req.body?.smsOptIn);

      await storage.createLead({
        campaignId: campaign.id,
        firstName,
        phone,
        email,
        optedInSms,
      });

      res.json({ success: true, message: `Thanks ${firstName}!` });
    } catch (err) {
      console.error("lp submit error:", err);
      res.status(500).json({ message: "submit failed" });
    }
  });

  app.post("/api/lp/:slug/scan", async (req, res, next) => {
    try {
      const allCampaigns = await storage.getCampaigns();
      const campaign = allCampaigns.find(
        (c) => c.landingPageSlug === req.params.slug,
      );
      if (!campaign)
        return res.status(404).json({ message: "Campaign not found" });

      await storage.createQrScan({
        campaignId: campaign.id,
        deviceType: req.body.deviceType,
        ip: req.ip,
      });

      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/lp/:slug/join-hunt", async (req, res, next) => {
    try {
      const allCampaigns = await storage.getCampaigns();
      const campaign = allCampaigns.find(
        (c) => c.landingPageSlug === req.params.slug,
      );
      if (!campaign)
        return res.status(404).json({ message: "Campaign not found" });

      await storage.createQrScan({
        campaignId: campaign.id,
        deviceType: "resident_hunt_join",
        ip: req.ip,
      });

      res.json({ ok: true, redirect: "/resident/3d" });
    } catch (err) {
      next(err);
    }
  });

  // ─── GAMIFICATION ────────────────────────────────────────────────────────────
  app.get(
    "/api/contractor/achievements",
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });
        const list = await storage.getAchievementsByContractorId(contractor.id);
        res.json(list);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/leaderboard",
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const { period = "all_time" } = req.query;
        const entries = await storage.getLeaderboard(period as string, 100);
        const populated = await Promise.all(
          entries.map(async (entry) => {
            const c = await storage.getContractor(entry.contractorId);
            const u = c ? await storage.getUser(c.userId) : undefined;
            return {
              ...entry,
              contractorName: u ? `${u.firstName} ${u.lastName}` : "Unknown",
            };
          }),
        );
        res.json(populated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/streak",
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor)
          return res.status(404).json({ message: "Contractor not found" });
        const streak = await storage.getStreak(contractor.id);
        res.json(
          streak || {
            currentStreak: 0,
            longestStreak: 0,
            bonusMultiplier: 1.0,
          },
        );
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/contractor/gamification-overview",
    requireAuth,
    requireRole("contractor"),
    async (req, res, next) => {
      try {
        const contractor = await storage.getContractorByUserId(req.user!.id);
        if (!contractor) return res.status(404).json({ message: "Contractor not found" });

        const [achievements, streak, ratings, assignments] = await Promise.all([
          storage.getAchievementsByContractorId(contractor.id),
          storage.getStreak(contractor.id),
          storage.getRatingsByContractorId(contractor.id),
          storage.getAssignmentsByContractorId(contractor.id),
        ]);

        const avgRating = ratings.length
          ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length
          : 0;

        const completedAssignments = assignments.filter(a => a.status === "completed");
        const uniqueCampaignIds = [...new Set(completedAssignments.map(a => a.campaignId))];
        const zones = uniqueCampaignIds.length > 0
          ? uniqueCampaignIds.map((_, i) => `Zone ${String.fromCharCode(65 + (i % 26))}`)
          : [contractor.city || "Home Zone"];

        res.json({
          badges: achievements,
          streak: streak || { currentStreak: 0, longestStreak: 0, bonusMultiplier: 1.0 },
          territory: {
            homeZone: `${contractor.city}, ${contractor.state}`,
            zonesCompleted: completedAssignments.length,
            uniqueZones: Math.min(zones.length, 5),
            zoneLabels: zones.slice(0, 5),
          },
          stats: {
            totalDeliveries: contractor.totalJobsCompleted,
            reliabilityScore: contractor.reliabilityScore,
            avgRating: parseFloat(avgRating.toFixed(2)),
            ratingsCount: ratings.length,
            level: Math.floor(contractor.totalJobsCompleted / 10) + 1,
            xpTotal: contractor.totalJobsCompleted * 50,
          },
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/client/campaigns/:id/rate",
    requireRole("client"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const { rating, feedback } = req.body;
        if (!rating || rating < 1 || rating > 5)
          return res.status(400).json({ message: "Rating must be 1-5" });
        const campaign = await storage.getCampaign(id);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });
        const assignments = await storage.getAssignmentsByCampaignId(id);
        if (assignments.length === 0)
          return res.status(400).json({ message: "No contractor assigned" });
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res.status(404).json({ message: "Client not found" });
        const result = await storage.createRating({
          campaignId: id,
          contractorId: assignments[0].contractorId,
          clientId: client.id,
          rating,
          feedback: feedback || null,
        });
        res.json({ message: "Rating submitted", rating: result });
      } catch (err) {
        next(err);
      }
    },
  );

  // ─── CAMPAIGN ANALYTICS ──────────────────────────────────────────────────────
  app.get(
    "/api/client/campaigns/:id/analytics",
    requireRole("client"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const campaign = await storage.getCampaign(id);
        if (!campaign)
          return res.status(404).json({ message: "Campaign not found" });

        const qrScans = await storage.getQrScansByCampaignId(id);
        const leads = await storage.getLeadsByCampaignId(id);

        const hourlyMap = new Map<number, number>();
        for (let i = 0; i < 24; i++) hourlyMap.set(i, 0);
        qrScans.forEach((scan) => {
          const hour = new Date(scan.scannedAt).getHours();
          hourlyMap.set(hour, (hourlyMap.get(hour) || 0) + 1);
        });
        const hourlyDistribution = Array.from(hourlyMap.entries()).map(
          ([hour, scans]) => ({
            hour: `${hour}:00`,
            scans,
          }),
        );

        const deviceMap = new Map<string, number>();
        qrScans.forEach((scan) => {
          const device = scan.deviceType || "unknown";
          deviceMap.set(device, (deviceMap.get(device) || 0) + 1);
        });
        const deviceBreakdown = Array.from(deviceMap.entries()).map(
          ([name, value]) => ({ name, value }),
        );

        const conversionRate =
          qrScans.length > 0 ? leads.length / qrScans.length : 0;

        const gpsSession =
          (await storage.getAssignmentsByCampaignId(id)).length > 0
            ? await storage.getGpsSessionsByAssignmentId(
                (await storage.getAssignmentsByCampaignId(id))[0].id,
              )
            : [];
        const totalDistance = gpsSession.reduce(
          (sum, s) => sum + ((s.pathCoords as any[])?.length || 0),
          0,
        );

        res.json({
          campaign,
          qrScans,
          leads,
          hourlyDistribution,
          deviceBreakdown,
          conversionRate,
          totalDistance,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  // ─── ADMIN ANALYTICS ─────────────────────────────────────────────────────────
  app.get(
    "/api/admin/analytics",
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const allCampaigns = await storage.getCampaigns();
        const allContractors = await storage.getContractors();

        const revenueByMonth: Record<string, number> = {};
        allCampaigns
          .filter((c) => c.paidAt)
          .forEach((c) => {
            const month = new Date(c.paidAt!).toLocaleString("default", {
              month: "short",
              year: "2-digit",
            });
            revenueByMonth[month] =
              (revenueByMonth[month] || 0) + c.totalPriceCents;
          });
        const revenueChart = Object.entries(revenueByMonth).map(
          ([month, revenue]) => ({ month, revenue: revenue / 100 }),
        );

        const statusCounts: Record<string, number> = {};
        allCampaigns.forEach((c) => {
          statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
        });
        const statusChart = Object.entries(statusCounts).map(
          ([name, value]) => ({ name, value }),
        );

        const topContractors = await Promise.all(
          allContractors
            .sort((a, b) => b.totalJobsCompleted - a.totalJobsCompleted)
            .slice(0, 5)
            .map(async (c) => {
              const u = await storage.getUser(c.userId);
              const avg = await storage.getAverageRating(c.id);
              return {
                name: u ? `${u.firstName} ${u.lastName}` : "Unknown",
                jobs: c.totalJobsCompleted,
                score: c.reliabilityScore,
                rating: avg,
              };
            }),
        );

        const totalRevenue = allCampaigns
          .filter((c) => c.paidAt)
          .reduce((sum, c) => sum + c.totalPriceCents, 0);
        const totalCampaigns = allCampaigns.length;
        const completedCampaigns = allCampaigns.filter(
          (c) => c.status === "completed",
        ).length;
        const avgCampaignValue =
          totalCampaigns > 0 ? totalRevenue / totalCampaigns : 0;

        res.json({
          revenueChart,
          statusChart,
          topContractors,
          totalRevenue,
          totalCampaigns,
          completedCampaigns,
          avgCampaignValue,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  // ─── BULK ADMIN OPERATIONS ───────────────────────────────────────────────────
  app.post(
    "/api/admin/campaigns/bulk",
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { ids, action, assignTo } = req.body as {
          ids: string[];
          action: string;
          assignTo?: string;
        };
        if (!ids?.length || !action)
          return res.status(400).json({ message: "ids and action required" });

        const results = await Promise.all(
          ids.map(async (id) => {
            if (action === "approve") {
              return storage.updateCampaign(id, {
                status: "pending_assignment",
              });
            } else if (action === "cancel") {
              return storage.updateCampaign(id, { status: "cancelled" });
            } else if (action === "assign" && assignTo) {
              const contractor = await storage.getContractor(assignTo);
              if (!contractor) return null;
              const campaign = await storage.getCampaign(id);
              if (!campaign) return null;
              const earning = Math.round(campaign.totalPriceCents * 0.7);
              await storage.createAssignment({
                campaignId: id,
                contractorId: assignTo,
                contractorEarningsCents: earning,
                pickupLocation: "TBD",
                pickupAddress: "TBD",
                timeline: "ASAP",
              });
              return storage.updateCampaign(id, { status: "assigned" });
            }
            return null;
          }),
        );

        res.json({ updated: results.filter(Boolean).length });
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/admin/contractors/bulk",
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { ids, action } = req.body as {
          ids: string[];
          action: "approve" | "reject" | "suspend";
        };
        if (!ids?.length || !action)
          return res.status(400).json({ message: "ids and action required" });

        const statusMap: Record<string, string> = {
          approve: "approved",
          reject: "rejected",
          suspend: "suspended",
        };
        const newStatus = statusMap[action];
        if (!newStatus)
          return res.status(400).json({ message: "Invalid action" });

        await Promise.all(
          ids.map((id) =>
            storage.updateContractor(id, { status: newStatus as any }),
          ),
        );
        res.json({ updated: ids.length });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get("/api/notifications", requireAuth, async (req, res, next) => {
    try {
      const notifs = await storage.getNotificationsByUserId(req.user!.id);
      res.json(notifs);
    } catch (err) {
      next(err);
    }
  });

  app.put(
    "/api/notifications/:id/read",
    requireAuth,
    async (req, res, next) => {
      try {
        await storage.markNotificationRead(req.params.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  app.put(
    "/api/notifications/read-all",
    requireAuth,
    async (req, res, next) => {
      try {
        await storage.markAllNotificationsRead(req.user!.id);
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    },
  );

  // ============================================
  // CLIENT GAMIFICATION ROUTES
  // ============================================

  type ClientPeriod = "all_time" | "monthly" | "weekly";

  type ClientCampaignMetric = {
    campaignId: string;
    clientId: string;
    businessName: string;
    createdAt: Date;
    homesReached: number;
    scans: number;
    leads: number;
    avgRoi: number;
    contractorRating: number | null;
    successful: boolean;
  };

  type ClientAggregate = {
    clientId: string;
    businessName: string;
    totalCampaigns: number;
    totalHomesReached: number;
    totalScans: number;
    totalLeads: number;
    avgRoi: number;
    avgContractorRating: number | null;
    maxHomesSingleCampaign: number;
    maxScansSingleCampaign: number;
    successfulCampaignStreak: number;
    compositeScore: number;
  };

  function cgRound1(value: number) {
    return Math.round(value * 10) / 10;
  }

  function cgGetPeriodStart(period: ClientPeriod): Date | null {
    if (period === "all_time") return null;
    const now = new Date();
    const start = new Date(now);
    if (period === "monthly") start.setDate(now.getDate() - 30);
    else start.setDate(now.getDate() - 7);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  function cgCalcStreak(rows: ClientCampaignMetric[]) {
    const sorted = [...rows].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    let streak = 0;
    for (const row of sorted) {
      if (row.successful) streak++;
      else break;
    }
    return streak;
  }

  function cgAggregate(rows: ClientCampaignMetric[]): ClientAggregate[] {
    const grouped = new Map<string, ClientCampaignMetric[]>();
    for (const row of rows) {
      if (!grouped.has(row.clientId)) grouped.set(row.clientId, []);
      grouped.get(row.clientId)!.push(row);
    }
    const aggregates: ClientAggregate[] = [];
    for (const [clientId, clientRows] of grouped.entries()) {
      const totalCampaigns = clientRows.length;
      const totalHomesReached = clientRows.reduce(
        (s, r) => s + r.homesReached,
        0,
      );
      const totalScans = clientRows.reduce((s, r) => s + r.scans, 0);
      const totalLeads = clientRows.reduce((s, r) => s + r.leads, 0);
      const avgRoi =
        clientRows.length > 0
          ? cgRound1(
              clientRows.reduce((s, r) => s + r.avgRoi, 0) / clientRows.length,
            )
          : 0;
      const ratings = clientRows
        .map((r) => r.contractorRating)
        .filter((v): v is number => v !== null);
      const avgContractorRating =
        ratings.length > 0
          ? cgRound1(ratings.reduce((a, b) => a + b, 0) / ratings.length)
          : null;
      const maxHomesSingleCampaign = Math.max(
        ...clientRows.map((r) => r.homesReached),
        0,
      );
      const maxScansSingleCampaign = Math.max(
        ...clientRows.map((r) => r.scans),
        0,
      );
      const successfulCampaignStreak = cgCalcStreak(clientRows);
      const compositeScore =
        totalCampaigns * 10 + totalScans * 1 + totalLeads * 15 + avgRoi * 20;
      aggregates.push({
        clientId,
        businessName: clientRows[0]?.businessName ?? "Unknown Business",
        totalCampaigns,
        totalHomesReached,
        totalScans,
        totalLeads,
        avgRoi,
        avgContractorRating,
        maxHomesSingleCampaign,
        maxScansSingleCampaign,
        successfulCampaignStreak,
        compositeScore,
      });
    }
    return aggregates.sort((a, b) => b.compositeScore - a.compositeScore);
  }

  async function cgLoadMetrics(
    period: ClientPeriod,
  ): Promise<ClientCampaignMetric[]> {
    const startDate = cgGetPeriodStart(period);
    const campaignRows = await db
      .select({
        campaignId: schema.campaigns.id,
        clientId: schema.campaigns.clientId,
        businessName: schema.clients.businessName,
        createdAt: schema.campaigns.createdAt,
        homesReached: schema.campaigns.estimatedHomes,
        totalPriceCents: schema.campaigns.totalPriceCents,
      })
      .from(schema.campaigns)
      .innerJoin(
        schema.clients,
        eq(schema.campaigns.clientId, schema.clients.id),
      )
      .where(
        startDate
          ? and(
              eq(schema.campaigns.status, "completed"),
              sql`${schema.campaigns.createdAt} >= ${startDate}`,
            )
          : eq(schema.campaigns.status, "completed"),
      );
    if (campaignRows.length === 0) return [];
    const campaignIds = campaignRows.map((r) => r.campaignId);

    const scanRows = await db
      .select({
        campaignId: schema.qrScans.campaignId,
        scanCount: sql<number>`count(*)::int`,
      })
      .from(schema.qrScans)
      .where(inArray(schema.qrScans.campaignId, campaignIds))
      .groupBy(schema.qrScans.campaignId);
    const scanMap = new Map(
      scanRows.map((r) => [r.campaignId, Number(r.scanCount ?? 0)]),
    );

    const leadRows = await db
      .select({
        campaignId: schema.leads.campaignId,
        leadCount: sql<number>`count(*)::int`,
      })
      .from(schema.leads)
      .where(inArray(schema.leads.campaignId, campaignIds))
      .groupBy(schema.leads.campaignId);
    const leadMap = new Map(
      leadRows.map((r) => [r.campaignId, Number(r.leadCount ?? 0)]),
    );

    const ratingRows = await db
      .select({
        campaignId: schema.contractorRatings.campaignId,
        avgRating: sql<number>`round(avg(${schema.contractorRatings.rating})::numeric, 1)`,
      })
      .from(schema.contractorRatings)
      .where(inArray(schema.contractorRatings.campaignId, campaignIds))
      .groupBy(schema.contractorRatings.campaignId);
    const ratingMap = new Map(
      ratingRows.map((r) => [
        r.campaignId,
        r.avgRating == null ? null : Number(r.avgRating),
      ]),
    );

    return campaignRows.map((row) => {
      const scans = scanMap.get(row.campaignId) ?? 0;
      const leads = leadMap.get(row.campaignId) ?? 0;
      const costDollars = Number(row.totalPriceCents ?? 0) / 100;
      const avgRoi =
        costDollars > 0 ? cgRound1((leads * 25 + scans * 2) / costDollars) : 0;
      return {
        campaignId: row.campaignId,
        clientId: row.clientId,
        businessName: row.businessName,
        createdAt: new Date(row.createdAt),
        homesReached: Number(row.homesReached ?? 0),
        scans,
        leads,
        avgRoi,
        contractorRating: ratingMap.get(row.campaignId) ?? null,
        successful: scans >= 10 || leads >= 1,
      };
    });
  }

  app.get(
    "/api/client/gamification-stats",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res
            .status(401)
            .json({ success: false, message: "Unauthorized" });
        const rows = await cgLoadMetrics("all_time");
        const aggregates = cgAggregate(rows);
        const mine = aggregates.find((x) => x.clientId === client.id);
        const rank = mine
          ? aggregates.findIndex((x) => x.clientId === client.id) + 1
          : aggregates.length + 1;
        return res.json({
          totalCampaigns: mine?.totalCampaigns ?? 0,
          totalHomesReached: mine?.totalHomesReached ?? 0,
          totalScans: mine?.totalScans ?? 0,
          totalLeads: mine?.totalLeads ?? 0,
          avgRoi: mine?.avgRoi ?? 0,
          rank,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/client/achievements",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        if (!client)
          return res
            .status(401)
            .json({ success: false, message: "Unauthorized" });
        const rows = await cgLoadMetrics("all_time");
        const aggregates = cgAggregate(rows);
        const mine = aggregates.find((x) => x.clientId === client.id);
        if (!mine) return res.json([]);
        const leaderboardRank =
          aggregates.findIndex((x) => x.clientId === client.id) + 1 || 9999;
        const unlockedAt = new Date().toISOString();
        const earned: Array<{
          id: string;
          type: string;
          name: string;
          description: string;
          icon: string;
          tier: string;
          unlockedAt: string;
        }> = [];
        if (mine.totalCampaigns >= 1)
          earned.push({
            id: `first-campaign-${client.id}`,
            type: "milestone",
            name: "First Campaign",
            description: "Create your first campaign",
            icon: "🎯",
            tier: "bronze",
            unlockedAt,
          });
        if (mine.maxHomesSingleCampaign >= 100)
          earned.push({
            id: `century-${client.id}`,
            type: "performance",
            name: "Century",
            description: "Reach 100 homes in a single campaign",
            icon: "💯",
            tier: "silver",
            unlockedAt,
          });
        if (mine.maxScansSingleCampaign >= 50)
          earned.push({
            id: `viral-${client.id}`,
            type: "performance",
            name: "Viral",
            description: "Get 50+ QR scans on one campaign",
            icon: "📊",
            tier: "silver",
            unlockedAt,
          });
        if (
          mine.avgContractorRating !== null &&
          mine.avgContractorRating >= 5.0
        )
          earned.push({
            id: `five-star-${client.id}`,
            type: "quality",
            name: "5-Star Client",
            description: "Maintain 5.0 average contractor rating",
            icon: "🌟",
            tier: "gold",
            unlockedAt,
          });
        if (mine.successfulCampaignStreak >= 3)
          earned.push({
            id: `hot-streak-${client.id}`,
            type: "streak",
            name: "Hot Streak",
            description: "3 successful campaigns in a row",
            icon: "🔥",
            tier: "gold",
            unlockedAt,
          });
        if (leaderboardRank <= 10)
          earned.push({
            id: `top-10-${client.id}`,
            type: "rank",
            name: "Top 10",
            description: "Reach top 10 on the leaderboard",
            icon: "👑",
            tier: "platinum",
            unlockedAt,
          });
        return res.json(earned);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/client/leaderboard",
    requireAuth,
    requireRole("client"),
    async (req, res, next) => {
      try {
        const client = await storage.getClientByUserId(req.user!.id);
        const rawPeriod = String(req.query.period || "all_time");
        const period: ClientPeriod =
          rawPeriod === "weekly" || rawPeriod === "monthly"
            ? rawPeriod
            : "all_time";
        const rows = await cgLoadMetrics(period);
        const aggregates = cgAggregate(rows);
        return res.json(
          aggregates.map((entry, index) => ({
            rank: index + 1,
            businessName: entry.businessName,
            totalCampaigns: entry.totalCampaigns,
            totalScans: entry.totalScans,
            totalLeads: entry.totalLeads,
            avgRoi: entry.avgRoi,
            isCurrentUser: client ? entry.clientId === client.id : false,
          })),
        );
      } catch (err) {
        next(err);
      }
    },
  );

  // ============================================
  // SCAVENGER HUNT (RESIDENT) ROUTES
  // ============================================

  app.post("/api/public/hunt/join", async (req, res, next) => {
    try {
      const { name, email, phone } = req.body ?? {};
      if (!name || !email)
        return res
          .status(400)
          .json({ success: false, message: "Name and email required" });
      const normalizedEmail = String(email).toLowerCase().trim();
      const existing = await db
        .select()
        .from(schema.huntParticipants)
        .where(eq(schema.huntParticipants.email, normalizedEmail))
        .limit(1);
      if (existing.length > 0)
        return res.json({
          success: true,
          participant: existing[0],
          message: "Already joined",
        });
      const id = crypto.randomUUID();
      await db.insert(schema.huntParticipants).values({
        id,
        name: String(name).trim(),
        email: normalizedEmail,
        phone: phone ? String(phone).trim() : null,
        totalPoints: 0,
        totalScans: 0,
        uniqueBusinesses: 0,
        tier: "bronze",
        prizesClaimed: 0,
        xpTotal: 0,
        level: 1,
        currentStreak: 0,
        longestStreak: 0,
        lastScanDate: null,
        lastScanAt: null,
        createdAt: new Date(),
      });
      await db.insert(schema.huntStampBoards).values({
        id: crypto.randomUUID(),
        participantId: id,
        boardNumber: 1,
        slotsFilled: 0,
        slotsTotal: 6,
        completedCount: 0,
        updatedAt: new Date(),
      });
      const participant = await db
        .select()
        .from(schema.huntParticipants)
        .where(eq(schema.huntParticipants.id, id))
        .limit(1);
      return res.json({
        success: true,
        participant: participant[0],
        message: "Joined successfully",
      });
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/public/hunt/leaderboard", async (_req, res, next) => {
    try {
      const rows = await db
        .select()
        .from(schema.huntParticipants)
        .orderBy(
          desc(schema.huntParticipants.totalPoints),
          desc(schema.huntParticipants.xpTotal),
        );
      const data = rows.slice(0, 50).map((row, index) => ({
        name: row.name,
        totalPoints: row.totalPoints,
        totalScans: row.totalScans,
        uniqueBusinesses: row.uniqueBusinesses,
        tier: row.tier,
        rank: index + 1,
      }));
      return res.json(data);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/public/hunt/prizes", async (req, res, next) => {
    try {
      const prizes = await db
        .select()
        .from(schema.huntPrizes)
        .where(eq(schema.huntPrizes.isActive, true))
        .orderBy(asc(schema.huntPrizes.pointsRequired));
      res.json(prizes);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/public/hunt/progress", async (req, res, next) => {
    try {
      const email = String(req.query.email || "")
        .toLowerCase()
        .trim();
      if (!email)
        return res
          .status(400)
          .json({ success: false, message: "Email required" });
      const participantRows = await db
        .select()
        .from(schema.huntParticipants)
        .where(eq(schema.huntParticipants.email, email))
        .limit(1);
      if (participantRows.length === 0)
        return res
          .status(404)
          .json({ success: false, message: "Participant not found" });
      const participant = participantRows[0];
      const today = toDateOnly();
      const leaderboard = await db
        .select()
        .from(schema.huntParticipants)
        .orderBy(
          desc(schema.huntParticipants.totalPoints),
          desc(schema.huntParticipants.xpTotal),
        );
      const rankIndex = leaderboard.findIndex((p) => p.id === participant.id);
      const rank = rankIndex >= 0 ? rankIndex + 1 : leaderboard.length + 1;
      const boardRows = await db
        .select()
        .from(schema.huntStampBoards)
        .where(eq(schema.huntStampBoards.participantId, participant.id))
        .limit(1);
      const board = boardRows[0] || {
        slotsFilled: 0,
        slotsTotal: 6,
        completedCount: 0,
        boardNumber: 1,
      };
      const missions = await db
        .select()
        .from(schema.huntMissions)
        .where(eq(schema.huntMissions.isActive, true));
      const progressRows = await db
        .select()
        .from(schema.huntMissionProgress)
        .where(eq(schema.huntMissionProgress.participantId, participant.id));
      const todayProgressMap = new Map(
        progressRows
          .filter((row) => String(row.progressDate).slice(0, 10) === today)
          .map((row) => [row.missionId, row]),
      );
      const dailyMissions = missions.map((mission) => {
        const progress = todayProgressMap.get(mission.id);
        return {
          code: mission.code,
          title: mission.title,
          description: mission.description,
          progress: progress?.progressValue ?? 0,
          goal: mission.goalValue,
          completed: progress?.completed ?? false,
          rewardPoints: mission.rewardPoints,
          rewardXp: mission.rewardXp,
        };
      });
      let nextTierPoints = 1000;
      if (participant.totalPoints < 250) nextTierPoints = 250;
      else if (participant.totalPoints < 500) nextTierPoints = 500;
      else if (participant.totalPoints < 1000) nextTierPoints = 1000;
      return res.json({
        success: true,
        name: participant.name,
        email: participant.email,
        totalPoints: participant.totalPoints,
        totalScans: participant.totalScans,
        uniqueBusinesses: participant.uniqueBusinesses,
        tier: participant.tier,
        nextTierPoints,
        rank,
        xpTotal: participant.xpTotal,
        level: participant.level,
        currentStreak: participant.currentStreak,
        longestStreak: participant.longestStreak,
        stampBoard: {
          filled: board.slotsFilled,
          total: board.slotsTotal,
          completedCount: board.completedCount,
          boardNumber: board.boardNumber,
        },
        dailyMissions,
      });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/public/hunt/scan", async (req, res) => {
    try {
      const { email, campaignId } = req.body ?? {};
      if (!email || !campaignId)
        return res
          .status(400)
          .json({ success: false, message: "Email and campaignId required" });
      const normalizedEmail = String(email).toLowerCase().trim();
      const today = toDateOnly();

      const response = await db.transaction(async (tx) => {
        const participants = await tx
          .select()
          .from(schema.huntParticipants)
          .where(eq(schema.huntParticipants.email, normalizedEmail))
          .limit(1);
        if (participants.length === 0)
          return {
            status: 404,
            body: { success: false, message: "Participant not found" },
          };
        const participant = participants[0];

        const existingScan = await tx
          .select()
          .from(schema.huntScans)
          .where(
            and(
              eq(schema.huntScans.participantId, participant.id),
              eq(schema.huntScans.campaignId, String(campaignId)),
            ),
          )
          .limit(1);
        if (existingScan.length > 0) {
          return {
            status: 200,
            body: {
              success: true,
              message: "Already scanned",
              reward: {
                pointsGained: 0,
                xpGained: 0,
                stampGained: 0,
                missionsCompleted: [],
                bonusEvent: null,
                streak: {
                  current: participant.currentStreak ?? 0,
                  longest: participant.longestStreak ?? 0,
                  maintained: false,
                },
                stampBoard: {
                  filled: 0,
                  total: 6,
                  completedBoard: false,
                  completedCount: 0,
                },
                totals: {
                  totalPoints: participant.totalPoints,
                  totalScans: participant.totalScans,
                  uniqueBusinesses: participant.uniqueBusinesses,
                  xpTotal: participant.xpTotal ?? 0,
                  level: participant.level ?? 1,
                  tier: participant.tier,
                },
                nextAction: {
                  type: "ALREADY_SCANNED",
                  message: "You already scanned this campaign",
                },
              },
            },
          };
        }

        const hadScanToday =
          participant.lastScanDate &&
          String(participant.lastScanDate).slice(0, 10) === today;
        let pointsEarned = 10,
          bonusPoints = 0,
          xpEarned = 15,
          stampEarned = 1;
        if (participant.totalScans === 0) bonusPoints += 20;
        if ((participant.totalScans + 1) % 10 === 0) bonusPoints += 50;
        const nextStreak = getNextStreak(
          participant.lastScanDate ?? null,
          today,
          participant.currentStreak ?? 0,
        );
        if (nextStreak >= 3) bonusPoints += 2;
        if (!hadScanToday && nextStreak >= 7) bonusPoints += 5;
        const bonusEvent = rollBonusEvent();
        if (bonusEvent) bonusPoints += bonusEvent.points;

        let stampBoards = await tx
          .select()
          .from(schema.huntStampBoards)
          .where(eq(schema.huntStampBoards.participantId, participant.id))
          .limit(1);
        if (stampBoards.length === 0) {
          await tx
            .insert(schema.huntStampBoards)
            .values({
              id: crypto.randomUUID(),
              participantId: participant.id,
              boardNumber: 1,
              slotsFilled: 0,
              slotsTotal: 6,
              completedCount: 0,
              updatedAt: new Date(),
            });
          stampBoards = await tx
            .select()
            .from(schema.huntStampBoards)
            .where(eq(schema.huntStampBoards.participantId, participant.id))
            .limit(1);
        }
        const board = stampBoards[0];
        let newSlotsFilled = board.slotsFilled + stampEarned;
        let boardCompleted = false,
          newBoardNumber = board.boardNumber,
          newCompletedCount = board.completedCount;
        if (newSlotsFilled >= board.slotsTotal) {
          boardCompleted = true;
          newSlotsFilled = 0;
          newBoardNumber += 1;
          newCompletedCount += 1;
          bonusPoints += 40;
          xpEarned += 25;
        }
        await tx
          .update(schema.huntStampBoards)
          .set({
            slotsFilled: newSlotsFilled,
            boardNumber: newBoardNumber,
            completedCount: newCompletedCount,
            updatedAt: new Date(),
          })
          .where(eq(schema.huntStampBoards.participantId, participant.id));

        await tx.insert(schema.huntScans).values({
          id: crypto.randomUUID(),
          participantId: participant.id,
          campaignId: String(campaignId),
          pointsEarned,
          bonusPoints,
          xpEarned,
          stampEarned,
          wasFirstScanToday: !hadScanToday,
          streakAfterScan: nextStreak,
          bonusEventType: bonusEvent?.type ?? null,
          scanDate: today,
          scannedAt: new Date(),
        });

        const allScans = await tx
          .select({ campaignId: schema.huntScans.campaignId })
          .from(schema.huntScans)
          .where(eq(schema.huntScans.participantId, participant.id));
        const uniqueBusinesses = new Set(allScans.map((s) => s.campaignId))
          .size;
        let newTotalPoints =
          participant.totalPoints + pointsEarned + bonusPoints;
        const newTotalScans = participant.totalScans + 1;
        let newXpTotal = (participant.xpTotal ?? 0) + xpEarned;
        let newLevel = calculateLevel(newXpTotal);
        let newTier = getTier(newTotalPoints);
        const newLongestStreak = Math.max(
          participant.longestStreak ?? 0,
          nextStreak,
        );
        await tx
          .update(schema.huntParticipants)
          .set({
            totalPoints: newTotalPoints,
            totalScans: newTotalScans,
            uniqueBusinesses,
            tier: newTier,
            xpTotal: newXpTotal,
            level: newLevel,
            currentStreak: nextStreak,
            longestStreak: newLongestStreak,
            lastScanAt: new Date(),
            lastScanDate: today,
          })
          .where(eq(schema.huntParticipants.id, participant.id));

        const activeMissions = await tx
          .select()
          .from(schema.huntMissions)
          .where(eq(schema.huntMissions.isActive, true));
        const completedMissions: Array<{
          code: string;
          title: string;
          rewardPoints: number;
          rewardXp: number;
        }> = [];

        for (const mission of activeMissions) {
          let progressValue = 0;
          if (mission.goalType === "scans") {
            const todayScans = await tx
              .select()
              .from(schema.huntScans)
              .where(
                and(
                  eq(schema.huntScans.participantId, participant.id),
                  eq(schema.huntScans.scanDate, today),
                ),
              );
            progressValue = todayScans.length;
          } else if (mission.goalType === "unique_businesses") {
            const todayScans = await tx
              .select({ campaignId: schema.huntScans.campaignId })
              .from(schema.huntScans)
              .where(
                and(
                  eq(schema.huntScans.participantId, participant.id),
                  eq(schema.huntScans.scanDate, today),
                ),
              );
            progressValue = new Set(todayScans.map((s) => s.campaignId)).size;
          }
          const existingProgress = await tx
            .select()
            .from(schema.huntMissionProgress)
            .where(
              and(
                eq(schema.huntMissionProgress.participantId, participant.id),
                eq(schema.huntMissionProgress.missionId, mission.id),
                eq(schema.huntMissionProgress.progressDate, today),
              ),
            )
            .limit(1);
          const completed = progressValue >= mission.goalValue;
          if (existingProgress.length === 0) {
            await tx
              .insert(schema.huntMissionProgress)
              .values({
                id: crypto.randomUUID(),
                participantId: participant.id,
                missionId: mission.id,
                progressDate: today,
                progressValue,
                completed,
                completedAt: completed ? new Date() : null,
              });
            if (completed)
              completedMissions.push({
                code: mission.code,
                title: mission.title,
                rewardPoints: mission.rewardPoints,
                rewardXp: mission.rewardXp,
              });
          } else {
            const alreadyCompleted = existingProgress[0].completed;
            await tx
              .update(schema.huntMissionProgress)
              .set({
                progressValue,
                completed,
                completedAt: completed
                  ? new Date()
                  : existingProgress[0].completedAt,
              })
              .where(eq(schema.huntMissionProgress.id, existingProgress[0].id));
            if (completed && !alreadyCompleted)
              completedMissions.push({
                code: mission.code,
                title: mission.title,
                rewardPoints: mission.rewardPoints,
                rewardXp: mission.rewardXp,
              });
          }
        }

        let missionRewardPoints = 0,
          missionRewardXp = 0;
        for (const m of completedMissions) {
          missionRewardPoints += m.rewardPoints;
          missionRewardXp += m.rewardXp;
        }
        if (missionRewardPoints > 0 || missionRewardXp > 0) {
          newTotalPoints += missionRewardPoints;
          newXpTotal += missionRewardXp;
          newLevel = calculateLevel(newXpTotal);
          newTier = getTier(newTotalPoints);
          await tx
            .update(schema.huntParticipants)
            .set({
              totalPoints: newTotalPoints,
              xpTotal: newXpTotal,
              level: newLevel,
              tier: newTier,
            })
            .where(eq(schema.huntParticipants.id, participant.id));
        }

        return {
          status: 200,
          body: {
            success: true,
            message: "Scan recorded!",
            reward: {
              pointsGained: pointsEarned + bonusPoints + missionRewardPoints,
              xpGained: xpEarned + missionRewardXp,
              stampGained: stampEarned,
              bonusEvent,
              streak: {
                current: nextStreak,
                longest: newLongestStreak,
                maintained: true,
              },
              stampBoard: {
                filled: newSlotsFilled,
                total: board.slotsTotal,
                completedBoard: boardCompleted,
                completedCount: newCompletedCount,
              },
              missionsCompleted: completedMissions,
              totals: {
                totalPoints: newTotalPoints,
                totalScans: newTotalScans,
                uniqueBusinesses,
                xpTotal: newXpTotal,
                level: newLevel,
                tier: newTier,
              },
              nextAction: {
                type:
                  newSlotsFilled === board.slotsTotal - 1
                    ? "STAMP_CLOSE"
                    : "KEEP_HUNTING",
                message:
                  newSlotsFilled === board.slotsTotal - 1
                    ? "1 more scan to complete your board!"
                    : "Keep hunting to earn more rewards",
              },
            },
          },
        };
      });

      return res.status(response.status).json(response.body);
    } catch (err: any) {
      console.error("hunt scan error:", err);
      return res
        .status(500)
        .json({
          success: false,
          message: "Unable to record scan right now",
          error:
            process.env.NODE_ENV === "development"
              ? String(err?.message ?? err)
              : undefined,
        });
    }
  });

  // ============================================
  // ADMIN GAMIFICATION ROUTES
  // ============================================

  app.get(
    "/api/admin/gamification/stats",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const contractors = await db.select().from(schema.contractors);
        const contractorAchievements = await db
          .select()
          .from(schema.achievements);
        const streaks = await db.select().from(schema.streaks);
        const contractorStats = {
          totalActive: contractors.filter((c) => c.status === "approved")
            .length,
          withAchievements: new Set(
            contractorAchievements.map((a) => a.contractorId),
          ).size,
          avgAchievementsPerContractor:
            contractorAchievements.length / Math.max(contractors.length, 1),
          longestStreak: Math.max(...streaks.map((s) => s.longestStreak), 0),
        };
        const clients = await db.select().from(schema.clients);
        const campaigns = await db.select().from(schema.campaigns);
        const clientAchievements = await db
          .select()
          .from(schema.clientAchievements);
        const clientStats = {
          totalActive: clients.length,
          withAchievements: new Set(clientAchievements.map((a) => a.clientId))
            .size,
          avgCampaignsPerClient: campaigns.length / Math.max(clients.length, 1),
        };
        const huntParticipants = await db
          .select()
          .from(schema.huntParticipants);
        const huntScans = await db.select().from(schema.huntScans);
        const huntRedemptions = await db.select().from(schema.huntRedemptions);
        const residentStats = {
          totalParticipants: huntParticipants.length,
          totalScans: huntScans.length,
          avgPointsPerParticipant:
            huntParticipants.reduce((sum, p) => sum + p.totalPoints, 0) /
            Math.max(huntParticipants.length, 1),
          prizesRedeemed: huntRedemptions.length,
        };
        res.json({
          contractors: contractorStats,
          clients: clientStats,
          residents: residentStats,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/gamification/contractor-leaderboard",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const leaderboard = await db
          .select({
            rank: schema.leaderboard.rank,
            name: sql<string>`${schema.contractors.firstName} || ' ' || ${schema.contractors.lastName}`,
            score: schema.leaderboard.totalFlyersDelivered,
            achievements: sql<number>`COUNT(${schema.achievements.id})`,
            contractorId: schema.leaderboard.contractorId,
          })
          .from(schema.leaderboard)
          .leftJoin(
            schema.contractors,
            eq(schema.leaderboard.contractorId, schema.contractors.id),
          )
          .leftJoin(
            schema.achievements,
            eq(schema.contractors.id, schema.achievements.contractorId),
          )
          .where(eq(schema.leaderboard.period, "all_time"))
          .groupBy(
            schema.leaderboard.rank,
            schema.contractors.firstName,
            schema.contractors.lastName,
            schema.leaderboard.totalFlyersDelivered,
            schema.leaderboard.contractorId,
          )
          .orderBy(asc(schema.leaderboard.rank))
          .limit(20);
        res.json(leaderboard);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/gamification/client-leaderboard",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const leaderboard = await db
          .select({
            rank: schema.clientLeaderboard.rank,
            name: schema.clients.businessName,
            score: schema.clientLeaderboard.score,
            tier: sql<string>`CASE WHEN ${schema.clientLeaderboard.rank} <= 3 THEN 'platinum' WHEN ${schema.clientLeaderboard.rank} <= 10 THEN 'gold' WHEN ${schema.clientLeaderboard.rank} <= 25 THEN 'silver' ELSE 'bronze' END`,
          })
          .from(schema.clientLeaderboard)
          .leftJoin(
            schema.clients,
            eq(schema.clientLeaderboard.clientId, schema.clients.id),
          )
          .where(eq(schema.clientLeaderboard.period, "all_time"))
          .orderBy(asc(schema.clientLeaderboard.rank))
          .limit(20);
        res.json(leaderboard);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/gamification/resident-leaderboard",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const leaderboard = await db
          .select()
          .from(schema.huntParticipants)
          .orderBy(desc(schema.huntParticipants.totalPoints))
          .limit(20);
        const enriched = leaderboard.map((p, index) => ({
          rank: index + 1,
          name: p.name,
          score: p.totalPoints,
          tier: p.tier,
        }));
        res.json(enriched);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/admin/gamification-overview",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const now = new Date();
        const oneDayAgo  = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const [allResidents, allScans, fraudScans, allContractors, allStreaks] = await Promise.all([
          db.select().from(schema.ffResidents),
          db.select().from(schema.ffScans).where(
            sql`${schema.ffScans.createdAt} >= ${todayStart.toISOString()}`
          ),
          db.select({
            id: schema.ffScans.id,
            deviceId: schema.ffScans.deviceId,
            businessId: schema.ffScans.businessId,
            fraudReason: schema.ffScans.fraudReason,
            distanceM: schema.ffScans.distanceM,
            createdAt: schema.ffScans.createdAt,
          }).from(schema.ffScans).where(
            and(
              eq(schema.ffScans.fraudBlocked, true),
              sql`${schema.ffScans.createdAt} >= ${sevenDaysAgo.toISOString()}`
            )
          ).orderBy(desc(schema.ffScans.createdAt)).limit(20),
          db.select().from(schema.contractors),
          db.select().from(schema.streaks),
        ]);

        const dauCount = allResidents.filter(r => r.lastActive && r.lastActive >= oneDayAgo).length;
        const wauCount = allResidents.filter(r => r.lastActive && r.lastActive >= sevenDaysAgo).length;
        const retentionRate = allResidents.length > 0
          ? Math.round((wauCount / allResidents.length) * 100)
          : 0;
        const avgStreak = allResidents.length > 0
          ? parseFloat((allResidents.reduce((s, r) => s + (r.streak || 0), 0) / allResidents.length).toFixed(1))
          : 0;
        const avgContractorStreak = allStreaks.length > 0
          ? parseFloat((allStreaks.reduce((s, r) => s + r.currentStreak, 0) / allStreaks.length).toFixed(1))
          : 0;
        const activeContractors = allContractors.filter(c => c.status === "approved").length;

        const alerts = fraudScans.map(s => ({
          id: s.id,
          deviceId: s.deviceId ? `${s.deviceId.slice(0, 8)}…` : "unknown",
          businessId: s.businessId,
          reason: s.fraudReason || "Unknown fraud pattern",
          distanceM: s.distanceM,
          createdAt: s.createdAt,
          severity: s.distanceM !== null && s.distanceM > 500 ? "high" : "medium",
        }));

        res.json({
          gameHealth: {
            dauCount,
            wauCount,
            totalResidents: allResidents.length,
            retentionRate,
            avgResidentStreak: avgStreak,
            avgContractorStreak,
            totalScansToday: allScans.length,
            activeContractors,
          },
          alerts,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  // ============================================
  // FLYERFI RESIDENT SCAN PLATFORM ROUTES
  // ============================================

  // GET /api/ff/sets — return all active sets (Phase 5)
  app.get("/api/ff/sets", async (req, res, next) => {
    try {
      const sets = await db
        .select()
        .from(schema.ffSets)
        .where(eq(schema.ffSets.active, true));
      res.json(sets);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/ff/events — return currently active live events (Phase 6)
  // GET /api/public/ff/events — public alias used by runtimeApi fallback
  async function getActiveEvents(req: any, res: any, next: any) {
    try {
      const now = new Date();
      const events = await db
        .select()
        .from(schema.ffEvents)
        .where(
          and(
            eq(schema.ffEvents.active, true),
            lte(schema.ffEvents.startTime, now),
            gte(schema.ffEvents.endTime, now),
          ),
        );
      // Map DB columns to GameEvent shape expected by the client
      const shaped = events.map((e) => ({
        id: e.id,
        type: e.eventType as any,
        title: e.name,
        startAt: e.startTime.toISOString(),
        endAt: e.endTime.toISOString(),
        active: e.active,
        config: {
          multiplier: e.multiplier ?? 1,
          bonusCoins: e.bonusCoins ?? 0,
        },
      }));
      res.json(shaped);
    } catch (err) {
      next(err);
    }
  }
  app.get("/api/ff/events", getActiveEvents);
  app.get("/api/public/ff/events", getActiveEvents);

  // GET /api/businesses — return active businesses near location
  app.get("/api/businesses", async (req, res, next) => {
    try {
      const env = (req.query.env as string) || "prod";
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      const radius = parseFloat(req.query.radius as string) || 5000;

      let query = db
        .select()
        .from(schema.ffBusinesses)
        .where(
          and(
            eq(schema.ffBusinesses.isActive, true),
            eq(schema.ffBusinesses.env, env),
          ),
        );
      const businesses = await query;

      // Filter by radius if location provided
      let filtered = businesses;
      if (!isNaN(lat) && !isNaN(lng)) {
        filtered = businesses
          .filter((b) => {
            const d = haversineMeters(lat, lng, b.lat, b.lng);
            return d <= radius;
          })
          .map((b) => ({
            ...b,
            distanceM: haversineMeters(lat, lng, b.lat, b.lng),
          }));
      }

      const shaped = filtered.map((b) => ({
        ...b,
        setId: b.setId ?? "default",
        rarity: b.rarity ?? "common",
        proxRadiusM: b.proxRadiusM ?? 100,
        reward: {
          type: b.rewardType ?? "free_item",
          title: b.rewardText ?? "Reward",
          description: b.rewardText ?? "",
        },
      }));
      res.json(shaped);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/businesses/all — admin: all businesses regardless of env
  app.get(
    "/api/admin/ff/businesses",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const businesses = await db
          .select()
          .from(schema.ffBusinesses)
          .orderBy(desc(schema.ffBusinesses.createdAt));
        res.json(businesses);
      } catch (err) {
        next(err);
      }
    },
  );

  // POST /api/admin/ff/businesses — create business
  app.post(
    "/api/admin/ff/businesses",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const parsed = schema.insertFfBusinessSchema.safeParse(req.body);
        if (!parsed.success)
          return res
            .status(400)
            .json({ message: "Invalid input", errors: parsed.error.flatten() });
        const [biz] = await db
          .insert(schema.ffBusinesses)
          .values(parsed.data)
          .returning();
        res.json(biz);
      } catch (err) {
        next(err);
      }
    },
  );

  // PATCH /api/admin/ff/businesses/:id — update business
  app.patch(
    "/api/admin/ff/businesses/:id",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const [biz] = await db
          .update(schema.ffBusinesses)
          .set(req.body)
          .where(eq(schema.ffBusinesses.id, id))
          .returning();
        if (!biz)
          return res.status(404).json({ message: "Business not found" });
        res.json(biz);
      } catch (err) {
        next(err);
      }
    },
  );

  // POST /api/scan/validate — the core scan endpoint
  app.post("/api/scan/validate", async (req, res, next) => {
    try {
      const { nonce, device_id, lat, lng, env = "prod" } = req.body;
      if (!nonce || !device_id) {
        return res
          .status(400)
          .json({
            success: false,
            reason: "missing_fields",
            message: "nonce and device_id required",
          });
      }

      // 1. Look up nonce
      const [qr] = await db
        .select()
        .from(schema.ffQrNonces)
        .where(eq(schema.ffQrNonces.nonce, nonce));
      if (!qr || new Date(qr.expiresAt) < new Date()) {
        return res.json({
          success: false,
          reason: "nonce_expired",
          message: "QR code has expired. Look for a fresh code.",
        });
      }

      // 2. Get business
      const [biz] = await db
        .select()
        .from(schema.ffBusinesses)
        .where(eq(schema.ffBusinesses.id, qr.businessId));
      if (!biz || !biz.isActive) {
        return res.json({
          success: false,
          reason: "business_inactive",
          message: "This location is not currently active.",
        });
      }

      // 3. Check proximity (skip in qa env or if requireProximity is false)
      let distanceM: number | null = null;
      if (lat != null && lng != null) {
        distanceM = haversineMeters(lat, lng, biz.lat, biz.lng);
      }
      if (
        biz.requireProximity &&
        biz.env !== "qa" &&
        distanceM !== null &&
        distanceM > biz.proxRadiusM
      ) {
        // Log the blocked scan
        await db.insert(schema.ffScans).values({
          businessId: biz.id,
          nonceId: qr.id,
          deviceId: device_id,
          lat: lat ?? null,
          lng: lng ?? null,
          distanceM,
          earnedCoins: 0,
          rewardIssued: false,
          fraudBlocked: true,
          fraudReason: "proximity",
        });
        return res.json({
          success: false,
          reason: "proximity",
          distance_m: distanceM,
          message: `You need to be within ${biz.proxRadiusM}m. You're ${Math.round(distanceM)}m away.`,
        });
      }

      // 4. Upsert resident
      let resident = (
        await db
          .select()
          .from(schema.ffResidents)
          .where(eq(schema.ffResidents.deviceId, device_id))
      )[0];
      if (!resident) {
        [resident] = await db
          .insert(schema.ffResidents)
          .values({ deviceId: device_id, coins: 0, streak: 0 })
          .returning();
      }

      // 5. Check daily scan limit
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayScans = await db
        .select({ count: sql<number>`count(*)` })
        .from(schema.ffScans)
        .where(
          and(
            eq(schema.ffScans.deviceId, device_id),
            eq(schema.ffScans.businessId, biz.id),
            sql`${schema.ffScans.createdAt} >= ${todayStart.toISOString()}`,
            eq(schema.ffScans.fraudBlocked, false),
          ),
        );
      const scanCount = Number(todayScans[0]?.count ?? 0);
      if (scanCount >= biz.scansPerDay) {
        return res.json({
          success: false,
          reason: "daily_limit",
          message: "Already redeemed today. Resets at midnight.",
        });
      }

      // 6. Determine reward
      const canReward = biz.rewardType === "every" || scanCount === 0;
      let earnedCoins = canReward ? biz.coins : Math.round(biz.coins * 0.2);
      const rewardCode = canReward
        ? "FLY-" +
          crypto.randomBytes(8).toString("hex").toUpperCase().slice(0, 8)
        : null;
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      // 6b. Apply active surprise events
      const activeEvents = await db
        .select()
        .from(schema.ffEventConfigs)
        .where(eq(schema.ffEventConfigs.isActive, true));
      let eventBonusCoins = 0;
      let appliedEvents: string[] = [];
      for (const evt of activeEvents) {
        const cfg = (evt.config ?? {}) as Record<string, number>;
        if (evt.type === "bonus_multiplier" && canReward) {
          const mult = cfg.multiplier ?? 2;
          earnedCoins = Math.round(earnedCoins * mult);
          appliedEvents.push(`${mult}x multiplier`);
        } else if (evt.type === "lucky_scan") {
          const prob = cfg.probability ?? 0.15;
          if (Math.random() < prob) {
            const jackpot = cfg.jackpot_coins ?? 150;
            eventBonusCoins += jackpot;
            appliedEvents.push(`lucky jackpot +${jackpot}`);
          }
        } else if (evt.type === "streak_bonus") {
          const required = cfg.days_required ?? 3;
          const bonus = cfg.bonus_coins ?? 75;
          if ((resident.streak ?? 0) >= required) {
            eventBonusCoins += bonus;
            appliedEvents.push(`streak bonus +${bonus}`);
          }
        }
      }
      earnedCoins += eventBonusCoins;

      // 7. Record scan
      const [scan] = await db
        .insert(schema.ffScans)
        .values({
          residentId: resident.id,
          businessId: biz.id,
          nonceId: qr.id,
          deviceId: device_id,
          lat: lat ?? null,
          lng: lng ?? null,
          distanceM,
          earnedCoins,
          rewardIssued: canReward,
          fraudBlocked: false,
        })
        .returning();

      // 8. Issue reward record if applicable
      if (canReward && rewardCode) {
        await db.insert(schema.ffRewards).values({
          scanId: scan.id,
          residentId: resident.id,
          businessId: biz.id,
          code: rewardCode,
          rewardText: biz.rewardText,
          expiresAt,
        });
      }

      // 9. Update resident coins + streak
      await db
        .update(schema.ffResidents)
        .set({
          coins: resident.coins + earnedCoins,
          lastActive: new Date(),
        })
        .where(eq(schema.ffResidents.id, resident.id));

      // 10. Mark nonce used (but allow QA nonces to be reused)
      if (biz.env !== "qa") {
        await db
          .update(schema.ffQrNonces)
          .set({ isUsed: true })
          .where(eq(schema.ffQrNonces.id, qr.id));
      }

      res.json({
        success: true,
        earned_coins: earnedCoins,
        total_coins: resident.coins + earnedCoins,
        applied_events: appliedEvents,
        reward: canReward
          ? {
              code: rewardCode,
              text: biz.rewardText,
              business: biz.name,
              expires_at: expiresAt.toISOString(),
            }
          : null,
        business: { name: biz.name, icon: biz.icon, address: biz.address },
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/qr/generate — admin generates a new rotating nonce
  app.post(
    "/api/qr/generate",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { businessId } = req.body;
        if (!businessId)
          return res.status(400).json({ message: "businessId required" });
        const [biz] = await db
          .select()
          .from(schema.ffBusinesses)
          .where(eq(schema.ffBusinesses.id, businessId));
        if (!biz)
          return res.status(404).json({ message: "Business not found" });

        const nonce = crypto.randomBytes(16).toString("hex").toUpperCase();
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
        const [qr] = await db
          .insert(schema.ffQrNonces)
          .values({ businessId, nonce, expiresAt })
          .returning();
        res.json({ nonce, expiresAt, qr });
      } catch (err) {
        next(err);
      }
    },
  );

  // GET /api/admin/ff/nonces — list nonces for a business
  app.get(
    "/api/admin/ff/nonces",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { businessId } = req.query;
        let q = db
          .select({
            id: schema.ffQrNonces.id,
            nonce: schema.ffQrNonces.nonce,
            businessId: schema.ffQrNonces.businessId,
            businessName: schema.ffBusinesses.name,
            expiresAt: schema.ffQrNonces.expiresAt,
            isUsed: schema.ffQrNonces.isUsed,
            createdAt: schema.ffQrNonces.createdAt,
          })
          .from(schema.ffQrNonces)
          .leftJoin(
            schema.ffBusinesses,
            eq(schema.ffQrNonces.businessId, schema.ffBusinesses.id),
          )
          .orderBy(desc(schema.ffQrNonces.createdAt));
        const nonces = businessId
          ? await db
              .select({
                id: schema.ffQrNonces.id,
                nonce: schema.ffQrNonces.nonce,
                businessId: schema.ffQrNonces.businessId,
                businessName: schema.ffBusinesses.name,
                expiresAt: schema.ffQrNonces.expiresAt,
                isUsed: schema.ffQrNonces.isUsed,
                createdAt: schema.ffQrNonces.createdAt,
              })
              .from(schema.ffQrNonces)
              .leftJoin(
                schema.ffBusinesses,
                eq(schema.ffQrNonces.businessId, schema.ffBusinesses.id),
              )
              .where(eq(schema.ffQrNonces.businessId, businessId as string))
              .orderBy(desc(schema.ffQrNonces.createdAt))
          : await q;
        res.json(nonces);
      } catch (err) {
        next(err);
      }
    },
  );

  // GET /api/admin/ff/residents — list residents
  app.get(
    "/api/admin/ff/residents",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const residents = await db
          .select()
          .from(schema.ffResidents)
          .orderBy(desc(schema.ffResidents.coins))
          .limit(100);
        res.json(residents);
      } catch (err) {
        next(err);
      }
    },
  );

  // GET /api/admin/ff/rewards — list rewards
  app.get(
    "/api/admin/ff/rewards",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const rewards = await db
          .select({
            id: schema.ffRewards.id,
            code: schema.ffRewards.code,
            rewardText: schema.ffRewards.rewardText,
            isRedeemed: schema.ffRewards.isRedeemed,
            redeemedAt: schema.ffRewards.redeemedAt,
            expiresAt: schema.ffRewards.expiresAt,
            createdAt: schema.ffRewards.createdAt,
            businessName: schema.ffBusinesses.name,
            residentDevice: schema.ffResidents.deviceId,
          })
          .from(schema.ffRewards)
          .leftJoin(
            schema.ffBusinesses,
            eq(schema.ffRewards.businessId, schema.ffBusinesses.id),
          )
          .leftJoin(
            schema.ffResidents,
            eq(schema.ffRewards.residentId, schema.ffResidents.id),
          )
          .orderBy(desc(schema.ffRewards.createdAt))
          .limit(100);
        res.json(rewards);
      } catch (err) {
        next(err);
      }
    },
  );

  // GET /api/admin/ff/activity — recent scan activity
  app.get(
    "/api/admin/ff/activity",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const scans = await db
          .select({
            id: schema.ffScans.id,
            deviceId: schema.ffScans.deviceId,
            earnedCoins: schema.ffScans.earnedCoins,
            rewardIssued: schema.ffScans.rewardIssued,
            fraudBlocked: schema.ffScans.fraudBlocked,
            fraudReason: schema.ffScans.fraudReason,
            distanceM: schema.ffScans.distanceM,
            createdAt: schema.ffScans.createdAt,
            businessName: schema.ffBusinesses.name,
            businessIcon: schema.ffBusinesses.icon,
          })
          .from(schema.ffScans)
          .leftJoin(
            schema.ffBusinesses,
            eq(schema.ffScans.businessId, schema.ffBusinesses.id),
          )
          .orderBy(desc(schema.ffScans.createdAt))
          .limit(50);
        res.json(scans);
      } catch (err) {
        next(err);
      }
    },
  );

  // POST /api/admin/ff/reset-scans — wipe today's scans for demo/QA reset
  app.post(
    "/api/admin/ff/reset-scans",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { deviceId: filterDevice, businessId: filterBiz } =
          req.body ?? {};
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        let conditions = [
          sql`${schema.ffScans.createdAt} >= ${todayStart.toISOString()}`,
        ];
        if (filterDevice)
          conditions.push(eq(schema.ffScans.deviceId, filterDevice));
        if (filterBiz)
          conditions.push(eq(schema.ffScans.businessId, filterBiz));

        // Find today's scan IDs first
        const todayScans = await db
          .select({ id: schema.ffScans.id })
          .from(schema.ffScans)
          .where(and(...conditions));
        const scanIds = todayScans.map((s) => s.id);

        if (scanIds.length > 0) {
          // Delete dependent rewards first (FK constraint), then the scans
          await db
            .delete(schema.ffRewards)
            .where(inArray(schema.ffRewards.scanId, scanIds));
          await db
            .delete(schema.ffScans)
            .where(inArray(schema.ffScans.id, scanIds));
        }

        return res.json({
          success: true,
          deleted: scanIds.length,
          message: `Reset ${scanIds.length} scan record(s) — demo is ready to run again.`,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  // ── FF Event Config routes ──────────────────────────────────────────────

  // GET /api/admin/ff/events
  app.get(
    "/api/admin/ff/events",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const events = await db
          .select()
          .from(schema.ffEventConfigs)
          .orderBy(schema.ffEventConfigs.createdAt);
        res.json(events);
      } catch (err) {
        next(err);
      }
    },
  );

  // PATCH /api/admin/ff/events/:id — update event config (toggle active, change config)
  app.patch(
    "/api/admin/ff/events/:id",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { id } = req.params;
        const [evt] = await db
          .update(schema.ffEventConfigs)
          .set({ ...req.body, createdBy: (req as any).user?.id })
          .where(eq(schema.ffEventConfigs.id, id))
          .returning();
        if (!evt) return res.status(404).json({ message: "Event not found" });
        res.json(evt);
      } catch (err) {
        next(err);
      }
    },
  );

  // GET /api/public/ff/events — active events for the resident map
  app.get("/api/public/ff/events", async (req, res, next) => {
    try {
      const events = await db
        .select()
        .from(schema.ffEventConfigs)
        .where(eq(schema.ffEventConfigs.isActive, true));
      res.json(events);
    } catch (err) {
      next(err);
    }
  });

  // GET /api/admin/ff/stats — overview stats
  app.get(
    "/api/admin/ff/stats",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const [totalScans] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffScans);
        const [totalResidents] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffResidents);
        const [totalRewards] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffRewards);
        const [totalBiz] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffBusinesses)
          .where(eq(schema.ffBusinesses.isActive, true));
        const [redeemed] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffRewards)
          .where(eq(schema.ffRewards.isRedeemed, true));
        const [fraudBlocked] = await db
          .select({ count: sql<number>`count(*)` })
          .from(schema.ffScans)
          .where(eq(schema.ffScans.fraudBlocked, true));
        res.json({
          totalScans: Number(totalScans.count),
          totalResidents: Number(totalResidents.count),
          totalRewards: Number(totalRewards.count),
          activeBusinesses: Number(totalBiz.count),
          rewardsRedeemed: Number(redeemed.count),
          fraudBlocked: Number(fraudBlocked.count),
        });
      } catch (err) {
        next(err);
      }
    },
  );

  // POST /api/scan/demo — QA/demo mode: simulate a scan without a physical QR code
  app.post("/api/scan/demo", async (req, res, next) => {
    try {
      const { businessId, device_id, lat, lng } = req.body;
      if (!businessId || !device_id) {
        return res
          .status(400)
          .json({
            success: false,
            message: "businessId and device_id required",
          });
      }

      // Find the most recent active nonce for this business
      const [nonce] = await db
        .select()
        .from(schema.ffQrNonces)
        .where(
          and(
            eq(schema.ffQrNonces.businessId, businessId),
            eq(schema.ffQrNonces.isUsed, false),
          ),
        )
        .orderBy(desc(schema.ffQrNonces.createdAt))
        .limit(1);

      if (!nonce) {
        return res.json({
          success: false,
          reason: "no_nonce",
          message: "No active QR code for this location.",
        });
      }

      // Inline scan validation (same logic as /api/scan/validate, skipping proximity)
      const [qr] = await db
        .select()
        .from(schema.ffQrNonces)
        .where(eq(schema.ffQrNonces.nonce, nonce.nonce));
      if (!qr || new Date(qr.expiresAt) < new Date()) {
        return res.json({ success: false, reason: "nonce_expired" });
      }

      const [biz] = await db
        .select()
        .from(schema.ffBusinesses)
        .where(eq(schema.ffBusinesses.id, qr.businessId));
      if (!biz || !biz.isActive) {
        return res.json({ success: false, reason: "business_inactive" });
      }

      let resident = (
        await db
          .select()
          .from(schema.ffResidents)
          .where(eq(schema.ffResidents.deviceId, device_id))
      )[0];
      if (!resident) {
        [resident] = await db
          .insert(schema.ffResidents)
          .values({ deviceId: device_id, coins: 0, streak: 0 })
          .returning();
      }

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const [countRow] = await db
        .select({ count: sql<number>`count(*)` })
        .from(schema.ffScans)
        .where(
          and(
            eq(schema.ffScans.deviceId, device_id),
            eq(schema.ffScans.businessId, biz.id),
            sql`${schema.ffScans.createdAt} >= ${todayStart.toISOString()}`,
            eq(schema.ffScans.fraudBlocked, false),
          ),
        );
      const scanCount = Number(countRow?.count ?? 0);

      if (scanCount >= biz.scansPerDay) {
        return res.json({
          success: false,
          reason: "daily_limit",
          message: "Already redeemed today. Resets at midnight.",
        });
      }

      const canReward = biz.rewardType === "every" || scanCount === 0;
      const earnedCoins = canReward ? biz.coins : Math.round(biz.coins * 0.2);
      const rewardCode = canReward
        ? "FLY-" +
          crypto.randomBytes(8).toString("hex").toUpperCase().slice(0, 8)
        : null;
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      const [scan] = await db
        .insert(schema.ffScans)
        .values({
          residentId: resident.id,
          businessId: biz.id,
          nonceId: qr.id,
          deviceId: device_id,
          lat: lat ?? null,
          lng: lng ?? null,
          distanceM: 0,
          earnedCoins,
          rewardIssued: canReward,
          fraudBlocked: false,
        })
        .returning();

      if (canReward && rewardCode) {
        await db.insert(schema.ffRewards).values({
          scanId: scan.id,
          residentId: resident.id,
          businessId: biz.id,
          code: rewardCode,
          rewardText: biz.rewardText,
          expiresAt,
        });
      }

      await db
        .update(schema.ffResidents)
        .set({ coins: resident.coins + earnedCoins, lastActive: new Date() })
        .where(eq(schema.ffResidents.id, resident.id));

      return res.json({
        success: true,
        earned_coins: earnedCoins,
        total_coins: resident.coins + earnedCoins,
        reward: canReward
          ? {
              code: rewardCode,
              text: biz.rewardText,
              business: biz.name,
              expires_at: expiresAt.toISOString(),
            }
          : null,
        business: { name: biz.name, icon: biz.icon, address: biz.address },
      });
    } catch (err) {
      next(err);
    }
  });

  // POST /api/rewards/redeem — business redeems a reward code
  app.post("/api/rewards/redeem", async (req, res, next) => {
    try {
      const { code } = req.body;
      if (!code) return res.status(400).json({ message: "code required" });
      const [reward] = await db
        .select()
        .from(schema.ffRewards)
        .where(eq(schema.ffRewards.code, code));
      if (!reward)
        return res.status(404).json({ message: "Reward code not found" });
      if (reward.isRedeemed)
        return res.json({ success: false, message: "Already redeemed" });
      if (reward.expiresAt && new Date(reward.expiresAt) < new Date())
        return res.json({ success: false, message: "Reward has expired" });
      await db
        .update(schema.ffRewards)
        .set({ isRedeemed: true, redeemedAt: new Date() })
        .where(eq(schema.ffRewards.id, reward.id));
      res.json({
        success: true,
        reward: { code: reward.code, rewardText: reward.rewardText },
      });
    } catch (err) {
      next(err);
    }
  });

  // ── Push Notifications ─────────────────────────────────────────
  app.get("/api/push/vapid-public-key", (_req, res) => {
    res.json({ publicKey: process.env.VAPID_PUBLIC_KEY || "" });
  });

  app.post("/api/push/subscribe", async (req, res, next) => {
    try {
      const { subscription, deviceType: rawDeviceType } = req.body;
      if (!subscription || !subscription.endpoint) {
        return res.status(400).json({ message: "Invalid subscription object" });
      }
      const userId: string | undefined = (req.user as any)?.id;
      const deviceType =
        rawDeviceType ||
        (userId
          ? (req.user as any)?.role === "contractor"
            ? "contractor"
            : "resident"
          : "resident");

      await db.insert(schema.pushSubscriptions).values({
        userId: userId ?? null,
        deviceType,
        subscription,
      });
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  });

  app.post(
    "/api/push/send",
    requireAuth,
    requireRole("admin"),
    async (req, res, next) => {
      try {
        const { title, body, url, userId, device_type } = req.body;
        if (!title || !body) {
          return res.status(400).json({ message: "title and body required" });
        }

        const payload = JSON.stringify({ title, body, url: url || "/" });

        let query = db.select().from(schema.pushSubscriptions);
        const conditions: any[] = [];
        if (userId)
          conditions.push(eq(schema.pushSubscriptions.userId, String(userId)));
        if (device_type)
          conditions.push(
            eq(schema.pushSubscriptions.deviceType, String(device_type)),
          );
        const subs = conditions.length
          ? await query.where(and(...conditions))
          : await query;

        const results = await Promise.allSettled(
          subs.map((row) =>
            webpush.sendNotification(
              row.subscription as webpush.PushSubscription,
              payload,
            ),
          ),
        );

        const sent = results.filter((r) => r.status === "fulfilled").length;
        const failed = results.filter((r) => r.status === "rejected").length;
        res.json({ success: true, sent, failed, total: subs.length });
      } catch (err) {
        next(err);
      }
    },
  );

  return httpServer;
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function getWalletById(walletId: string) {
  const { db } = await import("./db");
  const { wallets } = await import("@shared/schema");
  const { eq } = await import("drizzle-orm");
  const [wallet] = await db
    .select()
    .from(wallets)
    .where(eq(wallets.id, walletId));
  return wallet;
}

// ============================================
// CAMPAIGN REPORT + PDF ENDPOINTS
// ============================================

export async function addReportRoutes(app: any) {
  const PDFDocument = (await import("pdfkit")).default;

  // GET /api/campaigns/:id/report — full JSON report
  app.get("/api/campaigns/:id/report", requireAuth, async (req: any, res: any, next: any) => {
    try {
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });

      const assignments = await storage.getAssignmentsByCampaignId(campaign.id);
      const qrScans = await storage.getQrScansByCampaignId(campaign.id);
      const leads = await storage.getLeadsByCampaignId(campaign.id);
      const proofReport = await storage.getProofReportByCampaignId(campaign.id);

      let gpsSessions: any[] = [];
      let totalBreadcrumbs = 0;
      for (const a of assignments) {
        const sessions = await storage.getGpsSessionsByAssignmentId(a.id);
        gpsSessions.push(...sessions);
        totalBreadcrumbs += sessions.reduce((sum: number, s: any) => sum + (s.breadcrumbs?.length ?? 0), 0);
      }

      const smsLeads = leads.filter((l: any) => l.channel === "sms").length;
      const emailLeads = leads.filter((l: any) => l.channel === "email").length;
      const responseRate = proofReport?.flyersDelivered
        ? ((qrScans.length / proofReport.flyersDelivered) * 100).toFixed(1)
        : "0";

      res.json({
        campaign,
        metrics: {
          flyersDelivered: proofReport?.flyersDelivered ?? 0,
          gpsVerifiedDrops: totalBreadcrumbs,
          qrScans: qrScans.length,
          smsLeads,
          emailLeads,
          responseRate: `${responseRate}%`,
          photosUploaded: proofReport?.photoUrls?.length ?? 0,
          assignedCreators: assignments.length,
          campaignStatus: campaign.status,
          lastUpdated: campaign.updatedAt,
        },
        proofReport,
        gpsSessions,
        leads,
      });
    } catch (err) {
      next(err);
    }
  });

  // GET /api/campaigns/:id/report/pdf — downloadable PDF
  app.get("/api/campaigns/:id/report/pdf", requireAuth, async (req: any, res: any, next: any) => {
    try {
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign) return res.status(404).json({ message: "Campaign not found" });

      const assignments = await storage.getAssignmentsByCampaignId(campaign.id);
      const qrScans = await storage.getQrScansByCampaignId(campaign.id);
      const leads = await storage.getLeadsByCampaignId(campaign.id);
      const proofReport = await storage.getProofReportByCampaignId(campaign.id);

      let totalBreadcrumbs = 0;
      for (const a of assignments) {
        const sessions = await storage.getGpsSessionsByAssignmentId(a.id);
        totalBreadcrumbs += sessions.reduce((sum: number, s: any) => sum + (s.breadcrumbs?.length ?? 0), 0);
      }

      const smsLeads = leads.filter((l: any) => l.channel === "sms").length;
      const responseRate = proofReport?.flyersDelivered
        ? ((qrScans.length / proofReport.flyersDelivered) * 100).toFixed(1)
        : "0";

      const doc = new PDFDocument({ margin: 50 });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="flyerfi-report-${campaign.id}.pdf"`);
      doc.pipe(res);

      // Header
      doc.fontSize(24).font("Helvetica-Bold").text("FlyerFi", 50, 50);
      doc.fontSize(10).font("Helvetica").fillColor("#666").text("Verified From Drop to Scan", 50, 80);
      doc.moveTo(50, 100).lineTo(550, 100).stroke("#3b82f6");

      // Campaign Info
      doc.moveDown(2);
      doc.fontSize(18).font("Helvetica-Bold").fillColor("#000").text("Campaign Report");
      doc.fontSize(12).font("Helvetica").fillColor("#333");
      doc.text(`Campaign: ${campaign.name}`);
      doc.text(`Status: ${campaign.status?.toUpperCase()}`);
      doc.text(`Created: ${new Date(campaign.createdAt).toLocaleDateString()}`);
      doc.text(`Generated: ${new Date().toLocaleDateString()}`);

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke("#eee");
      doc.moveDown();

      // Metrics
      doc.fontSize(14).font("Helvetica-Bold").text("Delivery Metrics");
      doc.fontSize(12).font("Helvetica").fillColor("#333");
      doc.text(`Flyers Delivered: ${proofReport?.flyersDelivered ?? 0}`);
      doc.text(`GPS Verified Drops: ${totalBreadcrumbs}`);
      doc.text(`QR Scans: ${qrScans.length}`);
      doc.text(`SMS Leads: ${smsLeads}`);
      doc.text(`Email Leads: ${leads.filter((l: any) => l.channel === "email").length}`);
      doc.text(`Response Rate: ${responseRate}%`);
      doc.text(`Photos Uploaded: ${proofReport?.photoUrls?.length ?? 0}`);
      doc.text(`Assigned FlyGuys/FlyGirls: ${assignments.length}`);

      doc.moveDown();
      doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke("#eee");
      doc.moveDown();

      // GPS Verification
      doc.fontSize(14).font("Helvetica-Bold").text("GPS Verification");
      doc.fontSize(12).font("Helvetica").fillColor("#333");
      doc.text(`Total GPS Breadcrumbs: ${totalBreadcrumbs}`);
      doc.text(`GPS Sessions: ${assignments.length}`);
      doc.text("All deliveries GPS-timestamped and fraud-proof.");

      doc.moveDown(2);
      doc.fontSize(9).fillColor("#999")
        .text("This report was generated by FlyerFi — Offline Reach. Online Results.", 50, doc.page.height - 50);

      doc.end();
    } catch (err) {
      next(err);
    }
  });

  // POST /api/campaigns/:id/notify — resend notification
  app.post("/api/campaigns/:id/notify", requireAuth, async (req: any, res: any, next: any) => {
    try {
      const { type } = req.body; // "sms" | "email" | "both"
      const campaign = await storage.getCampaign(req.params.id);
      if (!campaign) return res.status(404).json({ message: "Not found" });

      const client = await storage.getClientById(campaign.clientId);
      const user = client ? await storage.getUserById(client.userId) : null;

      if (user && (type === "sms" || type === "both") && user.phone) {
        await sendSMS(user.phone, `FlyerFi Update: Your campaign "${campaign.name}" report is ready. Log in to view details.`);
      }
      if (user && (type === "email" || type === "both") && user.email) {
        await sendCampaignApproved(user.email, campaign.name);
      }

      res.json({ ok: true, message: "Notification sent" });
    } catch (err) {
      next(err);
    }
  });
}
