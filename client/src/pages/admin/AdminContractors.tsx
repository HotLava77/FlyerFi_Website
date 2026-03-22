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
  DialogFooter 
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Contractor {
  id: string;
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  status: "pending_review" | "approved" | "rejected";
  reliabilityScore: number;
  totalJobsCompleted: number;
  email: string;
}

export default function AdminContractors() {
  const [filter, setFilter] = useState("all");
  const [selectedContractor, setSelectedContractor] = useState<Contractor | null>(null);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: contractors, isLoading } = useQuery<Contractor[]>({
    queryKey: ["admin-contractors", filter],
    queryFn: async () => {
      const res = await fetch(`/api/admin/contractors?status=${filter === "all" ? "" : filter}`);
      if (!res.ok) throw new Error("Failed to fetch contractors");
      return res.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/contractors/${id}/approve`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to approve contractor");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-contractors"] });
      toast({ title: "Approved", description: "Contractor has been approved" });
      setSelectedContractor(null);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/contractors/${id}/reject`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to reject contractor");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-contractors"] });
      toast({ title: "Rejected", description: "Contractor application has been rejected" });
      setSelectedContractor(null);
    },
  });

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      pending_review: "warning",
      approved: "success",
      rejected: "destructive",
    };
    return (
      <Badge variant={variants[status] as any} className="capitalize">
        {status.replace("_", " ")}
      </Badge>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Contractor Management</h1>
          <p className="text-muted-foreground">Review and manage field delivery contractors.</p>
        </div>

        <Tabs defaultValue="all" onValueChange={setFilter}>
          <TabsList className="bg-card/50 border-white/5">
            <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
            <TabsTrigger value="pending_review" data-testid="tab-pending">Pending Review</TabsTrigger>
            <TabsTrigger value="approved" data-testid="tab-approved">Approved</TabsTrigger>
            <TabsTrigger value="rejected" data-testid="tab-rejected">Rejected</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="rounded-lg border border-white/5 bg-card/30 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-white/5">
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Reliability</TableHead>
                <TableHead>Jobs</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : contractors?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    No contractors found.
                  </TableCell>
                </TableRow>
              ) : (
                contractors?.map((contractor) => (
                  <TableRow key={contractor.id} className="hover:bg-white/5 border-white/5">
                    <TableCell className="font-medium text-white" data-testid={`text-contractor-name-${contractor.id}`}>
                      {contractor.firstName} {contractor.lastName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{contractor.city}, {contractor.state}</TableCell>
                    <TableCell data-testid={`status-contractor-${contractor.id}`}>
                      {getStatusBadge(contractor.status)}
                    </TableCell>
                    <TableCell className="text-white">
                      {contractor.reliabilityScore}%
                    </TableCell>
                    <TableCell className="text-muted-foreground">{contractor.totalJobsCompleted}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedContractor(contractor)}
                        data-testid={`button-view-contractor-${contractor.id}`}
                      >
                        Review
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!selectedContractor} onOpenChange={(open) => !open && setSelectedContractor(null)}>
        <DialogContent className="bg-card border-white/5 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Contractor Application: {selectedContractor?.firstName} {selectedContractor?.lastName}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-muted-foreground">Email:</span>
              <span>{selectedContractor?.email}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-muted-foreground">Location:</span>
              <span>{selectedContractor?.city}, {selectedContractor?.state}</span>
            </div>
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-muted-foreground">Current Status:</span>
              {selectedContractor && getStatusBadge(selectedContractor.status)}
            </div>
            <div className="flex justify-between items-center border-b border-white/5 pb-2">
              <span className="text-muted-foreground">Reliability Score:</span>
              <span>{selectedContractor?.reliabilityScore}%</span>
            </div>
            <div className="flex justify-between items-center pb-2">
              <span className="text-muted-foreground">Jobs Completed:</span>
              <span>{selectedContractor?.totalJobsCompleted}</span>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            {selectedContractor?.status === "pending_review" && (
              <>
                <Button 
                  variant="destructive" 
                  onClick={() => rejectMutation.mutate(selectedContractor.id)}
                  disabled={rejectMutation.isPending || approveMutation.isPending}
                  data-testid="button-reject-contractor"
                >
                  Reject
                </Button>
                <HeroButton
                  onClick={() => approveMutation.mutate(selectedContractor.id)}
                  disabled={rejectMutation.isPending || approveMutation.isPending}
                  data-testid="button-approve-contractor"
                  padding="11px 24px"
                  fontSize="14px"
                >
                  Approve
                </HeroButton>
              </>
            )}
            {selectedContractor?.status !== "pending_review" && (
              <Button variant="outline" onClick={() => setSelectedContractor(null)} data-testid="button-close-modal">
                Close
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
