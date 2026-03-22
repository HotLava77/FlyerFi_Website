import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HeroButton } from "@/components/hero-button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Upload, ChevronRight, CheckCircle2, ShieldCheck, FileText, Briefcase } from "lucide-react";

export default function ContractorOnboarding() {
  const [step, setStep] = useState(1);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const totalSteps = 5;

  const nextStep = () => setStep(prev => Math.min(prev + 1, totalSteps));
  const prevStep = () => setStep(prev => Math.max(prev - 1, 1));

  const steps = [
    { 
      title: "Welcome to FlyerFi", 
      description: "Let's get your contractor profile set up to start earning.",
      icon: <Briefcase className="w-12 h-12 text-primary" />
    },
    { 
      title: "Identity Verification", 
      description: "Upload a clear photo of your government issued ID.",
      icon: <Upload className="w-12 h-12 text-primary" />
    },
    { 
      title: "Tax Information", 
      description: "Provide your W-9 or tax identification details.",
      icon: <FileText className="w-12 h-12 text-primary" />
    },
    { 
      title: "Insurance & Docs", 
      description: "Upload proof of business insurance and any permits.",
      icon: <ShieldCheck className="w-12 h-12 text-primary" />
    },
    { 
      title: "Ready for Review", 
      description: "Our team will review your application within 24-48 hours.",
      icon: <CheckCircle2 className="w-12 h-12 text-emerald-500" />
    }
  ];

  const submitOnboarding = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/contractor/submit-onboarding", { method: "POST" });
      if (!res.ok) throw new Error("Failed to submit onboarding");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth-user"] });
      setLocation("/app");
    }
  });

  return (
    <div className="min-h-screen bg-[#0a0e1a] flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[430px] space-y-8">
        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground uppercase tracking-widest font-bold">
            <span>Step {step} of {totalSteps}</span>
            <span>{Math.round((step / totalSteps) * 100)}% Complete</span>
          </div>
          <Progress value={(step / totalSteps) * 100} className="h-2 bg-white/5" />
        </div>

        <Card className="glass-card border-none shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-20">
            {steps[step - 1].icon}
          </div>
          <CardHeader className="pt-10">
            <CardTitle className="text-2xl font-bold text-white">{steps[step - 1].title}</CardTitle>
            <CardDescription className="text-muted-foreground text-sm leading-relaxed">
              {steps[step - 1].description}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 pb-10">
            {step > 1 && step < 5 && (
              <div className="space-y-6">
                <div className="w-full aspect-video bg-white/5 rounded-2xl border-2 border-dashed border-white/10 flex flex-col items-center justify-center gap-4 cursor-pointer hover:bg-white/10 transition-colors group">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="text-sm font-bold text-white">Tap to upload</p>
                    <p className="text-xs text-muted-foreground">PDF, JPG or PNG (max 10MB)</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Document Name</label>
                  <Input 
                    placeholder="Enter document title"
                    className="bg-white/5 border-white/10 h-12 rounded-xl text-white"
                  />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="flex flex-col items-center text-center space-y-6 py-8">
                <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-white">Application Received</h3>
                  <p className="text-sm text-muted-foreground px-4">
                    Thank you for applying. We'll notify you via email as soon as your account is approved.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-3 pt-4">
              {step < 5 ? (
                <HeroButton
                  fullWidth
                  onClick={nextStep}
                  data-testid={`button-next-step-${step}`}
                  padding="16px 32px"
                  fontSize="16px"
                >
                  Continue
                  <ChevronRight className="w-5 h-5 ml-1" />
                </HeroButton>
              ) : (
                <HeroButton
                  fullWidth
                  onClick={() => submitOnboarding.mutate()}
                  disabled={submitOnboarding.isPending}
                  data-testid="button-complete-onboarding"
                  padding="16px 32px"
                  fontSize="16px"
                >
                  Finish & Submit
                </HeroButton>
              )}
              
              {step > 1 && step < 5 && (
                <Button 
                  variant="ghost" 
                  className="w-full h-12 text-muted-foreground font-medium"
                  onClick={prevStep}
                  data-testid="button-back-step"
                >
                  Go Back
                </Button>
              ) }
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
