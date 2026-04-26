/**
 * FlyerFi — Contractor Wallet Page (Production)
 * File: client/src/pages/contractor/WalletPage.tsx
 *
 * Full implementation per FDD:
 * - Balance display (available, pending, total earned)
 * - Transaction history with campaign names
 * - Withdrawal flow with fee disclosure
 * - Stripe Connect bank account status
 * - Withdrawal request status tracking
 */

import React, { useState, useEffect } from "react";

interface Transaction {
  id: string;
  type: "EARNING" | "WITHDRAWAL" | "BONUS";
  amount: number;
  description: string;
  status: string;
  createdAt: string;
  jobId?: string;
}
interface WalletData {
  balance: number;
  totalEarned: number;
  pendingPayout: number;
  stripeConnected: boolean;
  bankLast4?: string;
  bankName?: string;
}

const C = {
  bg: "#080D1A",
  surface: "#0F1629",
  border: "rgba(255,255,255,0.07)",
  text: "#F1F5F9",
  muted: "#64748B",
  sub: "#94A3B8",
  green: "#22C55E",
  red: "#EF4444",
  yellow: "#F59E0B",
  blue: "#3B82F6",
};

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(n);
}
function formatDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function WalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [withdrawAmt, setWithdrawAmt] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawDone, setWithdrawDone] = useState(false);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "earnings" | "withdrawals">(
    "all",
  );

  useEffect(() => {
    Promise.all([
      fetch("/api/contractor/wallet").then((r) => r.json()),
      fetch("/api/contractor/wallet/transactions").then((r) => r.json()),
    ])
      .then(([w, txns]) => {
        setWallet(w);
        setTransactions(txns);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleWithdraw = async () => {
    const amt = parseFloat(withdrawAmt);
    if (!amt || amt <= 0) {
      setWithdrawError("Enter a valid amount.");
      return;
    }
    if (wallet && amt > wallet.balance) {
      setWithdrawError("Amount exceeds available balance.");
      return;
    }
    if (amt < 10) {
      setWithdrawError("Minimum withdrawal is $10.00.");
      return;
    }

    setWithdrawing(true);
    setWithdrawError(null);
    try {
      const res = await fetch("/api/contractor/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error);
      }
      setWithdrawDone(true);
      // Refresh wallet
      const updated = await fetch("/api/contractor/wallet").then((r) =>
        r.json(),
      );
      setWallet(updated);
    } catch (e: any) {
      setWithdrawError(e.message ?? "Withdrawal failed. Please try again.");
    } finally {
      setWithdrawing(false);
    }
  };

  const fee = parseFloat(withdrawAmt)
    ? Math.min(parseFloat(withdrawAmt) * 0.008, 5)
    : 0;
  const netAmount = parseFloat(withdrawAmt) ? parseFloat(withdrawAmt) - fee : 0;
  const filteredTx = transactions.filter((t) =>
    filter === "all"
      ? true
      : filter === "earnings"
        ? t.type === "EARNING" || t.type === "BONUS"
        : t.type === "WITHDRAWAL",
  );

  if (loading)
    return (
      <div
        style={{
          background: C.bg,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            border: `3px solid ${C.blue}33`,
            borderTopColor: C.blue,
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <style>{`@keyframes spin { to { transform: rotate(360deg) } }`}</style>
      </div>
    );

  return (
    <div
      style={{
        background: C.bg,
        minHeight: "100vh",
        fontFamily: "'DM Sans',sans-serif",
        color: C.text,
        paddingBottom: 80,
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg) } }
        @keyframes slideUp { from { transform:translateY(100%); opacity:0 } to { transform:none; opacity:1 } }
        * { box-sizing: border-box; }
      `}</style>

      {/* Header */}
      <div
        style={{
          padding: "24px 20px 0",
          background: C.surface,
          borderBottom: `1px solid ${C.border}`,
        }}
      >
        <div
          style={{
            fontSize: 13,
            color: C.muted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.8px",
            marginBottom: 4,
          }}
        >
          Your Wallet
        </div>
        <div style={{ fontSize: 13, color: C.sub, marginBottom: 20 }}>
          Earnings are released after admin approves your proof of delivery
        </div>

        {/* Balance cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 1,
            margin: "0 -20px",
            borderTop: `1px solid ${C.border}`,
          }}
        >
          {[
            {
              label: "Available",
              value: wallet?.balance ?? 0,
              color: C.green,
              main: true,
            },
            {
              label: "Pending",
              value: wallet?.pendingPayout ?? 0,
              color: C.yellow,
              main: false,
            },
            {
              label: "Total Earned",
              value: wallet?.totalEarned ?? 0,
              color: C.sub,
              main: false,
            },
          ].map((card, i) => (
            <div
              key={i}
              style={{
                padding: "20px 16px",
                background: card.main ? "rgba(34,197,94,0.06)" : "transparent",
                borderRight: i < 2 ? `1px solid ${C.border}` : "none",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: C.muted,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.6px",
                  marginBottom: 6,
                }}
              >
                {card.label}
              </div>
              <div
                style={{
                  fontSize: card.main ? 28 : 20,
                  fontWeight: 800,
                  color: card.color,
                  fontFamily: "'JetBrains Mono',monospace",
                  letterSpacing: "-0.5px",
                }}
              >
                {formatMoney(card.value)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bank account status */}
      <div style={{ margin: "16px 20px 0" }}>
        <div
          style={{
            background: wallet?.stripeConnected
              ? "rgba(34,197,94,0.08)"
              : "rgba(239,68,68,0.08)",
            border: `1px solid ${wallet?.stripeConnected ? C.green : C.red}33`,
            borderRadius: 12,
            padding: "12px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: wallet?.stripeConnected
                  ? "rgba(34,197,94,0.15)"
                  : "rgba(239,68,68,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
              }}
            >
              🏦
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                {wallet?.stripeConnected
                  ? `${wallet.bankName ?? "Bank"} ····${wallet.bankLast4}`
                  : "No bank account linked"}
              </div>
              <div style={{ fontSize: 12, color: C.muted }}>
                {wallet?.stripeConnected
                  ? "ACH transfers enabled"
                  : "Required for withdrawals"}
              </div>
            </div>
          </div>
          {!wallet?.stripeConnected && (
            <button
              onClick={() =>
                fetch("/api/contractor/stripe/onboard")
                  .then((r) => r.json())
                  .then((d) => (window.location.href = d.url))
              }
              style={{
                background: C.blue,
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 700,
                color: "#fff",
                cursor: "pointer",
              }}
            >
              Link Bank
            </button>
          )}
        </div>
      </div>

      {/* Withdraw button */}
      {wallet?.stripeConnected && (wallet?.balance ?? 0) >= 10 && (
        <div style={{ padding: "16px 20px 0" }}>
          <button
            onClick={() => {
              setShowWithdraw(true);
              setWithdrawDone(false);
              setWithdrawAmt("");
              setWithdrawError(null);
            }}
            style={{
              width: "100%",
              background: "linear-gradient(135deg,#22C55E,#16A34A)",
              border: "none",
              borderRadius: 14,
              padding: "16px",
              fontSize: 16,
              fontWeight: 800,
              color: "#fff",
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(34,197,94,0.25)",
            }}
          >
            💸 Request Withdrawal
          </button>
        </div>
      )}

      {/* Transaction history */}
      <div style={{ padding: "24px 20px 0" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 700 }}>
            Transaction History
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {(["all", "earnings", "withdrawals"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                style={{
                  background:
                    filter === f ? C.blue + "22" : "rgba(255,255,255,0.05)",
                  border: `1px solid ${filter === f ? C.blue : C.border}`,
                  borderRadius: 20,
                  padding: "4px 12px",
                  fontSize: 11,
                  fontWeight: 600,
                  color: filter === f ? C.blue : C.muted,
                  cursor: "pointer",
                  textTransform: "capitalize",
                }}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "40px 20px",
              color: C.muted,
              fontSize: 14,
              background: "rgba(255,255,255,0.02)",
              borderRadius: 12,
              border: `1px dashed ${C.border}`,
            }}
          >
            No transactions yet
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {filteredTx.map((tx) => (
              <div
                key={tx.id}
                style={{
                  background: C.surface,
                  border: `1px solid ${C.border}`,
                  borderRadius: 12,
                  padding: "14px 16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      flexShrink: 0,
                      background:
                        tx.type === "EARNING"
                          ? "rgba(34,197,94,0.12)"
                          : tx.type === "BONUS"
                            ? "rgba(245,158,11,0.12)"
                            : "rgba(239,68,68,0.08)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 16,
                    }}
                  >
                    {tx.type === "EARNING"
                      ? "💵"
                      : tx.type === "BONUS"
                        ? "⭐"
                        : "🏦"}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>
                      {tx.description}
                    </div>
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
                      {formatDate(tx.createdAt)} ·{" "}
                      <span
                        style={{
                          color:
                            tx.status === "COMPLETED"
                              ? C.green
                              : tx.status === "PENDING"
                                ? C.yellow
                                : C.red,
                          fontWeight: 600,
                        }}
                      >
                        {tx.status}
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    fontFamily: "'JetBrains Mono',monospace",
                    color:
                      tx.type === "WITHDRAWAL"
                        ? C.red
                        : tx.type === "BONUS"
                          ? C.yellow
                          : C.green,
                  }}
                >
                  {tx.type === "WITHDRAWAL" ? "-" : "+"}
                  {formatMoney(tx.amount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── WITHDRAWAL MODAL ── */}
      {showWithdraw && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "flex-end",
            zIndex: 100,
          }}
          onClick={() => setShowWithdraw(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#111827",
              borderRadius: "24px 24px 0 0",
              padding: "28px 24px 48px",
              width: "100%",
              border: `1px solid ${C.border}`,
              animation: "slideUp 0.25s ease-out",
            }}
          >
            <div
              style={{
                width: 40,
                height: 4,
                background: "#374151",
                borderRadius: 2,
                margin: "0 auto 24px",
              }}
            />

            {withdrawDone ? (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 8 }}>
                  Request Submitted!
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: C.sub,
                    maxWidth: 280,
                    margin: "0 auto",
                  }}
                >
                  Admin will process your withdrawal within 2–3 business days.
                  You'll receive a notification when funds are transferred.
                </div>
                <button
                  onClick={() => setShowWithdraw(false)}
                  style={{
                    marginTop: 20,
                    background: "rgba(255,255,255,0.08)",
                    border: "none",
                    borderRadius: 12,
                    padding: "12px 32px",
                    color: C.text,
                    cursor: "pointer",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>
                  Request Withdrawal
                </div>
                <div style={{ fontSize: 14, color: C.sub, marginBottom: 24 }}>
                  Available balance:{" "}
                  <strong style={{ color: C.green }}>
                    {formatMoney(wallet?.balance ?? 0)}
                  </strong>
                </div>

                {/* Amount input */}
                <div style={{ position: "relative", marginBottom: 16 }}>
                  <div
                    style={{
                      position: "absolute",
                      left: 16,
                      top: "50%",
                      transform: "translateY(-50%)",
                      fontSize: 20,
                      fontWeight: 700,
                      color: C.muted,
                    }}
                  >
                    $
                  </div>
                  <input
                    type="number"
                    value={withdrawAmt}
                    onChange={(e) => {
                      setWithdrawAmt(e.target.value);
                      setWithdrawError(null);
                    }}
                    placeholder="0.00"
                    style={{
                      width: "100%",
                      background: "rgba(255,255,255,0.05)",
                      border: `1.5px solid ${withdrawError ? C.red : C.border}`,
                      borderRadius: 12,
                      padding: "16px 16px 16px 36px",
                      fontSize: 24,
                      fontWeight: 800,
                      color: C.text,
                      outline: "none",
                      fontFamily: "'JetBrains Mono',monospace",
                    }}
                  />
                  <button
                    onClick={() => setWithdrawAmt(String(wallet?.balance ?? 0))}
                    style={{
                      position: "absolute",
                      right: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "rgba(59,130,246,0.15)",
                      border: `1px solid ${C.blue}33`,
                      borderRadius: 6,
                      padding: "4px 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: C.blue,
                      cursor: "pointer",
                    }}
                  >
                    MAX
                  </button>
                </div>

                {withdrawError && (
                  <div style={{ fontSize: 13, color: C.red, marginBottom: 12 }}>
                    {withdrawError}
                  </div>
                )}

                {/* Fee breakdown */}
                {parseFloat(withdrawAmt) > 0 && (
                  <div
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      border: `1px solid ${C.border}`,
                      borderRadius: 10,
                      padding: "12px 14px",
                      marginBottom: 16,
                    }}
                  >
                    {[
                      {
                        label: "Withdrawal amount",
                        value: formatMoney(parseFloat(withdrawAmt)),
                      },
                      {
                        label: "Processing fee (0.8%, max $5)",
                        value: `-${formatMoney(fee)}`,
                        color: C.red,
                      },
                      {
                        label: "You receive",
                        value: formatMoney(netAmount),
                        color: C.green,
                        bold: true,
                      },
                    ].map((row, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13,
                          padding: "3px 0",
                          borderTop: i > 0 ? `1px solid ${C.border}` : "none",
                          paddingTop: i > 0 ? 6 : 3,
                        }}
                      >
                        <span style={{ color: C.muted }}>{row.label}</span>
                        <span
                          style={{
                            fontWeight: row.bold ? 800 : 600,
                            color: row.color ?? C.text,
                            fontFamily: "'JetBrains Mono',monospace",
                          }}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    fontSize: 12,
                    color: C.muted,
                    marginBottom: 16,
                    textAlign: "center",
                  }}
                >
                  🏦 Funds sent to {wallet?.bankName} ····{wallet?.bankLast4} ·
                  2–5 business days
                </div>

                <button
                  onClick={handleWithdraw}
                  disabled={withdrawing || !withdrawAmt}
                  style={{
                    width: "100%",
                    background: "linear-gradient(135deg,#22C55E,#16A34A)",
                    border: "none",
                    borderRadius: 14,
                    padding: "16px",
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#fff",
                    cursor: "pointer",
                    opacity: withdrawing || !withdrawAmt ? 0.6 : 1,
                  }}
                >
                  {withdrawing
                    ? "⏳ Submitting..."
                    : `Request ${withdrawAmt ? formatMoney(parseFloat(withdrawAmt)) : ""} Withdrawal`}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
