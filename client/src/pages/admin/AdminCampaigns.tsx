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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

interface Campaign {
  id: string;
  name: string;
  status: string;
  estimatedHomes: number;
  price: number;
  createdAt: string;
}

interface Contractor {
  id: string;
  firstName: string;
  lastName: string;
}

export default function AdminCampaigns() {
  const [filter, setFilter] = useState("all");
  const [assigningCampaign, setAssigningCampaign] = useState<Campaign | null>(null);
  const [selectedContractorId, setSelectedContractorId] = useState("");
  const [earnings, setEarnings] = useState("");
  const [timeline, setTimeline] = useState("");
  const [pickup, setPickup] = useState("");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<Campaign[]>({
    queryKey: ["admin-campaigns", filter],
    queryFn: async () => {
      const res = await fetch(`/api/admin/campaigns?filter=${filter}`);
      if (!res.ok) throw new Error("Failed to fetch campaigns");
      return res.json();
    },
  });

  const { data: contractors } = useQuery<Contractor[]>({
    queryKey: ["admin-approved-contractors"],
    queryFn: async () => {
      const res = await fetch("/api/admin/contractors?status=approved");
      if (!res.ok) throw new Error("Failed to fetch contractors");
      return res.json();
    },
  });

  const assignMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch(`/api/admin/campaigns/${assigningCampaign?.id}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to assign campaign");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-campaigns"] });
      toast({ title: "Success", description: "Campaign assigned successfully" });
      setAssigningCampaign(null);
      resetAssignForm();
    },
    onError: (err: any) => {
      toast({ variant: "destructive", title: "Error", description: err.message });
    },
  });

  const resetAssignForm = () => {
    setSelectedContractorId("");
    setEarnings("");
    setTimeline("");
    setPickup("");
  };

  const handleAssign = () => {
    if (!selectedContractorId || !earnings || !timeline || !pickup) {
      toast({ variant: "destructive", title: "Error", description: "Please fill all fields" });
      return;
    }
    assignMutation.mutate({
      contractorId: selectedContractorId,
      earnings: parseInt(earnings) * 100, // to cents
      timeline,
      pickupLocation: pickup,
    });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, string> = {
      draft: "outline",
      pending_assignment: "warning",
      assigned: "info",
      in_progress: "primary",
      proof_submitted: "secondary",
      completed: "success",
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
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Campaign Management</h1>
            <p className="text-muted-foreground">Monitor and assign delivery campaigns.</p>
          </div>
        </div>

        <Tabs defaultValue="all" onValueChange={setFilter}>
          <TabsList className="bg-card/50 border-white/5">
            <TabsTrigger value="all" data-testid="tab-all">All</TabsTrigger>
            <TabsTrigger value="draft" data-testid="tab-draft">Draft</TabsTrigger>
            <TabsTrigger value="pending_assignment" data-testid="tab-pending">Pending Assignment</TabsTrigger>
            <TabsTrigger value="assigned" data-testid="tab-assigned">Assigned</TabsTrigger>
            <TabsTrigger value="in_progress" data-testid="tab-inprogress">In Progress</TabsTrigger>
            <TabsTrigger value="proof_submitted" data-testid="tab-proof">Proof Submitted</TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">Completed</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="rounded-lg border border-white/5 bg-card/30 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-white/5">
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Est. Homes</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaignsLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : campaigns?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                    No campaigns found.
                  </TableCell>
                </TableRow>
              ) : (
                campaigns?.map((campaign) => (
                  <TableRow key={campaign.id} className="hover:bg-white/5 border-white/5">
                    <TableCell className="font-medium text-white" data-testid={`text-campaign-name-${campaign.id}`}>
                      {campaign.name}
                    </TableCell>
                    <TableCell data-testid={`status-campaign-${campaign.id}`}>
                      {getStatusBadge(campaign.status)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{campaign.estimatedHomes}</TableCell>
                    <TableCell className="text-white">${(campaign.price / 100).toLocaleString()}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {new Date(campaign.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {campaign.status === "pending_assignment" && (
                        <HeroButton
                          onClick={() => setAssigningCampaign(campaign)}
                          data-testid={`button-assign-${campaign.id}`}
                          padding="7px 18px"
                          fontSize="13px"
                        >
                          Assign
                        </HeroButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={!!assigningCampaign} onOpenChange={(open) => !open && setAssigningCampaign(null)}>
        <DialogContent className="bg-card border-white/5 text-white">
          <DialogHeader>
            <DialogTitle>Assign Campaign: {assigningCampaign?.name}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="contractor">Select Contractor</Label>
              <Select onValueChange={setSelectedContractorId} value={selectedContractorId}>
                <SelectTrigger id="contractor" data-testid="select-contractor">
                  <SelectValue placeholder="Pick a contractor" />
                </SelectTrigger>
                <SelectContent>
                  {contractors?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.firstName} {c.lastName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="earnings">Contractor Earnings ($)</Label>
              <Input
                id="earnings"
                type="number"
                placeholder="0.00"
                value={earnings}
                onChange={(e) => setEarnings(e.target.value)}
                data-testid="input-earnings"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="timeline">Timeline/Deadline</Label>
              <Input
                id="timeline"
                placeholder="e.g. Complete by next Friday"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                data-testid="input-timeline"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="pickup">Pickup Location</Label>
              <Input
                id="pickup"
                placeholder="Address for flyer pickup"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                data-testid="input-pickup"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssigningCampaign(null)} data-testid="button-cancel-assign">
              Cancel
            </Button>
            <HeroButton onClick={handleAssign} disabled={assignMutation.isPending} data-testid="button-confirm-assign" padding="11px 24px" fontSize="14px">
              {assignMutation.isPending ? "Assigning..." : "Assign Campaign"}
            </HeroButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
