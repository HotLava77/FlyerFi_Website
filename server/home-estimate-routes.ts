/**
 * FlyerFi — Home Estimate Routes
 * File: server/home-estimate-routes.ts
 *
 * MVP behavior:
 * 1. If PostGIS/address_points exists, count residential address points.
 * 2. If PostGIS returns 0 homes, return 0. Do NOT density fallback.
 * 3. If PostGIS is not loaded, use density fallback only for temporary MVP estimates.
 * 4. Density estimates are never quote-locked.
 */

import type { Express, Request, Response } from "express";
import pg from "pg";
import { calculateCampaignPrice, PRICING } from "./config/pricing";

const { Pool } = pg;

type Confidence = "high" | "medium" | "low";

interface EstimateResult {
  homes: number;
  confidence: Confidence;
  quoteLocked: boolean;
  source: string;
  sourceBreakdown: Record<string, any>;
}

const TAMPA_BAY_DENSITY: Record<string, number> = {
  "33511": 1890,
  "33510": 1760,
  "33578": 1720,
  "33579": 1580,
  "33569": 1340,
  "33545": 1420,
  "33544": 1380,
  "33596": 1650,
  "33534": 1050,
  "33572": 1100,
  "33573": 1020,
  "33598": 420,
  "33619": 2100,
  "33610": 2400,
  "33612": 1800,
  "33603": 2600,
  "33604": 2200,
  "33605": 2400,
  "33606": 2800,
  "33607": 2100,
  "33609": 1900,
  "33611": 1800,
  "33614": 1700,
  "33615": 1500,
  "33616": 1600,
  "33617": 1650,
  "33618": 1750,
  "33624": 1700,
  "33625": 1600,
  "33626": 1550,
  "33629": 2200,
  "33613": 1750,
  "33647": 1680,
  "33563": 1200,
  "33565": 900,
  "33548": 1380,
  "33549": 1290,
  "34638": 1100,
  "34639": 1200,
  "33540": 1050,
  "33541": 980,
  default: 1400,
};

const NEW_CONSTRUCTION_BUFFER: Record<string, number> = {
  "33579": 1.12,
  "33578": 1.1,
  "33545": 1.18,
  "33544": 1.14,
  "33647": 1.08,
  "33596": 1.06,
  "33534": 1.05,
  "33598": 1.08,
  "34638": 1.1,
  "33549": 1.07,
  default: 1.03,
};

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

let postgisReady: boolean | null = null;

async function checkPostGIS(): Promise<boolean> {
  if (postgisReady !== null) return postgisReady;

  if (!pool) {
    postgisReady = false;
    return false;
  }

  try {
    await pool.query("SELECT PostGIS_version()");

    const check = await pool.query(
      "SELECT EXISTS (SELECT FROM pg_tables WHERE tablename = 'address_points') AS exists",
    );

    postgisReady = check.rows[0]?.exists === true;

    console.log(
      `[HOME-ESTIMATE] PostGIS: ${postgisReady ? "ready" : "not loaded"}`,
    );

    return postgisReady;
  } catch (error) {
    console.warn("[HOME-ESTIMATE] PostGIS check failed:", error);
    postgisReady = false;
    return false;
  }
}

async function estimateWithPostGIS(geojson: any): Promise<EstimateResult> {
  if (!pool) throw new Error("No DB pool");

  const polygon = JSON.stringify(geojson?.geometry ?? geojson);

  const result = await pool.query(
    `
    WITH selected_area AS (
      SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS geom
    ),
    residential AS (
      SELECT COUNT(*)::int AS count
      FROM address_points r, selected_area s
      WHERE r.type = 'residential'
      AND ST_Within(r.geom, s.geom)
    )
    SELECT residential.count AS parcel_residential
    FROM residential;
    `,
    [polygon],
  );

  const parcelResidential = Number(result.rows[0]?.parcel_residential ?? 0);

  const confidence: Confidence =
    parcelResidential > 500
      ? "high"
      : parcelResidential > 100
        ? "medium"
        : "low";

  return {
    homes: parcelResidential,
    confidence,
    quoteLocked: confidence === "high",
    source: "TIGER_address_points",
    sourceBreakdown: {
      parcelResidential,
    },
  };
}

