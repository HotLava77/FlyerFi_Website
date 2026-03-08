import { useQuery } from "@tanstack/react-query";
import AdminLayout from "./AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart3, 
  Map, 
  Users, 
  CheckSquare, 
  Clock, 
  DollarSign 
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardStats {
  totalCampaigns: number;
  pendingAssignment: number;
  inProgress: number;
  proofAwaitingReview: number;
  pendingContractors: number;
  totalRevenue: number;
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/dashboard-stats");
      if (!res.ok) throw new Error("Failed to fetch dashboard stats");
      return res.json();
    },
  });

  const statCards = [
    {
      title: "Total Campaigns",
      value: stats?.totalCampaigns,
      icon: Map,
      color: "text-blue-500",
      testid: "stat-total-campaigns",
    },
    {
      title: "Pending Assignment",
      value: stats?.pendingAssignment,
      icon: Clock,
      color: "text-orange-500",
      testid: "stat-pending-assignment",
    },
    {
      title: "In Progress",
      value: stats?.inProgress,
      icon: BarChart3,
      color: "text-blue-400",
      testid: "stat-in-progress",
    },
    {
      title: "Proof Awaiting Review",
      value: stats?.proofAwaitingReview,
      icon: CheckSquare,
      color: "text-orange-500",
      testid: "stat-proof-review",
    },
    {
      title: "Pending Contractors",
      value: stats?.pendingContractors,
      icon: Users,
      color: "text-orange-500",
      testid: "stat-pending-contractors",
    },
    {
      title: "Total Revenue",
      value: stats ? `$${(stats.totalRevenue / 100).toLocaleString()}` : undefined,
      icon: DollarSign,
      color: "text-green-500",
      testid: "stat-total-revenue",
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Overview of system-wide performance and pending tasks.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card, idx) => (
            <Card key={idx} className="bg-card/50 border-white/5 backdrop-blur-sm" data-testid={card.testid}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  {card.title}
                </CardTitle>
                <card.icon className={`h-5 w-5 ${card.color}`} />
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <Skeleton className="h-9 w-24" />
                ) : (
                  <div className="text-3xl font-bold text-white tracking-tight">
                    {card.value}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
