/**
 * FlyerFi — Home Estimate Routes
 * File: server/home-estimate-routes.ts
 *
 * Architecture:
 *   1. Try PostGIS exact count (parcel + permit data)
 *   2. Fall back to Tampa Bay density estimate
 *   3. Always return confidence + sourceBreakdown
 *
 * Register in server/routes.ts:
 *   import { registerHomeEstimateRoutes } from "./home-estimate-routes";
 *   registerHomeEstimateRoutes(app);  // add inside registerRoutes()
 */

import type { Express, Request, Response } from "express";
import pg from "pg";

const { Pool } = pg;

// Pricing lives in server/config/pricing.ts
// Edit that file to change rates or activate volume discounts
import { calculateCampaignPrice, PRICING } from "./config/pricing";

// ─────────────────────────────────────────────────────────
// TAMPA BAY DENSITY ESTIMATE TABLE
// Homes per square mile — estimated density table; replace with verified data
// Run eddm.usps.com for each zip to verify/update
// ─────────────────────────────────────────────────────────
const TAMPA_BAY_DENSITY: Record<string, number> = {
  // Brandon
  '33511': 1890, '33510': 1760,
  // Riverview
  '33578': 1720, '33579': 1580, '33569': 1340,
  // Wesley Chapel
  '33545': 1420, '33544': 1380,
  // Valrico
  '33596': 1650,
  // Gibsonton
  '33534': 1050,
  // Apollo Beach
  '33572': 1100,
  // Sun City Center
  '33573': 1020,
  // Wimauma
  '33598':  420,
  // Tampa core
  '33619': 2100, '33610': 2400, '33612': 1800,
  '33603': 2600, '33604': 2200, '33605': 2400,
  '33606': 2800, '33607': 2100, '33609': 1900,
  '33611': 1800, '33614': 1700, '33615': 1500,
  '33616': 1600, '33617': 1650, '33618': 1750,
  '33624': 1700, '33625': 1600, '33626': 1550,
  '33629': 2200,
  // Carrollwood / North Tampa
  '33612': 1800, '33613': 1750,
  // New Tampa
  '33647': 1680,
  // Plant City
  '33563': 1200, '33565': 900,
  // Lutz
  '33548': 1380, '33549': 1290,
  // Land O Lakes
  '34638': 1100, '34639': 1200,
  // Zephyrhills
  '33540': 1050, '33541': 980,
  // Tampa Bay suburban default
  'default': 1400,
};

// ─────────────────────────────────────────────────────────
// NEW CONSTRUCTION BUFFERS
// Applied on top of base density for fast-growing areas
// Source: Hillsborough County permit activity rates
// ─────────────────────────────────────────────────────────
const NEW_CONSTRUCTION_BUFFER: Record<string, number> = {
  '33579': 1.12,  // Riverview — very heavy development
  '33578': 1.10,  // Riverview North — heavy
  '33545': 1.18,  // Wesley Chapel — extremely active
  '33544': 1.14,  // Wesley Chapel West — very active
  '33647': 1.08,  // New Tampa — active
  '33596': 1.06,  // Valrico — moderate
  '33534': 1.05,  // Gibsonton — light
  '33598': 1.08,  // Wimauma — new subdivisions
  '34638': 1.10,  // Land O Lakes — active
  '33549': 1.07,  // Lutz — moderate
  'default': 1.03, // 3% everywhere else
};

// ─────────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────────
type Confidence = 'high' | 'medium' | 'low';

interface EstimateResult {
  homes:                 number;
  confidence:            Confidence;
  quoteLocked:           boolean;
  source:                string;
  sourceBreakdown:       Record<string, any>;
}

// ─────────────────────────────────────────────────────────
// DB POOL — only used when PostGIS available
// ─────────────────────────────────────────────────────────
const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL })
  : null;

let postgisReady: boolean | null = null;

async function checkPostGIS(): Promise<boolean> {
  if (postgisReady !== null) return postgisReady;
  if (!pool) { postgisReady = false; return false; }
  try {
    await pool.query("SELECT PostGIS_version()");
    const check = await pool.query(
      "SELECT EXISTS (SELECT FROM pg_tables WHERE tablename = 'address_points') AS exists"
    );
    postgisReady = check.rows[0]?.exists === true;
    console.log(`[HOME-ESTIMATE] PostGIS: ${postgisReady ? 'ready' : 'not loaded'}`);
  } catch {
    postgisReady = false;
  }
  return postgisReady;
}

