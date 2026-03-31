import { retry } from "./retry";

export interface ValidateScanRequest {
  nonce: string;
  deviceId: string;
  lat?: number;
  lng?: number;
}

export interface ValidateScanResponse {
  success: boolean;
  reason?: string;
  message?: string;
  earned_coins?: number;
  total_coins?: number;
  reward?: {
    code: string;
    text: string;
    business: string;
    expires_at: string;
  };
}

export async function validateScan(
  body: ValidateScanRequest
): Promise<ValidateScanResponse> {
  return retry(async () => {
    const response = await fetch("/api/scan/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`Scan validation failed: ${response.status}`);
    return response.json() as Promise<ValidateScanResponse>;
  }, { retries: 1, delayMs: 300 });
}
