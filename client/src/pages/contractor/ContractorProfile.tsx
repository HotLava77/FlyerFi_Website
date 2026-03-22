import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ContractorLayout from "./ContractorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HeroButton } from "@/components/hero-button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/lib/auth";
import { User, MapPin, Truck, Settings, LogOut, Star } from "lucide-react";

export default function ContractorProfile() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [profileData, setProfileData] = useState({
    city: user?.contractor?.city || "",
    state: user?.contractor?.state || "",
    zipCode: user?.contractor?.zipCode || "",
    transportTypes: user?.contractor?.transportTypes || [],
    isAvailable: user?.contractor?.isAvailable || false,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch("/api/contractor/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Failed to update profile");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth-user"] });
    }
  });

  const handleToggleTransport = (type: string) => {
    setProfileData(prev => ({
      ...prev,
      transportTypes: prev.transportTypes.includes(type)
        ? prev.transportTypes.filter((t: string) => t !== type)
        : [...prev.transportTypes, type]
    }));
  };

  const transportOptions = ["Walking", "Bicycle", "E-Bike", "Scooter", "Car"];

  return (
    <ContractorLayout>
      <div className="space-y-6 pb-6">
        <h2 className="text-2xl font-bold text-white px-2">Profile</h2>

        {/* Reliability Score */}
        <Card className="glass-card border-none overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent pointer-events-none" />
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                <span className="text-sm font-bold text-white uppercase tracking-wider">Reliability Score</span>
              </div>
              <span className="text-2xl font-bold text-primary">{user?.contractor?.reliabilityScore || 0}%</span>
            </div>
            <Progress value={user?.contractor?.reliabilityScore || 0} className="h-2 bg-white/10" />
            <p className="text-xs text-muted-foreground">Keep your reliability score high by completing accepted campaigns on time.</p>
          </CardContent>
        </Card>

        {/* Personal Info */}
        <Card className="glass-card border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Personal Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Full Name</label>
              <Input 
                value={`${user?.firstName} ${user?.lastName}`}
                readOnly
                className="bg-white/5 border-white/10 h-12 rounded-xl text-white cursor-not-allowed opacity-70"
                data-testid="input-name-readonly"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">City</label>
                <Input 
                  value={profileData.city}
                  onChange={(e) => setProfileData(prev => ({ ...prev, city: e.target.value }))}
                  className="bg-white/5 border-white/10 h-12 rounded-xl text-white"
                  data-testid="input-city"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">State</label>
                <Input 
                  value={profileData.state}
                  onChange={(e) => setProfileData(prev => ({ ...prev, state: e.target.value }))}
                  className="bg-white/5 border-white/10 h-12 rounded-xl text-white"
                  data-testid="input-state"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transport Type */}
        <Card className="glass-card border-none">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Transport Method</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            {transportOptions.map((type) => (
              <div key={type} className="flex items-center space-x-3 p-3 bg-white/5 rounded-xl border border-white/5">
                <Checkbox 
                  id={type} 
                  checked={profileData.transportTypes.includes(type)}
                  onCheckedChange={() => handleToggleTransport(type)}
                  data-testid={`checkbox-transport-${type.toLowerCase()}`}
                />
                <label htmlFor={type} className="text-sm font-medium text-white cursor-pointer">{type}</label>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Availability */}
        <Card className="glass-card border-none">
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-primary" />
              <div className="space-y-0.5">
                <h3 className="font-bold text-white">Active Status</h3>
                <p className="text-xs text-muted-foreground">Appear on map for job offers</p>
              </div>
            </div>
            <Switch 
              checked={profileData.isAvailable}
              onCheckedChange={(checked) => setProfileData(prev => ({ ...prev, isAvailable: checked }))}
              data-testid="toggle-availability-profile"
            />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <HeroButton
            fullWidth
            onClick={() => updateProfileMutation.mutate(profileData)}
            disabled={updateProfileMutation.isPending}
            data-testid="button-save-profile"
            padding="16px 32px"
            fontSize="16px"
          >
            Save Changes
          </HeroButton>

          <Button 
            variant="ghost" 
            className="w-full h-12 text-red-500 hover:bg-red-500/10 font-bold"
            onClick={() => logout.mutate()}
            data-testid="button-logout"
          >
            <LogOut className="w-5 h-5 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>
    </ContractorLayout>
  );
}
