import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, Navigation, Camera, Clock, DollarSign, Menu, Bell } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

export default function ContractorAppPage() {
  const [activeTab, setActiveTab] = useState("available");
  const [isOnline, setIsOnline] = useState(false);

  // Mock Mobile View Wrapper
  return (
    <div className="min-h-screen bg-black flex justify-center items-center p-4 md:p-8">
      {/* Phone Frame */}
      <div className="w-full max-w-[400px] h-[850px] bg-background border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl relative flex flex-col">
        {/* Dynamic Island / Notch Mockup */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-7 bg-black rounded-b-2xl z-50"></div>
        
        {/* Status Bar Mockup */}
        <div className="h-12 bg-background flex items-center justify-between px-6 pt-2 text-xs font-medium text-white z-40">
          <span>9:41</span>
          <div className="flex items-center gap-1">
            <div className="w-4 h-4 bg-white/20 rounded-sm"></div>
            <div className="w-4 h-4 bg-white/20 rounded-sm"></div>
            <div className="w-6 h-3 border border-white/30 rounded-sm relative">
              <div className="absolute inset-0.5 bg-white rounded-[1px]"></div>
            </div>
          </div>
        </div>

        {/* App Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-white/5 bg-card/50 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10 border border-primary/50">
              <AvatarImage src="https://github.com/shadcn.png" />
              <AvatarFallback>JD</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold leading-none text-white">John Doe</p>
              <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
                Level 3 Contractor
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="icon" variant="ghost" className="rounded-full w-10 h-10 hover:bg-white/10">
              <Bell className="w-5 h-5" />
            </Button>
            <Button size="icon" variant="ghost" className="rounded-full w-10 h-10 hover:bg-white/10">
              <Menu className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Earnings Card */}
        <div className="p-6 pb-2">
          <Card className="bg-gradient-to-br from-blue-900/40 to-background border-primary/20 shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <DollarSign className="w-24 h-24" />
            </div>
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs text-blue-200 font-medium uppercase tracking-wider">Current Balance</p>
                  <h2 className="text-3xl font-display font-bold text-white mt-1">$482.50</h2>
                </div>
                <Button 
                  size="sm" 
                  className={isOnline ? "bg-green-500 hover:bg-green-600 text-white border-none" : "bg-zinc-800 text-zinc-400"}
                  onClick={() => setIsOnline(!isOnline)}
                >
                  {isOnline ? "Online" : "Offline"}
                </Button>
              </div>
              <div className="flex gap-4 text-xs text-muted-foreground">
                <div>
                  <span className="block text-white font-bold">$120.00</span>
                  Pending
                </div>
                <div className="w-px h-8 bg-white/10"></div>
                <div>
                  <span className="block text-white font-bold">12</span>
                  Completed
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <Tabs defaultValue="available" className="flex-1 flex flex-col" onValueChange={setActiveTab}>
            <div className="px-6">
              <TabsList className="w-full bg-card/50 border border-white/5 p-1">
                <TabsTrigger value="available" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">Available</TabsTrigger>
                <TabsTrigger value="active" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">Active (1)</TabsTrigger>
                <TabsTrigger value="history" className="flex-1 data-[state=active]:bg-primary data-[state=active]:text-white">History</TabsTrigger>
              </TabsList>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <TabsContent value="available" className="space-y-4 mt-0">
                <p className="text-xs text-muted-foreground font-medium uppercase mb-2">Nearby Opportunities</p>
                {[1, 2, 3].map((job) => (
                  <Card key={job} className="bg-card border-white/5 hover:border-primary/50 transition-colors group">
                    <CardContent className="p-0">
                      <div className="h-24 bg-zinc-900 relative">
                        {/* Mock Map Image */}
                        <div className="absolute inset-0 bg-blue-500/5 flex items-center justify-center">
                          <MapPin className="text-blue-500/20 w-12 h-12" />
                        </div>
                        <Badge className="absolute top-2 right-2 bg-black/50 backdrop-blur border-white/10">
                          0.8 miles away
                        </Badge>
                      </div>
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-white">Sunset District - Zone {job}</h3>
                          <span className="text-green-400 font-bold">$45.00</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                          <span className="flex items-center gap-1"><Navigation className="w-3 h-3" /> 500 Flyers</span>
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> ~2.5 hrs</span>
                        </div>
                        <Button className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 group-hover:bg-primary group-hover:border-primary transition-all">
                          View Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              <TabsContent value="active" className="h-full mt-0">
                <div className="h-full flex flex-col">
                  <div className="flex-1 bg-zinc-900 rounded-xl border border-white/10 relative overflow-hidden mb-4">
                     {/* Active Map Mockup */}
                     <div className="absolute inset-0 opacity-30">
                        {/* Just a pattern to simulate map */}
                        <div className="grid grid-cols-6 grid-rows-6 h-full w-full">
                           {Array(36).fill(0).map((_, i) => (
                              <div key={i} className="border border-white/5"></div>
                           ))}
                        </div>
                     </div>
                     <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-4 h-4 bg-blue-500 rounded-full animate-ping absolute"></div>
                        <div className="w-4 h-4 bg-blue-500 rounded-full relative border-2 border-white shadow-lg"></div>
                     </div>
                     
                     {/* Route Line Mockup */}
                     <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <path d="M 100 300 Q 200 200 300 150 T 400 100" stroke="#06b6d4" strokeWidth="4" fill="none" strokeDasharray="5,5" />
                     </svg>
                  </div>

                  <Card className="bg-card border-white/10">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-center mb-4">
                         <div>
                            <p className="text-xs text-muted-foreground">Time Elapsed</p>
                            <p className="text-xl font-mono font-bold">00:42:15</p>
                         </div>
                         <div>
                            <p className="text-xs text-muted-foreground text-right">Distance</p>
                            <p className="text-xl font-mono font-bold">1.2 mi</p>
                         </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                         <Button variant="outline" className="border-red-500/50 text-red-500 hover:bg-red-500/10">Pause</Button>
                         <Button className="bg-green-500 hover:bg-green-600 text-white">
                            <Camera className="w-4 h-4 mr-2" />
                            Proof Photo
                         </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>

        {/* Bottom Nav Bar Mockup */}
        <div className="h-1 bg-white/20 w-1/3 mx-auto mb-2 rounded-full"></div>
      </div>
    </div>
  );
}
