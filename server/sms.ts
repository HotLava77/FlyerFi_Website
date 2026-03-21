import twilio from "twilio";

if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
  console.warn("Twilio credentials not set. SMS functionality will be disabled.");
}

export const twilioClient =
  process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
    ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
    : null;

export const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER || "";

export async function sendSMS(to: string, message: string) {
  if (!twilioClient) throw new Error("Twilio not configured");
  const result = await twilioClient.messages.create({
    to,
    from: TWILIO_PHONE,
    body: message,
  });
  return result;
}

export async function sendMMS(to: string, message: string, mediaUrl: string) {
  if (!twilioClient) throw new Error("Twilio not configured");
  const result = await twilioClient.messages.create({
    to,
    from: TWILIO_PHONE,
    body: message,
    mediaUrl: [mediaUrl],
  });
  return result;
}

export async function sendDripCampaign(
  phoneNumbers: string[],
  messages: string[],
  intervalMinutes: number = 60
) {
  if (!twilioClient) throw new Error("Twilio not configured");
  const results = [];
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    const sendAt = new Date(Date.now() + i * intervalMinutes * 60 * 1000);
    for (const phone of phoneNumbers) {
      try {
        const result = await twilioClient.messages.create({
          to: phone,
          from: TWILIO_PHONE,
          body: message,
          scheduleType: "fixed",
          sendAt: sendAt.toISOString(),
        } as any);
        results.push({ phone, messageId: result.sid, status: "scheduled" });
      } catch (error: any) {
        results.push({ phone, error: error.message, status: "failed" });
      }
    }
  }
  return results;
}

export function handleIncomingSMS(body: any) {
  const { From, Body, MediaUrl0 } = body;
  return {
    from: From,
    body: Body,
    mediaUrl: MediaUrl0 || null,
    timestamp: new Date().toISOString(),
  };
}
