import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Wallet as WalletIcon, TrendingUp, DollarSign, CreditCard, ArrowUpRight, CheckCircle2, AlertCircle } from "lucide-react";

interface WalletData {
  id: string;
  balanceCents: number;
  totalEarnedCents: number;
}

interface Transaction {
  id: string;
  type: string;
  amountCents: number;
  description: string;
  createdAt: string;
}

interface Withdrawal {
  id: string;
  amountCents: number;
  status: string;
  requestedAt: string;
  processedAt: string | null;
  adminNotes: string | null;
}

export default function ContractorWallet() {
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const { data: wallet, refetch: refetchWallet } = useQuery<WalletData>({
    queryKey: ["contractor-wallet"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch wallet");
      return res.json();
    },
  });

  const { data: transactions } = useQuery<Transaction[]>({
    queryKey: ["contractor-transactions"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet/transactions", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    },
  });

  const { data: withdrawals, refetch: refetchWithdrawals } = useQuery<Withdrawal[]>({
    queryKey: ["contractor-withdrawals"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet/withdrawals", { credentials: "include" });
      if (!res.ok) return [];
      return res.json();
    },
  });

  const stripeConnectMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/contractor/stripe-connect/start", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to start Stripe Connect");
      return res.json();
    },
    onSuccess: (data) => {
      if (data.onboardingUrl) {
        window.location.href = data.onboardingUrl;
      }
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: async (amountCents: number) => {
      const res = await fetch("/api/contractor/wallet/withdraw", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountCents }),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message);
      }
      return res.json();
    },
    onSuccess: () => {
      setWithdrawAmount("");
      refetchWallet();
      refetchWithdrawals();
    },
  });

  const handleWithdraw = () => {
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid amount");
      return;
    }
    const amountCents = Math.round(amount * 100);
    if (wallet && amountCents > wallet.balanceCents) {
      alert("Insufficient balance");
      return;
    }
    withdrawMutation.mutate(amountCents);
  };

  const withdrawAmountNum = parseFloat(withdrawAmount);

  return (
    <ContractorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold" style={{ color: "#fefefd" }}>Wallet</h1>
          <p className="text-lg mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
            Manage your earnings and withdrawals
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: "#fefefd" }}>
                <WalletIcon className="h-5 w-5" style={{ color: "#01b0f8" }} />
                Available Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold" style={{ color: "#eeabf9" }} data-testid="text-balance">
                ${wallet ? (wallet.balanceCents / 100).toFixed(2) : "0.00"}
              </div>
              <p className="text-sm mt-2" style={{ color: "rgba(254, 254, 253, 0.5)" }}>Ready to withdraw</p>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: "#fefefd" }}>
                <TrendingUp className="h-5 w-5" style={{ color: "#4972e6" }} />
                Total Earned
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-extrabold" style={{ color: "#708bfc" }} data-testid="text-total-earned">
                ${wallet ? (wallet.totalEarnedCents / 100).toFixed(2) : "0.00"}
              </div>
              <p className="text-sm mt-2" style={{ color: "rgba(254, 254, 253, 0.5)" }}>All-time earnings</p>
            </CardContent>
          </Card>
        </div>

        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Connect Bank Account</CardTitle>
            <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              Connect via Stripe to receive ACH payouts. Setup takes ~5 minutes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="button-container">
              <div className="corner corner-tl"></div>
              <div className="corner corner-tr"></div>
              <div className="corner corner-bl"></div>
              <div className="corner corner-br"></div>
              <div className="button-inner-border">
                <button
                  data-testid="button-connect-stripe"
                  onClick={() => stripeConnectMutation.mutate()}
                  disabled={stripeConnectMutation.isPending}
                  className="advertise-button flex items-center gap-2"
                  style={{ padding: "12px 32px" }}
                >
                  <CreditCard className="h-5 w-5" />
                  {stripeConnectMutation.isPending ? "Connecting..." : "Connect Stripe"}
                </button>
              </div>
            </div>
            {stripeConnectMutation.isError && (
              <p className="text-sm mt-3" style={{ color: "#EF4444" }}>
                {(stripeConnectMutation.error as Error).message}
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Request Withdrawal</CardTitle>
            <CardDescription style={{ color: "rgba(254, 254, 253, 0.5)" }}>
              Withdraw funds via ACH (0.8% fee, max $5). Funds arrive in 2-5 business days.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="amount" style={{ color: "#fefefd" }}>Amount to Withdraw</Label>
              <div className="relative mt-2">
                <DollarSign className="absolute left-3 top-3 h-5 w-5" style={{ color: "rgba(254, 254, 253, 0.5)" }} />
                <Input
                  id="amount"
                  data-testid="input-withdraw-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  max={wallet ? wallet.balanceCents / 100 : 0}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="pl-10 bg-white/5 border-white/10 text-white"
                  placeholder="0.00"
                />
              </div>
              {withdrawAmountNum > 0 && (
                <p className="text-sm mt-2" style={{ color: "rgba(254, 254, 253, 0.6)" }}>
                  Fee: ${Math.min(withdrawAmountNum * 0.008, 5).toFixed(2)} •{" "}
                  You receive: ${(withdrawAmountNum - Math.min(withdrawAmountNum * 0.008, 5)).toFixed(2)}
                </p>
              )}
            </div>

            <div className="button-container">
              <div className="corner corner-tl"></div>
              <div className="corner corner-tr"></div>
              <div className="corner corner-bl"></div>
              <div className="corner corner-br"></div>
              <div className="button-inner-border">
                <button
                  data-testid="button-request-withdrawal"
                  onClick={handleWithdraw}
                  disabled={withdrawMutation.isPending || !wallet || withdrawAmountNum <= 0}
                  className="advertise-button flex items-center gap-2"
                  style={{ padding: "12px 32px" }}
                >
                  {withdrawMutation.isPending ? (
                    <>Processing...</>
                  ) : (
                    <>
                      <ArrowUpRight className="h-5 w-5" />
                      Request Withdrawal
                    </>
                  )}
                </button>
              </div>
            </div>

            {withdrawMutation.isError && (
              <p className="text-sm" style={{ color: "#EF4444" }}>
                {(withdrawMutation.error as Error).message}
              </p>
            )}
          </CardContent>
        </Card>

        {withdrawals && withdrawals.length > 0 && (
          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle style={{ color: "#fefefd" }}>Pending Withdrawals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {withdrawals.map((w) => (
                  <div
                    key={w.id}
                    data-testid={`row-withdrawal-${w.id}`}
                    className="flex items-center justify-between p-4 rounded-lg"
                    style={{ background: "rgba(255, 255, 255, 0.05)" }}
                  >
                    <div className="flex items-center gap-3">
                      {w.status === "approved" ? (
                        <CheckCircle2 className="h-5 w-5" style={{ color: "#10B981" }} />
                      ) : w.status === "rejected" ? (
                        <AlertCircle className="h-5 w-5" style={{ color: "#EF4444" }} />
                      ) : (
                        <CreditCard className="h-5 w-5" style={{ color: "#F59E0B" }} />
                      )}
                      <div>
                        <p className="font-medium" style={{ color: "#fefefd" }}>
                          ${(w.amountCents / 100).toFixed(2)}
                        </p>
                        <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                          {new Date(w.requestedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <span
                      className="px-3 py-1 rounded-full text-xs font-medium"
                      style={{
                        color: w.status === "approved" ? "#10B981" : w.status === "rejected" ? "#EF4444" : "#F59E0B",
                        background: w.status === "approved" ? "rgba(16, 185, 129, 0.1)" : w.status === "rejected" ? "rgba(239, 68, 68, 0.1)" : "rgba(245, 158, 11, 0.1)",
                      }}
                    >
                      {w.status}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle style={{ color: "#fefefd" }}>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            {!transactions || transactions.length === 0 ? (
              <p className="text-center py-8" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                No transactions yet
              </p>
            ) : (
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    data-testid={`row-transaction-${tx.id}`}
                    className="flex items-center justify-between py-3 border-b"
                    style={{ borderColor: "rgba(255, 255, 255, 0.05)" }}
                  >
                    <div>
                      <p className="font-medium" style={{ color: "#fefefd" }}>{tx.description}</p>
                      <p className="text-sm" style={{ color: "rgba(254, 254, 253, 0.5)" }}>
                        {new Date(tx.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div
                      className="text-lg font-bold"
                      style={{ color: tx.amountCents > 0 ? "#10B981" : "#EF4444" }}
                    >
                      {tx.amountCents > 0 ? "+" : ""}${Math.abs(tx.amountCents / 100).toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ContractorLayout>
  );
}
