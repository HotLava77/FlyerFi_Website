/**
 * FlyerFi — Pricing Configuration
 * File: server/config/pricing.ts
 *
 * ALL pricing logic lives here — one place to change everything.
 * When print vendor is confirmed:
 *   1. Set PRINTING_COST_PER_FLYER to actual cost
 *   2. Uncomment volume discount tiers
 *   3. Adjust BASE_RATE_PER_HOME if needed
 *
 * Everything else recalculates automatically.
 */

// ─────────────────────────────────────────────────────────
// BASE RATES — update when vendor confirmed
// ─────────────────────────────────────────────────────────
export const PRICING = {
  BASE_RATE_PER_HOME:      0.68,  // distribution labor per home
  PRINTING_COST_PER_FLYER: 0.00,  // ← SET THIS when vendor confirmed
  DESIGN_FEE:              0.00,  // optional add-on — set when ready
  LANDING_PAGE_FEE:        0.00,  // optional add-on — set when ready
};

// ─────────────────────────────────────────────────────────
// VOLUME DISCOUNT TIERS
// Clients get lower per-home rate when ordering more homes
//
// HOW TO ACTIVATE:
//   1. Confirm vendor pricing
//   2. Set PRINTING_COST_PER_FLYER above
//   3. Uncomment the tiers below
//   4. Call getVolumeDiscount(homes) in home-estimate-routes.ts
// ─────────────────────────────────────────────────────────

/*
export const VOLUME_DISCOUNTS = [
  // { minHomes, maxHomes, discountPercent, label }
  // Discount applies to distribution cost only (not printing)

  { minHomes:     0, maxHomes:   499, discountPercent:  0, label: 'Standard'        },
  { minHomes:   500, maxHomes:   999, discountPercent:  5, label: '5% off — 500+'   },
  { minHomes:  1000, maxHomes:  2499, discountPercent: 10, label: '10% off — 1,000+' },
  { minHomes:  2500, maxHomes:  4999, discountPercent: 15, label: '15% off — 2,500+' },
  { minHomes:  5000, maxHomes:  9999, discountPercent: 20, label: '20% off — 5,000+' },
  { minHomes: 10000, maxHomes: 99999, discountPercent: 25, label: '25% off — 10,000+' },
];

export function getVolumeDiscount(homes: number): {
  discountPercent: number;
  label:           string;
  multiplier:      number;
} {
  const tier = VOLUME_DISCOUNTS.slice().reverse()
    .find(t => homes >= t.minHomes) ?? VOLUME_DISCOUNTS[0];

  return {
    discountPercent: tier.discountPercent,
    label:           tier.label,
    multiplier:      1 - (tier.discountPercent / 100),
  };
}
*/

// ─────────────────────────────────────────────────────────
// RECURRING CAMPAIGN DISCOUNT
// Clients who run multiple campaigns per month get a loyalty rate
//
// ACTIVATE: uncomment when ready
// ─────────────────────────────────────────────────────────

/*
export const RECURRING_DISCOUNTS = {
  // campaignsPerMonth → additional discount on top of volume
  2:  0.03,  // 3% off — running 2 campaigns/month
  3:  0.05,  // 5% off — running 3 campaigns/month
  5:  0.08,  // 8% off — running 5+ campaigns/month
  10: 0.12,  // 12% off — power client 10+/month
};

export function getRecurringDiscount(campaignsPerMonth: number): number {
  const thresholds = Object.keys(RECURRING_DISCOUNTS)
    .map(Number)
    .sort((a, b) => b - a);
  const match = thresholds.find(t => campaignsPerMonth >= t);
  return match ? RECURRING_DISCOUNTS[match as keyof typeof RECURRING_DISCOUNTS] : 0;
}
*/

// ─────────────────────────────────────────────────────────
// COMBINED PRICE CALCULATOR
// Call this from home-estimate-routes.ts
//
// ACTIVATE: uncomment when vendor confirmed + discounts ready
// ─────────────────────────────────────────────────────────

/*
export function calculateCampaignPrice(
  homes:              number,
  flyersNeeded:       number,
  campaignsPerMonth?: number,
): {
  distributionCost:    number;
  printingCost:        number;
  volumeDiscount:      { percent: number; label: string; savingsAmount: number };
  recurringDiscount:   { percent: number; savingsAmount: number };
  subtotal:            number;
  totalPriceCents:     number;
  pricePerHome:        number;
} {
  // Base costs before discounts
  const baseDistribution = homes        * PRICING.BASE_RATE_PER_HOME;
  const basePrinting     = flyersNeeded * PRICING.PRINTING_COST_PER_FLYER;

  // Volume discount on distribution only
  const volumeDisc    = getVolumeDiscount(homes);
  const discountedDist = baseDistribution * volumeDisc.multiplier;
  const volumeSavings  = baseDistribution - discountedDist;

  // Recurring discount on top (distribution only)
  const recurringPct    = getRecurringDiscount(campaignsPerMonth ?? 1);
  const recurringAdj    = discountedDist * recurringPct;
  const finalDist       = discountedDist - recurringAdj;

  const subtotal        = finalDist + basePrinting;
  const totalPriceCents = Math.round(subtotal * 100);

  return {
    distributionCost:  finalDist,
    printingCost:      basePrinting,
    volumeDiscount: {
      percent:       volumeDisc.discountPercent,
      label:         volumeDisc.label,
      savingsAmount: volumeSavings,
    },
    recurringDiscount: {
      percent:       recurringPct * 100,
      savingsAmount: recurringAdj,
    },
    subtotal,
    totalPriceCents,
    pricePerHome: finalDist / homes,
  };
}
*/

// ─────────────────────────────────────────────────────────
// ACTIVE CALCULATOR (no discounts — vendor pending)
// This is what home-estimate-routes.ts calls right now
// ─────────────────────────────────────────────────────────
export function calculateCampaignPrice(
  homes:      number,
  flyersNeeded: number,
): {
  distributionCostCents: number;
  printingCostCents:     number;
  totalPriceCents:       number;
  note:                  string;
} {
  const distributionCost = homes        * PRICING.BASE_RATE_PER_HOME;
  const printingCost     = flyersNeeded * PRICING.PRINTING_COST_PER_FLYER;
  const total            = distributionCost + printingCost;

  return {
    distributionCostCents: Math.round(distributionCost * 100),
    printingCostCents:     Math.round(printingCost * 100),
    totalPriceCents:       Math.round(total * 100),
    note: PRICING.PRINTING_COST_PER_FLYER === 0
      ? 'Print pricing TBD — distribution cost only. Volume discounts pending vendor confirmation.'
      : 'Full pricing active.',
  };
}
