import bcrypt from "bcryptjs";
import { db, pool } from "./db";
import {
  users, clients, contractors, campaigns, assignments,
  gpsSessions, proofReports, qrScans, leads, wallets, transactions, withdrawals, notifications,
  campaignTemplates,
} from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  // Demo client uses FlyerFi2026! (matches Playwright test fixtures)
  const clientPasswordHash = await bcrypt.hash("FlyerFi2026!", 10);
  // Demo contractor still uses Demo123!
  const demoPasswordHash = await bcrypt.hash("Demo123!", 10);

  const [adminUser] = await db.insert(users).values({
    email: "admin@flyerfi.com",
    passwordHash: adminPasswordHash,
    role: "admin",
    firstName: "Admin",
    lastName: "User",
  }).returning();
  console.log("Created admin user:", adminUser.email);

  const [clientUser] = await db.insert(users).values({
    email: "demo@tampabaysushi.com",
    passwordHash: clientPasswordHash,
    role: "client",
    firstName: "Mike",
    lastName: "Chen",
  }).returning();

  const [client] = await db.insert(clients).values({
    userId: clientUser.id,
    businessName: "Tampa Bay Sushi Co.",
  }).returning();
  console.log("Created client:", client.businessName);

  const [contractorUser] = await db.insert(users).values({
    email: "marcos@flyerfi.com",
    passwordHash: demoPasswordHash,
    role: "contractor",
    firstName: "Marcos",
    lastName: "Rivera",
    phone: "813-555-0142",
  }).returning();

  const [contractor] = await db.insert(contractors).values({
    userId: contractorUser.id,
    status: "approved",
    city: "Riverview",
    state: "FL",
    zip: "33578",
    transportTypes: ["Car", "Walking"],
    isAvailable: true,
    reliabilityScore: 94,
    totalJobsCompleted: 8,
  }).returning();
  console.log("Created contractor:", contractorUser.firstName, contractorUser.lastName);

  const [wallet] = await db.insert(wallets).values({
    contractorId: contractor.id,
    balanceCents: 24000,
    totalEarnedCents: 96000,
  }).returning();

  const tampaCoords = [
    { lat: 27.9506, lng: -82.4572 },
    { lat: 27.9600, lng: -82.4572 },
    { lat: 27.9600, lng: -82.4450 },
    { lat: 27.9506, lng: -82.4450 },
  ];

  const [completedCampaign] = await db.insert(campaigns).values({
    clientId: client.id,
    name: "Summer Roll Promo",
    businessType: "Restaurant",
    status: "completed",
    flyerUrl: "/flyers/summer-roll.pdf",
    estimatedHomes: 1200,
    flyersNeeded: 1320,
    totalPriceCents: 65000,
    deliveryAreaGeo: { type: "Polygon", coordinates: [tampaCoords.map(c => [c.lng, c.lat])] },
    campaignType: "residential",
    flyerType: "flyer",
    hasQR: true,
    qrUrl: "/qr/summer-roll",
    landingPageSlug: "summer-roll",
    landingPageData: {
      headline: "Get 20% Off Your First Order!",
      body: "Visit Tampa Bay Sushi Co. and enjoy fresh, hand-rolled sushi made with locally sourced ingredients.",
      ctaText: "Claim Your Discount",
      ctaUrl: "https://tampabaysushi.com/offer",
      businessName: "Tampa Bay Sushi Co.",
    },
    paidAt: new Date("2026-02-01"),
    createdAt: new Date("2026-01-28"),
  }).returning();

  const [inProgressCampaign] = await db.insert(campaigns).values({
    clientId: client.id,
    name: "Grand Opening",
    businessType: "Restaurant",
    status: "in_progress",
    estimatedHomes: 800,
    flyersNeeded: 880,
    totalPriceCents: 42000,
    deliveryAreaGeo: { type: "Polygon", coordinates: [tampaCoords.map(c => [c.lng, c.lat])] },
    campaignType: "residential",
    flyerType: "flyer",
    paidAt: new Date("2026-02-20"),
    createdAt: new Date("2026-02-18"),
  }).returning();

  const [pendingCampaign] = await db.insert(campaigns).values({
    clientId: client.id,
    name: "Back to School Special",
    businessType: "Restaurant",
    status: "pending_assignment",
    estimatedHomes: 600,
    flyersNeeded: 660,
    totalPriceCents: 32000,
    deliveryAreaGeo: { type: "Polygon", coordinates: [tampaCoords.map(c => [c.lng, c.lat])] },
    campaignType: "residential",
    flyerType: "door_hanger",
    paidAt: new Date("2026-03-05"),
    createdAt: new Date("2026-03-04"),
  }).returning();

  console.log("Created campaigns:", completedCampaign.name, inProgressCampaign.name, pendingCampaign.name);

  const [completedAssignment] = await db.insert(assignments).values({
    campaignId: completedCampaign.id,
    contractorId: contractor.id,
    contractorEarningsCents: 8500,
    pickupLocation: "Tampa Print Shop",
    pickupAddress: "4201 W Kennedy Blvd, Tampa, FL 33609",
    timeline: "Complete within 3 days",
    acceptedAt: new Date("2026-02-02"),
    startedAt: new Date("2026-02-03"),
    completedAt: new Date("2026-02-05"),
  }).returning();

  const [activeAssignment] = await db.insert(assignments).values({
    campaignId: inProgressCampaign.id,
    contractorId: contractor.id,
    contractorEarningsCents: 6000,
    pickupLocation: "Tampa Print Shop",
    pickupAddress: "4201 W Kennedy Blvd, Tampa, FL 33609",
    timeline: "Complete within 5 days",
    acceptedAt: new Date("2026-02-22"),
    startedAt: new Date("2026-02-23"),
  }).returning();

  const gpsPath = [];
  const baseTime = new Date("2026-02-03T09:00:00");
  for (let i = 0; i < 120; i++) {
    gpsPath.push({
      lat: 27.9506 + (Math.random() * 0.01),
      lng: -82.4572 + (Math.random() * 0.012),
      speed: 1.2 + Math.random() * 0.8,
      timestamp: new Date(baseTime.getTime() + i * 15000).toISOString(),
    });
  }

  await db.insert(gpsSessions).values({
    assignmentId: completedAssignment.id,
    startTime: new Date("2026-02-03T09:00:00"),
    endTime: new Date("2026-02-03T12:30:00"),
    pathCoords: gpsPath,
    avgSpeed: 1.5,
    maxSpeed: 2.8,
    dayNumber: 1,
    anomalyFlags: [],
  });

  const gpsPath2 = [];
  const baseTime2 = new Date("2026-02-04T10:00:00");
  for (let i = 0; i < 100; i++) {
    gpsPath2.push({
      lat: 27.955 + (Math.random() * 0.01),
      lng: -82.45 + (Math.random() * 0.012),
      speed: 1.0 + Math.random() * 1.0,
      timestamp: new Date(baseTime2.getTime() + i * 15000).toISOString(),
    });
  }

  await db.insert(gpsSessions).values({
    assignmentId: completedAssignment.id,
    startTime: new Date("2026-02-04T10:00:00"),
    endTime: new Date("2026-02-04T13:00:00"),
    pathCoords: gpsPath2,
    avgSpeed: 1.4,
    maxSpeed: 2.5,
    dayNumber: 2,
    anomalyFlags: [],
  });

  await db.insert(proofReports).values({
    campaignId: completedCampaign.id,
    approvedAt: new Date("2026-02-06"),
    gpsSummary: { totalSessions: 2, totalPoints: 220 },
    photoUrls: [],
  });

  console.log("Created GPS sessions and proof report");

  for (let i = 0; i < 50; i++) {
    await db.insert(qrScans).values({
      campaignId: completedCampaign.id,
      scannedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      deviceType: Math.random() > 0.4 ? "mobile" : "desktop",
      lat: 27.95 + Math.random() * 0.02,
      lng: -82.46 + Math.random() * 0.02,
    });
  }

  const firstNames = ["Sarah", "James", "Maria", "David", "Lisa", "Carlos", "Jenny", "Tom", "Ana", "Robert", "Kim", "Jose"];
  for (let i = 0; i < 12; i++) {
    await db.insert(leads).values({
      campaignId: completedCampaign.id,
      firstName: firstNames[i],
      phone: `813-555-${String(1000 + i).padStart(4, "0")}`,
      email: `${firstNames[i].toLowerCase()}@example.com`,
      optedInSms: Math.random() > 0.3,
    });
  }

  console.log("Created 50 QR scans and 12 leads");

  await db.insert(transactions).values([
    {
      walletId: wallet.id,
      type: "credit",
      amountCents: 8500,
      description: "Payment for campaign: Summer Roll Promo",
      campaignId: completedCampaign.id,
      createdAt: new Date("2026-02-06"),
    },
    {
      walletId: wallet.id,
      type: "credit",
      amountCents: 7500,
      description: "Payment for campaign: Previous Job",
      createdAt: new Date("2026-01-15"),
    },
  ]);

  await db.insert(withdrawals).values({
    walletId: wallet.id,
    amountCents: 12000,
    status: "pending",
    requestedAt: new Date("2026-03-07"),
  });

  console.log("Created transactions and pending withdrawal");

  await db.insert(notifications).values([
    {
      userId: contractorUser.id,
      title: "Welcome to FlyerFi!",
      body: "Your contractor application has been approved. You're ready to start accepting jobs.",
      type: "welcome",
      link: "/app",
    },
    {
      userId: contractorUser.id,
      title: "New Job Available",
      body: "Grand Opening campaign is now available in your area.",
      type: "assignment",
      link: "/app/jobs",
    },
    {
      userId: clientUser.id,
      title: "Campaign Completed",
      body: "Summer Roll Promo has been completed! View your proof report.",
      type: "completion",
      link: "/dashboard",
    },
  ]);

  await db.insert(campaignTemplates).values([
    {
      name: "Restaurant Grand Opening",
      description: "Perfect for new restaurant launches with QR code menu preview",
      businessType: "restaurant",
      defaultEstimatedHomes: 500,
      defaultHasQR: true,
      defaultHasSMS: true,
      defaultSmsMessage: "Grand Opening! 20% off your first visit. Scan QR code for menu.",
      isPublic: true,
    },
    {
      name: "Real Estate Open House",
      description: "Drive traffic to open houses with QR virtual tours",
      businessType: "real_estate",
      defaultEstimatedHomes: 1000,
      defaultHasQR: true,
      defaultHasSMS: false,
      isPublic: true,
    },
    {
      name: "Gym Membership Drive",
      description: "Promote gym memberships with trial pass QR codes",
      businessType: "fitness",
      defaultEstimatedHomes: 750,
      defaultHasQR: true,
      defaultHasSMS: true,
      defaultSmsMessage: "Get fit! Free 7-day trial. Scan QR to claim your pass.",
      isPublic: true,
    },
  ]).onConflictDoNothing();
  console.log("✅ Campaign templates seeded");

  console.log("Seed complete!");
  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
