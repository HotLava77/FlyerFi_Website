type AnalyticsEventName =
  | "app_bootstrap"
  | "mission_created"
  | "mission_selected"
  | "navigation_started"
  | "arrival_detected"
  | "scan_started"
  | "scan_success"
  | "scan_failed"
  | "set_completed"
  | "reward_dismissed"
  | "category_selected"
  | "return_to_app"
  | "runtime_load_failed"
  | "scanner_timeout"
  | "camera_denied";

export function track(
  event: AnalyticsEventName,
  props?: Record<string, unknown>
) {
  const payload = {
    event,
    props: props ?? {},
    ts: new Date().toISOString(),
  };

  console.log("[analytics]", payload);

  // Swap for real endpoint when ready:
  // navigator.sendBeacon("/api/analytics", JSON.stringify(payload));
}
