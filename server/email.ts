import nodemailer from "nodemailer";

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM,
} = process.env;

const enabled = !!(SMTP_HOST && SMTP_USER && SMTP_PASS);

if (!enabled) {
  console.log("Email (SMTP) not configured. Email notifications will be disabled.");
}

const transporter = enabled
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const FROM = SMTP_FROM || SMTP_USER || "noreply@flyerfi.com";

async function send(to: string, subject: string, html: string): Promise<boolean> {
  if (!transporter) return false;
  try {
    await transporter.sendMail({ from: `FlyerFi <${FROM}>`, to, subject, html });
    return true;
  } catch (err) {
    console.error("Email send error:", err);
    return false;
  }
}

const base = (body: string) => `
  <div style="background:#0a0e1a;color:#fefefd;font-family:Inter,sans-serif;padding:40px;max-width:600px;margin:0 auto;border-radius:12px;">
    <div style="margin-bottom:32px;">
      <span style="font-size:24px;font-weight:800;letter-spacing:2px;">FLYER<span style="color:#3B82F6">FI</span></span>
    </div>
    ${body}
    <div style="margin-top:40px;padding-top:24px;border-top:1px solid rgba(255,255,255,0.08);font-size:12px;color:rgba(254,254,253,0.4);">
      © ${new Date().getFullYear()} FlyerFi · Tampa Bay, FL.
    </div>
  </div>
`;

export async function sendCampaignApproved(to: string, campaignName: string): Promise<void> {
  await send(
    to,
    `Your campaign "${campaignName}" has been approved`,
    base(`
      <h2 style="color:#10B981;margin-bottom:12px;">Campaign Approved ✅</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Your campaign <strong>${campaignName}</strong> has been approved and a contractor has been assigned. We'll notify you when distribution begins.</p>
      <a href="https://flyerfi.com/dashboard" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Dashboard</a>
    `)
  );
}

export async function sendCampaignCompleted(to: string, campaignName: string, homes: number): Promise<void> {
  await send(
    to,
    `Campaign "${campaignName}" completed — ${homes.toLocaleString()} homes reached!`,
    base(`
      <h2 style="color:#eeabf9;margin-bottom:12px;">Campaign Complete 🎉</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Your campaign <strong>${campaignName}</strong> has been successfully completed. <strong style="color:#fefefd;">${homes.toLocaleString()} homes</strong> were reached during this campaign.</p>
      <a href="https://flyerfi.com/dashboard" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Analytics</a>
    `)
  );
}

export async function sendContractorJobAssigned(to: string, firstName: string, campaignName: string): Promise<void> {
  await send(
    to,
    `New job assigned: ${campaignName}`,
    base(`
      <h2 style="color:#708bfc;margin-bottom:12px;">New Job Available 💼</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Hi ${firstName}, a new campaign <strong>${campaignName}</strong> has been assigned to you. Open the FlyerFi app to review the details and accept the job.</p>
      <a href="https://flyerfi.com/app/jobs" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Job</a>
    `)
  );
}

export async function sendContractorApproved(to: string, firstName: string): Promise<void> {
  await send(
    to,
    "Welcome to FlyerFi — Your account has been approved!",
    base(`
      <h2 style="color:#10B981;margin-bottom:12px;">You're Approved! 🚀</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Hi ${firstName}, congratulations! Your FlyerFi contractor account has been approved. You can now start accepting flyer distribution jobs in your area.</p>
      <a href="https://flyerfi.com/app" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">Start Earning</a>
    `)
  );
}

export async function sendContractorRejected(to: string, firstName: string, reason?: string): Promise<void> {
  await send(
    to,
    "FlyerFi — Application update",
    base(`
      <h2 style="color:#EF4444;margin-bottom:12px;">Application Update</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Hi ${firstName}, unfortunately we weren't able to approve your application at this time.${reason ? ` Reason: <em>${reason}</em>` : ""}</p>
      <p style="color:rgba(254,254,253,0.6);margin-top:16px;">If you believe this is a mistake, please contact us at support@flyerfi.com.</p>
    `)
  );
}

export async function sendWithdrawalProcessed(to: string, firstName: string, amountCents: number): Promise<void> {
  await send(
    to,
    `Withdrawal of $${(amountCents / 100).toFixed(2)} is being processed`,
    base(`
      <h2 style="color:#F59E0B;margin-bottom:12px;">Payout Processing 💰</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Hi ${firstName}, your withdrawal of <strong style="color:#fefefd;">$${(amountCents / 100).toFixed(2)}</strong> has been approved and is being transferred to your bank account. Allow 2–3 business days for ACH settlement.</p>
      <a href="https://flyerfi.com/app/wallet" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Wallet</a>
    `)
  );
}

export async function sendProofRejected(to: string, firstName: string, campaignName: string, reason: string): Promise<void> {
  await send(
    to,
    `Proof rejected for: ${campaignName}`,
    base(`
      <h2 style="color:#EF4444;margin-bottom:12px;">Proof Submission Rejected</h2>
      <p style="color:rgba(254,254,253,0.8);line-height:1.6;">Hi ${firstName}, your proof for <strong>${campaignName}</strong> was not accepted. Reason: <em>${reason}</em></p>
      <p style="color:rgba(254,254,253,0.6);margin-top:12px;">Please re-submit with the required photos and GPS data.</p>
      <a href="https://flyerfi.com/app/jobs" style="display:inline-block;margin-top:24px;padding:12px 28px;background:#3B82F6;color:#fff;border-radius:8px;text-decoration:none;font-weight:600;">View Jobs</a>
    `)
  );
}

export { enabled as emailEnabled };