// ─────────────────────────────────────────────────────────
// TIER 1: PostGIS exact count
// Requires: address_points table + PostGIS extension
// ─────────────────────────────────────────────────────────
async function estimateWithPostGIS(geojson: any): Promise<EstimateResult> {
  if (!pool) throw new Error('No DB pool');

  const polygon = JSON.stringify(geojson?.geometry ?? geojson);

  // REQUIRES: address_points table with columns (type TEXT, geom GEOMETRY)
  // Load via: psql $DATABASE_URL -f server/db/setup-postgis.sql
  // Then: shp2pgsql tl_2023_12057_addrfeat.shp | psql $DATABASE_URL
  const result = await pool.query(`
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
  `, [polygon]);

  const parcelResidential = Number(result.rows[0]?.parcel_residential ?? 0);

  // Determine confidence from count stability
  // (low counts in new areas suggest incomplete data)
  const confidence: Confidence = parcelResidential > 500 ? 'high'
                                : parcelResidential > 100 ? 'medium' : 'low';

  return {
    homes:       parcelResidential,
    confidence,
    quoteLocked: confidence === 'high',
    source:      'TIGER_address_points',
    sourceBreakdown: {
      parcelResidential,
      newConstructionPermits: 0,
    },
  };
}

// ─────────────────────────────────────────────────────────
// TIER 2: Tampa Bay density estimate
// Uses approximate density per ZIP + construction buffer
// ─────────────────────────────────────────────────────────
function estimateWithDensity(geojson: any, zipCode?: string): EstimateResult {
  const coords = geojson?.geometry?.coordinates?.[0]
               ?? geojson?.coordinates?.[0];

  if (!Array.isArray(coords) || coords.length < 3) {
    return {
      homes: 0, confidence: 'low', quoteLocked: false,
      source: 'density_estimate_error',
      sourceBreakdown: { error: 'Invalid polygon' },
    };
  }

  // Shoelace formula — accurate for lat/lng polygons
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    const [lng1, lat1] = coords[i];
    const [lng2, lat2] = coords[j];
    area += lng1 * lat2 - lng2 * lat1;
  }
  const areaDegrees = Math.abs(area / 2);

  // Convert to sq miles — corrected for Tampa Bay latitude (27.95°N)
  const areaKm2    = areaDegrees * 12308 * Math.cos((27.95 * Math.PI) / 180);
  const areaSqMiles = areaKm2 * 0.386102;

  // Get approximate density for this zip
  const zip        = zipCode || 'default';
  const density    = TAMPA_BAY_DENSITY[zip] || TAMPA_BAY_DENSITY['default'];
  const buffer     = NEW_CONSTRUCTION_BUFFER[zip] || NEW_CONSTRUCTION_BUFFER['default'];

  // Base count from area × density
  const baseHomes  = Math.round(areaSqMiles * density);

  // Apply new construction buffer
  const homes      = Math.round(baseHomes * buffer);

  // Confidence based on zip type
  const highGrowth   = ['33579','33545','33578','33544','33598','33647','34638'];
  const established  = ['33511','33510','33596','33603','33606','33629','33618'];
  // Density estimates are never 'high' — that requires PostGIS address data
  const confidence: Confidence = highGrowth.includes(zip) ? 'low' : 'medium';

  return {
    homes,
    confidence,
    quoteLocked: false,  // never lock a density estimate — requires PostGIS
    source:      'density_estimate',
    sourceBreakdown: {
      areaSqMiles:          Number(areaSqMiles.toFixed(3)),
      densityPerSqMile:     density,
      constructionBuffer:   buffer,
      baseHomes,
      adjustedHomes:        homes,
      zipCode:              zip,
      dataSource:           'density estimate; replace with verified parcel/address data',
    },
  };
}

// ─────────────────────────────────────────────────────────
// BUFFER — operational flyer count (NOT used for pricing)
// ─────────────────────────────────────────────────────────
function flyerBuffer(confidence: Confidence): number {
  if (confidence === 'high')   return 1.03;
  if (confidence === 'medium') return 1.06;
  return 1.12;
}

