import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, TrendingUp, Users, MapPin, MousePointerClick } from "lucide-react";
import { Link } from "wouter";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

const data = [
  { name: 'Mon', active: 400, completed: 240 },
  { name: 'Tue', active: 300, completed: 139 },
  { name: 'Wed', active: 200, completed: 980 },
  { name: 'Thu', active: 278, completed: 390 },
  { name: 'Fri', active: 189, completed: 480 },
  { name: 'Sat', active: 239, completed: 380 },
  { name: 'Sun', active: 349, completed: 430 },
];

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <DashboardSidebar />
      
      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-white">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, Alex. Here's what's happening today.</p>
          </div>
          <Link href="/dashboard/create">
            <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          </Link>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { title: "Active Campaigns", value: "3", icon: MapPin, color: "text-blue-500", trend: "+12%" },
            { title: "Total Homes Reached", value: "12,450", icon: Users, color: "text-cyan-500", trend: "+8%" },
            { title: "QR Scans", value: "843", icon: MousePointerClick, color: "text-purple-500", trend: "+24%" },
            { title: "Avg. Scan Rate", value: "6.8%", icon: TrendingUp, color: "text-green-500", trend: "+1.2%" },
          ].map((stat, i) => (
            <Card key={i} className="bg-card/50 backdrop-blur-sm border-white/5 hover:border-white/10 transition-colors">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-muted-foreground">{stat.title}</span>
                  <div className={`p-2 rounded-lg bg-white/5 ${stat.color}`}>
                    <stat.icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="flex items-end justify-between">
                  <div className="text-2xl font-bold font-display">{stat.value}</div>
                  <span className="text-xs text-green-500 font-mono bg-green-500/10 px-2 py-1 rounded">{stat.trend}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Chart Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-white/5">
            <CardHeader>
              <CardTitle className="font-display">Engagement Overview</CardTitle>
            </CardHeader>
            <CardContent className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis dataKey="name" stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#ffffff50" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #ffffff20', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="active" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorActive)" />
                  <Area type="monotone" dataKey="completed" stroke="#06b6d4" strokeWidth={2} fillOpacity={1} fill="url(#colorCompleted)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="bg-card/50 backdrop-blur-sm border-white/5">
            <CardHeader>
              <CardTitle className="font-display">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {[
                  { title: "Campaign Started", time: "2 hours ago", desc: "Downtown Zone A is now active", color: "bg-blue-500" },
                  { title: "New Milestone", time: "5 hours ago", desc: "Hit 1000 homes reached", color: "bg-purple-500" },
                  { title: "Payment Successful", time: "1 day ago", desc: "Invoice #4920 paid", color: "bg-green-500" },
                  { title: "Contractor Assigned", time: "1 day ago", desc: "Michael S. assigned to Zone B", color: "bg-cyan-500" },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="relative">
                      <div className={`w-2 h-2 rounded-full ${item.color} mt-2 ring-4 ring-white/5`} />
                      {i !== 3 && <div className="absolute top-4 left-1 w-px h-12 bg-white/10" />}
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">{item.title}</h4>
                      <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                      <span className="text-[10px] text-white/40 mt-1 block">{item.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Campaigns Table Mockup */}
        <Card className="bg-card/50 backdrop-blur-sm border-white/5">
          <CardHeader>
            <CardTitle className="font-display">Active Campaigns</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border border-white/10 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-muted-foreground">
                  <tr className="border-b border-white/10">
                    <th className="h-12 px-4 text-left font-medium">Campaign Name</th>
                    <th className="h-12 px-4 text-left font-medium">Status</th>
                    <th className="h-12 px-4 text-left font-medium">Progress</th>
                    <th className="h-12 px-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { name: "Summer Sale - North End", status: "Active", progress: 65 },
                    { name: "Grand Opening Flyer", status: "Pending", progress: 0 },
                    { name: "Q3 Promotion", status: "Completed", progress: 100 },
                  ].map((row, i) => (
                    <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-4 font-medium">{row.name}</td>
                      <td className="p-4">
                        <span className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium border",
                          row.status === "Active" ? "bg-blue-500/10 text-blue-500 border-blue-500/20" :
                          row.status === "Completed" ? "bg-green-500/10 text-green-500 border-green-500/20" :
                          "bg-yellow-500/10 text-yellow-500 border-yellow-500/20"
                        )}>
                          {row.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="w-full max-w-[100px] h-2 bg-secondary/10 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-secondary transition-all" 
                            style={{ width: `${row.progress}%` }} 
                          />
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <div className="w-4 h-4 rounded-full bg-white/20" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
