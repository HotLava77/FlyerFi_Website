export type HuntBonusEvent =
  | { type: "GOLDEN_FLYER"; label: string; points: number }
  | { type: "LUCKY_SCAN"; label: string; points: number }
  | null;

export function calculateLevel(xpTotal: number) {
  return Math.floor(xpTotal / 100) + 1;
}

export function getTier(totalPoints: number) {
  if (totalPoints >= 1000) return "platinum";
  if (totalPoints >= 500) return "gold";
  if (totalPoints >= 250) return "silver";
  return "bronze";
}

export function toDateOnly(input = new Date()) {
  return input.toISOString().slice(0, 10);
}

export function getNextStreak(
  lastScanDate: string | Date | null,
  today: string,
  currentStreak: number
) {
  if (!lastScanDate) return 1;

  const lastDateString =
    typeof lastScanDate === "string"
      ? lastScanDate.slice(0, 10)
      : lastScanDate.toISOString().slice(0, 10);

  const last = new Date(`${lastDateString}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  const diffDays = Math.floor((now.getTime() - last.getTime()) / 86400000);

  if (diffDays === 0) return currentStreak;
  if (diffDays === 1) return currentStreak + 1;
  return 1;
}

export function rollBonusEvent(): HuntBonusEvent {
  const r = Math.random();
  if (r < 0.04) return { type: "GOLDEN_FLYER", label: "Golden Flyer!", points: 20 };
  if (r < 0.14) return { type: "LUCKY_SCAN", label: "Lucky Scan!", points: 10 };
  return null;
}
