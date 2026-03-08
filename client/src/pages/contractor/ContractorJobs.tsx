import { useQuery } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, DollarSign, Home, Calendar } from "lucide-react";
import { Link } from "wouter";

export default function ContractorJobs() {
  const { data: jobs, isLoading } = useQuery({
    queryKey: ["/api/contractor/jobs"],
    queryFn: async () => {
      const res = await fetch("/api/contractor/jobs");
      if (!res.ok) throw new Error("Failed to fetch jobs");
      return res.json();
    }
  });

  const availableJobs = jobs?.filter((job: any) => job.status === "available") || [];
  const myJobs = jobs?.filter((job: any) => job.status === "accepted" || job.status === "in_progress") || [];
  const completedJobs = jobs?.filter((job: any) => job.status === "completed") || [];

  const formatCurrency = (cents: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(cents / 100);
  };

  const JobCard = ({ job }: { job: any }) => (
    <Link href={`/app/jobs/${job.id}`}>
      <Card className="glass-card border-none active:scale-[0.98] transition-transform cursor-pointer" data-testid={`card-job-${job.id}`}>
        <CardContent className="p-4 space-y-4">
          <div className="flex justify-between items-start">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-white truncate">{job.campaignName}</h3>
              <div className="flex items-center gap-1 text-muted-foreground">
                <MapPin className="w-3.5 h-3.5" />
                <span className="text-xs truncate">{job.deliveryArea}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-bold text-primary">{formatCurrency(job.earnings)}</div>
              <Badge variant="outline" className="text-[10px] uppercase px-1.5 py-0 h-4 border-primary/30 text-primary">
                {job.status}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-2 border-t border-white/5">
            <div className="flex items-center gap-1.5">
              <Home className="w-3.5 h-3.5" />
              <span>{job.homesCount} Homes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>{new Date(job.date).toLocaleDateString()}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );

  return (
    <ContractorLayout>
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-white px-2">Campaigns</h2>

        <Tabs defaultValue="available" className="w-full">
          <TabsList className="w-full bg-white/5 p-1 rounded-xl mb-6">
            <TabsTrigger value="available" className="flex-1 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">
              Available
            </TabsTrigger>
            <TabsTrigger value="my-jobs" className="flex-1 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">
              My Jobs
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex-1 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">
              Completed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-4">
            {availableJobs.length > 0 ? (
              availableJobs.map((job: any) => <JobCard key={job.id} job={job} />)
            ) : (
              <div className="text-center py-12 px-4 glass-card rounded-xl">
                <p className="text-muted-foreground">No available campaigns in your area.</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="my-jobs" className="space-y-4">
            {myJobs.length > 0 ? (
              myJobs.map((job: any) => <JobCard key={job.id} job={job} />)
            ) : (
              <div className="text-center py-12 px-4 glass-card rounded-xl">
                <p className="text-muted-foreground">You don't have any active campaigns.</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedJobs.length > 0 ? (
              completedJobs.map((job: any) => <JobCard key={job.id} job={job} />)
            ) : (
              <div className="text-center py-12 px-4 glass-card rounded-xl">
                <p className="text-muted-foreground">No completed campaigns yet.</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </ContractorLayout>
  );
}
