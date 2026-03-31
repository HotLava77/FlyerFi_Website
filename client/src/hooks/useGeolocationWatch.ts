import { useEffect, useRef } from "react";

interface UseGeolocationWatchParams {
  onPosition: (coords: { lat: number; lng: number }) => void;
  /** Minimum distance in meters before firing onPosition. Default 8m. */
  minDistanceM?: number;
}

function toRad(v: number) {
  return (v * Math.PI) / 180;
}

function distM(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/**
 * Watches GPS position but only fires onPosition when the device has moved
 * at least minDistanceM meters. This prevents unnecessary re-renders and
 * proximity recalculations when standing still.
 *
 * Battery impact: significant reduction vs firing on every GPS tick.
 */
export function useGeolocationWatch({
  onPosition,
  minDistanceM = 8,
}: UseGeolocationWatchParams): void {
  const lastRef = useRef<{ lat: number; lng: number } | null>(null);
  const cbRef = useRef(onPosition);
  cbRef.current = onPosition;

  useEffect(() => {
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const next = { lat: coords.latitude, lng: coords.longitude };
        const prev = lastRef.current;

        if (!prev || distM(prev, next) >= minDistanceM) {
          lastRef.current = next;
          cbRef.current(next);
        }
      },
      () => {},
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 8000,
      }
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [minDistanceM]);
}
