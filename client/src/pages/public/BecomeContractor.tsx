import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/lib/auth";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, DollarSign, Clock, Calendar, ShieldCheck } from "lucide-react";
import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

const formSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number is required"),
  city: z.enum(["Tampa", "Riverview", "Brandon", "Lithia", "Wimauma", "Gibsonton", "Other"]),
  state: z.string().default("FL"),
  zip: z.string().min(5, "ZIP code is required"),
  transportation: z.array(z.string()).min(1, "Select at least one transportation method"),
  referralSource: z.string().min(1, "Please tell us how you heard about us"),
  terms: z.boolean().refine((val) => val === true, "You must agree to the terms"),
  icAgreement: z.boolean().refine((val) => val === true, "You must agree to the IC agreement"),
});

const transportationOptions = [
  "Walking", "Bicycle", "Scooter", "Motorcycle", "Car", "Van"
];

export default function BecomeContractor() {
  const { registerContractor } = useAuth();
  const [submitted, setSubmitted] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      city: undefined,
      state: "FL",
      zip: "",
      transportation: [],
      referralSource: "",
      terms: false,
      icAgreement: false,
    },
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await registerContractor.mutateAsync({
        ...values,
        role: "contractor",
        password: "TemporaryPassword123!", // In a real app, we'd handle password creation or onboarding
      });
      setSubmitted(true);
    } catch (error) {
      console.error(error);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#070a1a] flex items-center justify-center p-4">
        <Card className="glass-card max-w-md w-full text-center p-8">
          <CheckCircle2 className="w-16 h-16 text-primary mx-auto mb-6" />
          <h1 className="text-3xl font-display font-bold mb-4" data-testid="text-success-title">Application Received!</h1>
          <p className="text-muted-foreground mb-8">
            Thank you for applying to be a FlyerFi contractor. Our team will review your application and get back to you within 48 hours.
          </p>
          <HeroButton onClick={() => window.location.href = "/"} fullWidth data-testid="button-return-home" padding="13px 32px">
            Return Home
          </HeroButton>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070a1a] text-white font-sans">
      <SiteNav />
      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-4 overflow-hidden">
        <div className="pointer-events-none absolute -left-52 -top-16 size-[500px] rounded-full bg-[#3b82f6]/10 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 top-0 size-[500px] rounded-full bg-[#00d4ff]/10 blur-[120px]" />
        <div className="container mx-auto text-center relative z-10">
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 bg-gradient-to-b from-[#3b82f6] to-[#0042ae] bg-clip-text text-transparent leading-[1.2]" data-testid="text-hero-title">
            Deliver Flyers. Earn Cash. <br />Set Your Schedule.
          </h1>
          <p className="text-xl text-[#cbd5e1] max-w-2xl mx-auto mb-10">
            Join the FlyerFi team in Tampa Bay. Turn your walks, rides, or drives into a profitable side hustle.
          </p>
          <HeroButton
            onClick={() => document.getElementById('apply-form')?.scrollIntoView({ behavior: 'smooth' })}
            data-testid="button-hero-apply"
            padding="15px 52px"
            fontSize="17px"
          >
            Apply Now
          </HeroButton>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-black/20">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-display font-bold text-center mb-16" data-testid="text-how-it-works-title">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: 1, title: "Apply", desc: "Fill out the simple application form below." },
              { step: 2, title: "Complete Onboarding", desc: "Watch a quick training video and verify your ID." },
              { step: 3, title: "Get Approved", desc: "Our team will review and approve your account." },
              { step: 4, title: "Accept Jobs & Get Paid", desc: "Choose campaigns, deliver flyers, and earn." }
            ].map((s) => (
              <div key={s.step} className="text-center group" data-testid={`card-step-${s.step}`}>
                <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-2xl font-bold text-primary mx-auto mb-6 group-hover:glow-triple-blue transition-all">
                  {s.step}
                </div>
                <h3 className="text-xl font-bold mb-3">{s.title}</h3>
                <p className="text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Earnings & Requirements */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Earnings Card */}
            <Card className="glass-card p-8 border-primary/20" data-testid="card-earnings">
              <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-2">
                <DollarSign className="text-primary" /> Potential Earnings
              </h2>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="mt-1"><Calendar className="text-primary w-5 h-5" /></div>
                  <div>
                    <div className="text-xl font-bold">$40 - $120 per campaign</div>
                    <p className="text-muted-foreground">Earnings depend on campaign size and complexity.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="mt-1"><Clock className="text-primary w-5 h-5" /></div>
                  <div>
                    <div className="text-xl font-bold">2 - 4 hours</div>
                    <p className="text-muted-foreground">Average time to complete a standard distribution route.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="mt-1"><CheckCircle2 className="text-primary w-5 h-5" /></div>
                  <div>
                    <div className="text-xl font-bold">Get paid after delivery</div>
                    <p className="text-muted-foreground">Payments processed quickly after verification.</p>
                  </div>
                </div>
              </div>
            </Card>

            {/* Requirements */}
            <Card className="glass-card p-8" data-testid="card-requirements">
              <h2 className="text-2xl font-display font-bold mb-8 flex items-center gap-2">
                <ShieldCheck className="text-primary" /> Requirements
              </h2>
              <ul className="space-y-4">
                {[
                  "Must be at least 18 years old",
                  "Reliable smartphone with GPS capabilities",
                  "Valid form of transportation (Walking to Van)",
                  "Valid vehicle insurance (if using motor vehicle)",
                  "Authorized to work in the US (1099 contractor status)"
                ].map((req, i) => (
                  <li key={i} className="flex items-center gap-3 text-lg">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    {req}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      </section>

      {/* Application Form */}
      <section id="apply-form" className="py-20 bg-black/20">
        <div className="container mx-auto px-4 max-w-3xl">
          <Card className="glass-card p-8 md:p-12">
            <h2 className="text-3xl font-display font-bold text-center mb-10" data-testid="text-form-title">Apply to Deliver</h2>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input placeholder="John" {...field} data-testid="input-firstName" className="bg-white/5 border-white/10" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Doe" {...field} data-testid="input-lastName" className="bg-white/5 border-white/10" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="john@example.com" {...field} data-testid="input-email" className="bg-white/5 border-white/10" />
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
                          <Input placeholder="(813) 555-0123" {...field} data-testid="input-phone" className="bg-white/5 border-white/10" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>City</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-city" className="bg-white/5 border-white/10">
                              <SelectValue placeholder="Select City" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent className="bg-slate-900 border-white/10 text-white">
                            {["Tampa", "Riverview", "Brandon", "Lithia", "Wimauma", "Gibsonton", "Other"].map(city => (
                              <SelectItem key={city} value={city}>{city}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="state"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>State</FormLabel>
                        <FormControl>
                          <Input {...field} readOnly data-testid="input-state" className="bg-white/5 border-white/10 opacity-70" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="zip"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>ZIP Code</FormLabel>
                        <FormControl>
                          <Input placeholder="33602" {...field} data-testid="input-zip" className="bg-white/5 border-white/10" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="transportation"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base">Transportation Types</FormLabel>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
                        {transportationOptions.map((option) => (
                          <FormField
                            key={option}
                            control={form.control}
                            name="transportation"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={option}
                                  className="flex flex-row items-start space-x-3 space-y-0"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(option)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, option])
                                          : field.onChange(
                                              field.value?.filter(
                                                (value) => value !== option
                                              )
                                            )
                                      }}
                                      data-testid={`checkbox-transport-${option.toLowerCase()}`}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal cursor-pointer">
                                    {option}
                                  </FormLabel>
                                </FormItem>
                              )
                            }}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="referralSource"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>How did you hear about us?</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-referral" className="bg-white/5 border-white/10">
                            <SelectValue placeholder="Select an option" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-slate-900 border-white/10 text-white">
                          <SelectItem value="google">Google Search</SelectItem>
                          <SelectItem value="social">Social Media</SelectItem>
                          <SelectItem value="friend">Word of Mouth / Friend</SelectItem>
                          <SelectItem value="flyer">Saw a Flyer</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4 pt-4">
                  <FormField
                    control={form.control}
                    name="terms"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-terms"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer">
                            I agree to the Terms of Service and Privacy Policy
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="icAgreement"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="checkbox-ic"
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel className="cursor-pointer">
                            I understand that I will be an Independent Contractor (1099)
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                </div>

                <HeroButton
                  type="submit"
                  fullWidth
                  disabled={registerContractor.isPending}
                  data-testid="button-submit-application"
                  padding="14px 32px"
                  fontSize="16px"
                >
                  {registerContractor.isPending ? "Submitting..." : "Submit Application"}
                </HeroButton>
              </form>
            </Form>
          </Card>
        </div>
      </section>
      <SiteFooter />
    </div>
  );
}
