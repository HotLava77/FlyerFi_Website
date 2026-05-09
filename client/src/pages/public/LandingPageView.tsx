import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HeroButton } from "@/components/hero-button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { CheckCircle2, MapPin, Gamepad2 } from "lucide-react";

const leadSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  phone: z.string().optional().default(""),
  email: z.string().email("Invalid email address"),
  smsOptIn: z.boolean().default(false),
});

export default function LandingPageView() {
  const { slug } = useParams();
  const [submitted, setSubmitted] = useState(false);

  // Track scan on load
  useEffect(() => {
    if (slug) {
      fetch(`/api/lp/${slug}/scan`, { method: "POST" }).catch(console.error);
    }
  }, [slug]);

  const { data: landingPage, isLoading } = useQuery({
    queryKey: ["landing-page", slug],
    queryFn: async () => {
      const res = await fetch(`/api/lp/${slug}`);
      if (!res.ok) throw new Error("Landing page not found");
      return res.json();
    },
    enabled: !!slug,
  });

  const submitLead = useMutation({
    mutationFn: async (data: z.infer<typeof leadSchema>) => {
      const res = await fetch(`/api/lp/${slug}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Submission failed");
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
    },
  });

  const form = useForm<z.infer<typeof leadSchema>>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      firstName: "",
      phone: "",
      email: "",
      smsOptIn: false,
    },
  });

  // Set page title once landing page data is loaded
  useEffect(() => {
    if (landingPage) {
      const biz = landingPage.businessName || "FlyerFi";
      document.title = `${biz} | FlyerFi`;
    } else {
      document.title = "FlyerFi";
    }
    return () => { document.title = "FlyerFi"; };
  }, [landingPage]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 bg-primary/20 rounded-full mb-4" />
          <div className="h-4 w-32 bg-primary/10 rounded" />
        </div>
      </div>
    );
  }

  if (!landingPage) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4 text-center">
        <div className="max-w-md">
          <h1 className="text-3xl font-display font-bold mb-4">404 - Not Found</h1>
          <p className="text-muted-foreground">This landing page doesn't exist or has been removed.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-8 border border-primary/20 glow-triple-blue">
          <CheckCircle2 className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-4xl font-display font-bold mb-4" data-testid="text-success-title">Thank You!</h1>
        <p className="text-xl text-muted-foreground max-w-md" data-testid="text-success-message">
          Your information has been received. We'll be in touch with you shortly.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30">
      {/* Mobile-optimized, no navbar/footer */}
      <div className="container mx-auto max-w-xl px-6 py-12 md:py-20">
        {/* Brand Header */}
        <div className="flex items-center justify-center gap-2 mb-12">
          <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center border border-primary/50">
            <MapPin className="w-5 h-5 text-primary" />
          </div>
          <span className="font-display font-bold text-xl tracking-wider text-white">
            FLYER<span className="text-primary">FI</span>
          </span>
        </div>

        {/* Business Video */}
        {landingPage.videoUrl && (
          <div className="mb-10 rounded-xl overflow-hidden border border-white/10 shadow-2xl" data-testid="video-business">
            <video
              src={landingPage.videoUrl}
              controls
              playsInline
              preload="none"
              className="w-full"
              poster={landingPage.imageUrl}
            />
          </div>
        )}

        {/* Content */}
        <div className="text-center mb-12 space-y-6">
          <h1 className="text-4xl md:text-5xl font-display font-bold tracking-tight text-white leading-tight" data-testid="text-headline">
            {landingPage.headline}
          </h1>
          <p className="text-xl text-muted-foreground leading-relaxed" data-testid="text-body">
            {landingPage.body || landingPage.bodyText}
          </p>
        </div>

        {/* Lead Capture Form */}
        <Card className="glass-card p-8 border-primary/20 relative overflow-hidden" data-testid="card-lead-form">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl -mr-16 -mt-16" />
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => submitLead.mutate(data))} className="space-y-6 relative z-10">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Your first name" {...field} className="h-12 bg-white/5 border-white/10" data-testid="input-firstName" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="(555) 000-0000" {...field} className="h-12 bg-white/5 border-white/10" data-testid="input-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="you@example.com" {...field} className="h-12 bg-white/5 border-white/10" data-testid="input-email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="smsOptIn"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0 pt-2">
                    <FormControl>
                      <input
                        type="checkbox"
                        name="optedInSms"
                        checked={!!field.value}
                        onChange={(e) => field.onChange(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-white/20 bg-white/5 accent-primary cursor-pointer"
                        data-testid="checkbox-sms-opt-in"
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel className="text-sm font-normal text-muted-foreground leading-tight cursor-pointer">
                        I agree to receive SMS text messages from FlyerFi. Message and data rates may apply. Reply STOP to opt out.
                      </FormLabel>
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <HeroButton
                type="submit"
                fullWidth
                disabled={submitLead.isPending}
                data-testid="button-cta-submit"
                padding="16px 32px"
                fontSize="17px"
              >
                {submitLead.isPending ? "Submitting..." : (landingPage.ctaText || "Get Started")}
              </HeroButton>
            </form>
          </Form>
        </Card>
        {/* Join the Hunt CTA */}
        <div
          className="mt-8 p-6 rounded-xl border"
          style={{
            background: "linear-gradient(135deg, rgba(88,28,135,0.25) 0%, rgba(30,58,138,0.25) 100%)",
            borderColor: "rgba(168,85,247,0.35)",
          }}
          data-testid="section-join-hunt"
        >
          <div className="flex items-start gap-4">
            <div
              className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: "rgba(168,85,247,0.18)", border: "1px solid rgba(168,85,247,0.4)" }}
            >
              <Gamepad2 className="w-6 h-6" style={{ color: "#c084fc" }} />
            </div>
            <div className="flex-1">
              <h3 className="font-display font-bold text-lg mb-1" style={{ color: "#e9d5ff" }} data-testid="text-hunt-headline">
                🎮 Bonus: Earn Coins &amp; Win Prizes
              </h3>
              <p className="text-sm mb-4" style={{ color: "rgba(255,255,255,0.6)" }} data-testid="text-hunt-body">
                Scan more flyers around Tampa Bay, collect coins, and win real prizes!
              </p>
              <button
                onClick={() => {
                  fetch(`/api/lp/${slug}/join-hunt`, { method: "POST" }).catch(() => {});
                  window.location.href = "/resident/3d";
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm transition-all hover:scale-105"
                style={{
                  background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
                  color: "#fff",
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
                data-testid="button-join-hunt"
              >
                Start Hunting →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
