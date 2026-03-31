type LogLevel = "info" | "warn" | "error";

export function log(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>
) {
  const payload = {
    level,
    message,
    meta,
    ts: new Date().toISOString(),
  };

  if (level === "error") console.error("[FlyerFi]", payload);
  else if (level === "warn") console.warn("[FlyerFi]", payload);
  else console.log("[FlyerFi]", payload);

  // future: POST to error reporting endpoint
  // if (level === "error") navigator.sendBeacon("/api/log", JSON.stringify(payload));
}