function estimateWithDensity(geojson: any, zipCode?: string): EstimateResult {
  const coords =
    geojson?.geometry?.coordinates?.[0] ?? geojson?.coordinates?.[0];

  if (!Array.isArray(coords) || coords.length < 3) {
    return {
      homes: 0,
      confidence: "low",
      quoteLocked: false,
      source: "density_estimate_error",
      sourceBreakdown: { error: "Invalid polygon" },
    };
  }

  let area = 0;

  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    const [lng1, lat1] = coords[i];
    const [lng2, lat2] = coords[j];

    area += lng1 * lat2 - lng2 * lat1;
  }

  const areaDegrees = Math.abs(area / 2);
  const areaKm2 = areaDegrees * 12308 * Math.cos((27.95 * Math.PI) / 180);
  const areaSqMiles = areaKm2 * 0.386102;

  const zip = zipCode || "default";
  const density = TAMPA_BAY_DENSITY[zip] || TAMPA_BAY_DENSITY.default;
  const buffer =
    NEW_CONSTRUCTION_BUFFER[zip] || NEW_CONSTRUCTION_BUFFER.default;

  const baseHomes = Math.round(areaSqMiles * density);
  const homes = Math.round(baseHomes * buffer);

  const highGrowth = [
    "33579",
    "33545",
    "33578",
    "33544",
    "33598",
    "33647",
    "34638",
  ];

  const confidence: Confidence = highGrowth.includes(zip) ? "low" : "medium";

  return {
    homes,
    confidence,
    quoteLocked: false,
    source: "density_estimate",
    sourceBreakdown: {
      areaSqMiles: Number(areaSqMiles.toFixed(3)),
      densityPerSqMile: density,
      constructionBuffer: buffer,
      baseHomes,
      adjustedHomes: homes,
      zipCode: zip,
      warning:
        "Temporary density estimate. Not verified by residential address points.",
    },
  };
}

function flyerBuffer(confidence: Confidence): number {
  if (confidence === "high") return 1.03;
  if (confidence === "medium") return 1.06;
  return 1.12;
}

function getPolygonCentroid(coords: number[][]): { lat: number; lng: number } {
  if (!Array.isArray(coords) || coords.length === 0) {
    return { lat: 27.95, lng: -82.45 };
  }

  const lat = coords.reduce((sum, coord) => sum + coord[1], 0) / coords.length;
  const lng = coords.reduce((sum, coord) => sum + coord[0], 0) / coords.length;

  return { lat, lng };
}

function detectZipFromCoords(lat: number, lng: number): string {
  if (lat > 27.92 && lat < 28.05 && lng > -82.37 && lng < -82.22)
    return "33511";
  if (lat > 27.83 && lat < 27.93 && lng > -82.37 && lng < -82.22)
    return "33579";
  if (lat > 27.87 && lat < 27.95 && lng > -82.37 && lng < -82.27)
    return "33578";
  if (lat > 28.17 && lat < 28.32 && lng > -82.4 && lng < -82.28) return "33545";
  if (lat > 27.89 && lat < 27.97 && lng > -82.25 && lng < -82.15)
    return "33596";
  if (lat > 27.82 && lat < 27.9 && lng > -82.43 && lng < -82.32) return "33534";
  if (lat > 27.77 && lat < 27.85 && lng > -82.45 && lng < -82.35)
    return "33572";
  if (lat > 27.69 && lat < 27.78 && lng > -82.38 && lng < -82.28)
    return "33573";
  if (lat > 27.63 && lat < 27.72 && lng > -82.42 && lng < -82.3) return "33598";
  if (lat > 28.13 && lat < 28.22 && lng > -82.5 && lng < -82.4) return "33647";
  if (lat > 28.05 && lat < 28.16 && lng > -82.54 && lng < -82.44)
    return "33612";
  if (lat > 27.95 && lat < 28.05 && lng > -82.54 && lng < -82.44)
    return "33618";
  if (lat > 27.93 && lat < 28.02 && lng > -82.6 && lng < -82.5) return "33624";
  if (lat > 27.93 && lat < 28.0 && lng > -82.47 && lng < -82.42) return "33603";
  if (lat > 27.88 && lat < 27.95 && lng > -82.52 && lng < -82.44)
    return "33609";
  if (lat > 27.83 && lat < 27.9 && lng > -82.52 && lng < -82.44) return "33611";
  if (lat > 27.87 && lat < 27.95 && lng > -82.44 && lng < -82.36)
    return "33619";

  return "default";
}

