import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Wallet, TrendingUp, History, ArrowUpRight } from "lucide-react";

export default function ContractorWallet() {
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const queryClient = useQueryClient();

  const { data: wallet } = useQuery({
    queryKey: ["/api/contractor/wallet"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet");
      if (!res.ok) throw new Error("Failed to fetch wallet");
      return res.json();
    }
  });

  const { data: transactions } = useQuery({
    queryKey: ["/api/contractor/wallet/transactions"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/wallet/transactions");
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    }
  });

  const withdrawalMutation = useMutation({
    mutationFn: async (amount: number) => {
      const res = await fetch("/api/contractor/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount })
      });
      if (!res.ok) throw new Error("Withdrawal failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/contractor/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/contractor/wallet/transactions"] });
      setWithdrawalAmount("");
    }
  });

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(cents / 100);
  };

  return (
    <ContractorLayout>
      <div className="space-y-6 pb-6">
        <h2 className="text-2xl font-bold text-white px-2">Wallet</h2>

        {/* Balance Card */}
        <Card className="glass-card border-none overflow-hidden relative">
          <div className="absolute top-0 right-0 p-6">
            <Wallet className="w-12 h-12 text-primary/20" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Available Balance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-4xl font-bold text-white" data-testid="text-balance">
              {formatCurrency(wallet?.balance || 0)}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">This Month</p>
                <p className="text-lg font-bold text-white">{formatCurrency(wallet?.monthEarnings || 0)}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total Earned</p>
                <p className="text-lg font-bold text-white">{formatCurrency(wallet?.totalEarned || 0)}</p>
              </div>
            </div>

            <Dialog>
              <DialogTrigger asChild>
                <Button className="w-full btn-primary-glow h-12 font-bold" data-testid="button-withdraw-request">
                  Request Withdrawal
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-card border-white/10 text-white max-w-[90vw] rounded-3xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-bold">Request Withdrawal</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-muted-foreground">Amount (USD)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                      <Input 
                        type="number"
                        placeholder="0.00"
                        className="bg-white/5 border-white/10 pl-8 h-12 rounded-xl"
                        value={withdrawalAmount}
                        onChange={(e) => setWithdrawalAmount(e.target.value)}
                        data-testid="input-withdraw-amount"
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">Maximum available: {formatCurrency(wallet?.balance || 0)}</p>
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    className="w-full btn-primary-glow font-bold h-12"
                    onClick={() => withdrawalMutation.mutate(parseFloat(withdrawalAmount) * 100)}
                    disabled={withdrawalMutation.isPending || !withdrawalAmount}
                    data-testid="button-submit-withdrawal"
                  >
                    Confirm Withdrawal
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>

        {/* Transaction History */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 px-2">
            <History className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-bold text-white">Recent Transactions</h3>
          </div>

          <div className="space-y-3">
            {transactions?.length > 0 ? (
              transactions.map((tx: any) => (
                <Card key={tx.id} className="glass-card border-none" data-testid={`card-transaction-${tx.id}`}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                        tx.type === 'earning' 
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                        : 'bg-primary/10 border-primary/20 text-primary'
                      }`}>
                        {tx.type === 'earning' ? <TrendingUp className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-white">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{new Date(tx.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className={`text-right font-bold ${tx.type === 'earning' ? 'text-emerald-500' : 'text-white'}`}>
                      {tx.type === 'earning' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-12 px-4 glass-card rounded-xl">
                <p className="text-muted-foreground">No transactions found.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ContractorLayout>
  );
}
