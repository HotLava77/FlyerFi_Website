import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn("STRIPE_SECRET_KEY not set. Stripe functionality will be disabled.");
}

export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-12-18.acacia" as any,
    })
  : null;

export async function createStripeConnectAccount(email: string, contractorId: string) {
  if (!stripe) throw new Error("Stripe not configured");
  const account = await stripe.accounts.create({
    type: "express",
    email,
    capabilities: { transfers: { requested: true } },
    metadata: { contractorId },
  });
  return account;
}

export async function createAccountLink(accountId: string, refreshUrl: string, returnUrl: string) {
  if (!stripe) throw new Error("Stripe not configured");
  const accountLink = await stripe.accountLinks.create({
    account: accountId,
    refresh_url: refreshUrl,
    return_url: returnUrl,
    type: "account_onboarding",
  });
  return accountLink;
}

export async function processWithdrawal(
  stripeAccountId: string,
  amountCents: number,
  description: string
) {
  if (!stripe) throw new Error("Stripe not configured");
  const stripeFee = Math.min(Math.round(amountCents * 0.008), 500);
  const netAmount = amountCents - stripeFee;
  const transfer = await stripe.transfers.create({
    amount: netAmount,
    currency: "usd",
    destination: stripeAccountId,
    description,
  });
  return { transfer, stripeFee, netAmount };
}
