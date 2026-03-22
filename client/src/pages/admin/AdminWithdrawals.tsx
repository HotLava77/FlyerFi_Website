import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "./AdminLayout";
import { HeroButton } from "@/components/hero-button";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Withdrawal {
  id: string;
  contractorId: string;
  contractorName: string;
  amount: number;
  status: "pending" | "approved" | "rejected";
  requestedAt: string;
}

export default function AdminWithdrawals() {
  const [filter, setFilter] = useState("pending");
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: withdrawals, isLoading } = useQuery<Withdrawal[]>({
    queryKey: ["admin-withdrawals", filter],
    queryFn: async () => {
      const res = await fetch(`/api/admin/withdrawals?status=${filter}`);
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    },
  });

  const processMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "approve" | "reject" }) => {
      const res = await fetch(`/api/admin/withdrawals/${id}/${status}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error(`Failed to ${status} withdrawal`);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-withdrawals"] });
      toast({ 
        title: variables.status === "approve" ? "Approved" : "Rejected", 
        description: `Withdrawal has been ${variables.status}d` 
      });
      setSelectedWithdrawal(null);
      setAction(null);
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending: "warning",
      approved: "success",
      rejected: "destructive",
    };
    return (
      <Badge variant={variants[status] as any} className="capitalize">
        {status}
      </Badge>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Withdrawal Management</h1>
          <p className="text-muted-foreground">Review and process contractor payment withdrawals.</p>
        </div>

        <Tabs defaultValue="pending" onValueChange={setFilter}>
          <TabsList className="bg-card/50 border-white/5">
            <TabsTrigger value="pending" data-testid="tab-pending">Pending</TabsTrigger>
            <TabsTrigger value="approved" data-testid="tab-approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">Rejected</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="rounded-lg border border-white/5 bg-card/30 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-white/5">
                <TableHead>Contractor Name</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Requested Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : withdrawals?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No withdrawals found.
                  </TableCell>
                </TableRow>
              ) : (
                withdrawals?.map((withdrawal) => (
                  <TableRow key={withdrawal.id} className="hover:bg-white/5 border-white/5">
                    <TableCell className="font-medium text-white" data-testid={`text-contractor-name-${withdrawal.id}`}>
                      {withdrawal.contractorName}
                    </TableCell>
                    <TableCell className="text-white font-mono">
                      ${(withdrawal.amount / 100).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(withdrawal.requestedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell data-testid={`status-withdrawal-${withdrawal.id}`}>
                      {getStatusBadge(withdrawal.status)}
                    </TableCell>
                    <TableCell className="text-right">
                      {withdrawal.status === "pending" && (
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => { setSelectedWithdrawal(withdrawal); setAction("reject"); }}
                            data-testid={`button-reject-${withdrawal.id}`}
                          >
                            Reject
                          </Button>
                          <HeroButton
                            onClick={() => { setSelectedWithdrawal(withdrawal); setAction("approve"); }}
                            data-testid={`button-approve-${withdrawal.id}`}
                            padding="7px 18px"
                            fontSize="13px"
                          >
                            Approve
                          </HeroButton>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!selectedWithdrawal} onOpenChange={(open) => !open && setSelectedWithdrawal(null)}>
        <DialogContent className="bg-card border-white/5 text-white">
          <DialogHeader>
            <DialogTitle>{action === "approve" ? "Approve" : "Reject"} Withdrawal</DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Are you sure you want to {action} the withdrawal request for{" "}
              <span className="text-white font-semibold">${selectedWithdrawal ? (selectedWithdrawal.amount / 100).toLocaleString() : ""}</span> by{" "}
              <span className="text-white font-semibold">{selectedWithdrawal?.contractorName}</span>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedWithdrawal(null)} data-testid="button-cancel">
              Cancel
            </Button>
            <HeroButton
              onClick={() => selectedWithdrawal && action && processMutation.mutate({ id: selectedWithdrawal.id, status: action })}
              disabled={processMutation.isPending}
              data-testid="button-confirm-action"
              padding="11px 24px"
              fontSize="14px"
            >
              {processMutation.isPending ? "Processing..." : `Confirm ${action === "approve" ? "Approval" : "Rejection"}`}
            </HeroButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