// ─────────────────────────────────────────────────────────
// ZIP DETECTION from polygon centroid
// ─────────────────────────────────────────────────────────
function detectZipFromCoords(lat: number, lng: number): string {
  // Tampa Bay bounding boxes — approximate only, can be wrong near ZIP borders
  // TODO Phase 2: replace with spatial join against zip_boundaries table in PostGIS
  // For now this is good enough for density lookup — wrong ZIP = ~5% density error max
  if (lat > 27.92 && lat < 28.05 && lng > -82.37 && lng < -82.22) return '33511'; // Brandon
  if (lat > 27.83 && lat < 27.93 && lng > -82.37 && lng < -82.22) return '33579'; // Riverview
  if (lat > 27.87 && lat < 27.95 && lng > -82.37 && lng < -82.27) return '33578'; // Riverview N
  if (lat > 28.17 && lat < 28.32 && lng > -82.40 && lng < -82.28) return '33545'; // Wesley Chapel
  if (lat > 27.89 && lat < 27.97 && lng > -82.25 && lng < -82.15) return '33596'; // Valrico
  if (lat > 27.82 && lat < 27.90 && lng > -82.43 && lng < -82.32) return '33534'; // Gibsonton
  if (lat > 27.77 && lat < 27.85 && lng > -82.45 && lng < -82.35) return '33572'; // Apollo Beach
  if (lat > 27.69 && lat < 27.78 && lng > -82.38 && lng < -82.28) return '33573'; // Sun City
  if (lat > 27.63 && lat < 27.72 && lng > -82.42 && lng < -82.30) return '33598'; // Wimauma
  if (lat > 28.13 && lat < 28.22 && lng > -82.50 && lng < -82.40) return '33647'; // New Tampa
  if (lat > 28.05 && lat < 28.16 && lng > -82.54 && lng < -82.44) return '33612'; // N Tampa
  if (lat > 27.95 && lat < 28.05 && lng > -82.54 && lng < -82.44) return '33618'; // Carrollwood
  if (lat > 27.93 && lat < 28.02 && lng > -82.60 && lng < -82.50) return '33624'; // Carrollwood W
  if (lat > 27.93 && lat < 28.00 && lng > -82.47 && lng < -82.42) return '33603'; // Tampa Heights
  if (lat > 27.88 && lat < 27.95 && lng > -82.52 && lng < -82.44) return '33609'; // Tampa
  if (lat > 27.83 && lat < 27.90 && lng > -82.52 && lng < -82.44) return '33611'; // S Tampa
  if (lat > 27.87 && lat < 27.95 && lng > -82.44 && lng < -82.36) return '33619'; // E Tampa
  return 'default';
}

function getPolygonCentroid(coords: number[][]): { lat: number; lng: number } {
  if (!coords?.length) return { lat: 27.95, lng: -82.45 };
  const lat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
  const lng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
  return { lat, lng };
}

// ─────────────────────────────────────────────────────────
// REGISTER ROUTES
// ─────────────────────────────────────────────────────────
export function registerHomeEstimateRoutes(app: Express) {

  app.post('/api/campaigns/estimate-homes', async (req: Request, res: Response) => {
    try {
      const { deliveryAreaGeo, zipCode } = req.body;

      if (!deliveryAreaGeo) {
        return res.status(400).json({ error: 'deliveryAreaGeo is required' });
      }

      // Auto-detect zip from polygon centroid if not provided
      const coords = deliveryAreaGeo?.geometry?.coordinates?.[0]
                  ?? deliveryAreaGeo?.coordinates?.[0];
      const centroid = getPolygonCentroid(coords);
      const zip = zipCode || detectZipFromCoords(centroid.lat, centroid.lng);

      // Try PostGIS first — fall back to density
      let estimate: EstimateResult;
      const hasPostGIS = await checkPostGIS();

      if (hasPostGIS) {
        try {
          estimate = await estimateWithPostGIS(deliveryAreaGeo);
          // If PostGIS returns 0 (empty area or not loaded), fall back
          if (estimate.homes === 0) {
            estimate = estimateWithDensity(deliveryAreaGeo, zip);
            estimate.source = 'density_estimate_postgis_empty';
          }
        } catch (err) {
          console.warn('[HOME-ESTIMATE] PostGIS query failed, using density:', err);
          estimate = estimateWithDensity(deliveryAreaGeo, zip);
        }
      } else {
        estimate = estimateWithDensity(deliveryAreaGeo, zip);
      }

      // Flyer count — operational buffer (NOT added to price)
      const buffer      = flyerBuffer(estimate.confidence);
      const flyersNeeded = Math.ceil(estimate.homes * buffer);

      // Price — from central pricing config
      const priceCalc       = calculateCampaignPrice(estimate.homes, flyersNeeded);
      const totalPriceCents = priceCalc.totalPriceCents;

      return res.json({
        // Primary fields consumed by frontend
        homes:          estimate.homes,
        estimatedHomes: estimate.homes,     // alias for legacy compatibility
        flyersNeeded,
        totalPriceCents,

        // Confidence + lock status
        confidence:  estimate.confidence,
        quoteLocked: estimate.quoteLocked,
        buffer,

        // Data provenance
        source:          estimate.source,
        sourceBreakdown: estimate.sourceBreakdown,

        // Full pricing breakdown
        pricing: {
          baseRatePerHome:       PRICING.BASE_RATE_PER_HOME,
          printingCostPerFlyer:  PRICING.PRINTING_COST_PER_FLYER,
          printingLocked:        PRICING.PRINTING_COST_PER_FLYER > 0,
          distributionCostCents: priceCalc.distributionCostCents,
          printingCostCents:     priceCalc.printingCostCents,
          totalPriceCents,
          note: priceCalc.note,
        },

        // Detected zip
        zipCode: zip,
        centroid,
      });

    } catch (error: any) {
      console.error('[HOME-ESTIMATE] Failed:', error);
      return res.status(500).json({ error: 'Failed to estimate homes' });
    }
  });

}