export function registerHomeEstimateRoutes(app: Express) {
  app.post(
    "/api/campaigns/estimate-homes",
    async (req: Request, res: Response) => {
      try {
        const { deliveryAreaGeo, zipCode } = req.body;

        if (!deliveryAreaGeo) {
          return res.status(400).json({
            error: "deliveryAreaGeo is required",
          });
        }

        const coords =
          deliveryAreaGeo?.geometry?.coordinates?.[0] ??
          deliveryAreaGeo?.coordinates?.[0];

        if (!Array.isArray(coords) || coords.length < 3) {
          return res.status(400).json({
            error: "A valid polygon with at least 3 points is required",
          });
        }

        const centroid = getPolygonCentroid(coords);
        const zip = zipCode || detectZipFromCoords(centroid.lat, centroid.lng);

        let estimate: EstimateResult;
        const hasPostGIS = await checkPostGIS();

        if (hasPostGIS) {
          try {
            estimate = await estimateWithPostGIS(deliveryAreaGeo);

            if (estimate.homes === 0) {
              return res.json({
                homes: 0,
                estimatedHomes: 0,
                flyersNeeded: 0,
                totalPriceCents: 0,
                confidence: "low",
                quoteLocked: false,
                source: "no_residential_addresses_found",
                sourceBreakdown: {
                  reason:
                    "No residential address points were found inside this polygon.",
                },
                zipCode: zip,
                centroid,
              });
            }
          } catch (error) {
            console.warn(
              "[HOME-ESTIMATE] PostGIS query failed, using density fallback:",
              error,
            );

            estimate = estimateWithDensity(deliveryAreaGeo, zip);
          }
        } else {
          estimate = estimateWithDensity(deliveryAreaGeo, zip);
        }

        const buffer = flyerBuffer(estimate.confidence);
        const flyersNeeded = Math.ceil(estimate.homes * buffer);

        const priceCalc = calculateCampaignPrice(estimate.homes, flyersNeeded);
        const totalPriceCents = priceCalc.totalPriceCents;

        return res.json({
          homes: estimate.homes,
          estimatedHomes: estimate.homes,
          flyersNeeded,
          totalPriceCents,

          confidence: estimate.confidence,
          quoteLocked: estimate.quoteLocked,
          buffer,

          source: estimate.source,
          sourceBreakdown: estimate.sourceBreakdown,

          pricing: {
            baseRatePerHome: PRICING.BASE_RATE_PER_HOME,
            printingCostPerFlyer: PRICING.PRINTING_COST_PER_FLYER,
            printingLocked: PRICING.PRINTING_COST_PER_FLYER > 0,
            distributionCostCents: priceCalc.distributionCostCents,
            printingCostCents: priceCalc.printingCostCents,
            totalPriceCents,
            note: priceCalc.note,
          },

          zipCode: zip,
          centroid,
        });
      } catch (error) {
        console.error("[HOME-ESTIMATE] Failed:", error);

        return res.status(500).json({
          error: "Failed to estimate homes",
        });
      }
    },
  );
}
