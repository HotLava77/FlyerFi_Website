/**
 * FlyerFi — Geocoding Route
 * File: server/routes/geocode.ts
 *
 * Proxies geocoding requests server-side so:
 *   - No API keys exposed in frontend
 *   - Rate limiting controlled server-side
 *   - Provider can be swapped without frontend changes
 *
 * MVP: Uses Nominatim (free, no key needed)
 * Production: Swap GEOCODE_PROVIDER env var to "mapbox" or "google"
 *
 * TODO Production hardening:
 *   - Add Redis/DB cache for repeated ZIP/address lookups
 *   - Add rate limiting per user (e.g. 30 requests/min)
 *   - Add request deduplication
 *   - Wire Mapbox: MAPBOX_TOKEN env var
 *   - Wire Google: GOOGLE_MAPS_KEY env var
 */

import type { Express, Request, Response } from "express";

// ── In-memory cache (replace with Redis in production) ──
const geocodeCache = new Map<string, { lat: number; lng: number; display: string; cached_at: number }>();
const CACHE_TTL_MS = 1000 * 60 * 60; // 1 hour

// ── Tampa Bay bounding box — reject results outside service area ──
const TAMPA_BAY_BOUNDS = {
  minLat: 27.4, maxLat: 28.6,
  minLng: -83.0, maxLng: -81.8,
};

function inTampaBay(lat: number, lng: number): boolean {
  return (
    lat >= TAMPA_BAY_BOUNDS.minLat && lat <= TAMPA_BAY_BOUNDS.maxLat &&
    lng >= TAMPA_BAY_BOUNDS.minLng && lng <= TAMPA_BAY_BOUNDS.maxLng
  );
}

async function geocodeNominatim(query: string): Promise<{ lat: number; lng: number; display: string } | null> {
  const encoded = encodeURIComponent(query + " Florida USA");
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encoded}&limit=1&countrycodes=us`;

  const res = await fetch(url, {
    headers: {
      // Nominatim requires a real User-Agent for production use
      "User-Agent": "FlyerFi/1.0 (contact@flyerfi.com)",
      "Accept-Language": "en",
    },
  });

  if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);

  const data = await res.json();
  if (!data?.length) return null;

  return {
    lat: Number(data[0].lat),
    lng: Number(data[0].lon),
    display: data[0].display_name,
  };
}

// TODO: implement when MAPBOX_TOKEN is set
// async function geocodeMapbox(query: string) { ... }

// TODO: implement when GOOGLE_MAPS_KEY is set
// async function geocodeGoogle(query: string) { ... }

async function geocode(query: string): Promise<{ lat: number; lng: number; display: string } | null> {
  // TODO: check GEOCODE_PROVIDER env var and route accordingly
  // const provider = process.env.GEOCODE_PROVIDER || "nominatim";
  // if (provider === "mapbox") return geocodeMapbox(query);
  // if (provider === "google") return geocodeGoogle(query);
  return geocodeNominatim(query);
}

export function registerGeocodeRoutes(app: Express) {

  /**
   * POST /api/geocode
   * Body: { query: string }
   * Returns: { lat, lng, display, inServiceArea }
   *
   * TODO Production:
   *   - requireAuth middleware (prevent abuse)
   *   - Rate limit: 30 req/min per user
   *   - Replace in-memory cache with Redis
   *   - Add autocomplete endpoint: GET /api/geocode/autocomplete?q=...
   */
  app.post("/api/geocode", async (req: Request, res: Response) => {
    try {
      const { query } = req.body;

      if (!query || typeof query !== "string" || query.trim().length < 2) {
        return res.status(400).json({ error: "query must be at least 2 characters" });
      }

      const cacheKey = query.trim().toLowerCase();

      // Check cache first
      const cached = geocodeCache.get(cacheKey);
      if (cached && Date.now() - cached.cached_at < CACHE_TTL_MS) {
        return res.json({
          lat:           cached.lat,
          lng:           cached.lng,
          display:       cached.display,
          inServiceArea: inTampaBay(cached.lat, cached.lng),
          source:        "cache",
        });
      }

      const result = await geocode(query.trim());

      if (!result) {
        return res.status(404).json({ error: "Location not found" });
      }

      // Cache the result
      geocodeCache.set(cacheKey, { ...result, cached_at: Date.now() });

      return res.json({
        lat:           result.lat,
        lng:           result.lng,
        display:       result.display,
        inServiceArea: inTampaBay(result.lat, result.lng),
        source:        "nominatim", // change to "mapbox" or "google" when swapped
      });

    } catch (err: any) {
      console.error("[GEOCODE] Error:", err.message);
      return res.status(500).json({ error: "Geocoding failed" });
    }
  });
}
