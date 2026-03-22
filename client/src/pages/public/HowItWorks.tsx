import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";
import { CheckCircle2, MapPin, BarChart3, Users, Zap, Shield } from "lucide-react";

export default function HowItWorks() {
  const phases = [
    {
      title: "Strategy & Targeting",
      icon: <Users className="w-8 h-8 text-primary" />,
      description: "Define your audience and select target neighborhoods in Tampa Bay using our precision mapping tools."
    },
    {
      title: "Creative Design",
      icon: <Zap className="w-8 h-8 text-primary" />,
      description: "Upload your artwork or use our templates. We ensure your flyer is optimized for engagement and tracking."
    },
    {
      title: "Professional Printing",
      icon: <Shield className="w-8 h-8 text-primary" />,
      description: "We handle high-quality printing on premium cardstock, ensuring your brand looks its best."
    },
    {
      title: "Verified Distribution",
      icon: <MapPin className="w-8 h-8 text-primary" />,
      description: "Our vetted contractors deliver your flyers. Every drop is GPS-tracked and time-stamped for 100% transparency."
    },
    {
      title: "Real-Time Tracking",
      icon: <BarChart3 className="w-8 h-8 text-primary" />,
      description: "Watch your campaign unfold in real-time through your dashboard. See exactly where flyers are being placed."
    },
    {
      title: "Analytics & Proof",
      icon: <CheckCircle2 className="w-8 h-8 text-primary" />,
      description: "Receive a comprehensive proof-of-delivery report with heatmaps and verified delivery counts."
    }
  ];

  const faqs = [
    {
      q: "How much does a campaign cost?",
      a: "Pricing depends on the volume of flyers and the specific targeting requirements. We offer competitive rates starting at $0.25 per flyer for full-service printing and verified delivery."
    },
    {
      q: "How do I know my flyers were actually delivered?",
      a: "Every contractor uses our GPS-enabled app. You can see real-time breadcrumb trails of their routes and receive a final heatmap report with verified timestamps for every delivery."
    },
    {
      q: "What areas do you cover?",
      a: "We currently provide full coverage across the Tampa Bay area, including Tampa, Brandon, Riverview, Lithia, Valrico, and surrounding communities."
    },
    {
      q: "How long does a campaign take?",
      a: "Most distributions are completed within 3-5 business days of print completion, depending on the campaign size."
    },
    {
      q: "Can you include QR codes on my flyers?",
      a: "Yes! We highly recommend QR codes. We can even generate unique tracking links for each flyer to measure your conversion rates accurately."
    },
    {
      q: "Do you handle door hangers as well?",
      a: "Absolutely. We distribute standard flyers, postcards, and door hangers. Door hangers are a great way to ensure your message is seen."
    },
    {
      q: "Can I set up recurring campaigns?",
      a: "Yes, you can schedule weekly, bi-weekly, or monthly distributions to maintain consistent brand awareness in your target areas."
    },
    {
      q: "Will I get a proof report?",
      a: "Yes, every campaign ends with a detailed Proof of Delivery (POD) report, including a delivery map, photos from the field, and final metrics."
    },
    {
      q: "Can I target specific types of businesses?",
      a: "Our residential targeting is our core strength, but we also offer B2B distribution services for specific commercial corridors."
    }
  ];

  return (
    <div className="min-h-screen bg-background text-foreground font-sans pt-32 pb-20">
      <div className="container mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-20">
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 text-gradient-cyan-blue" data-testid="text-page-title">
            How FlyerFi Works
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            From strategy to delivery, we provide a seamless, tech-enabled flyer distribution experience that delivers results you can see.
          </p>
        </div>

        {/* 6-Phase Flow */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-32">
          {phases.map((phase, index) => (
            <Card key={index} className="glass-card p-8 group hover:glow-triple-blue transition-all" data-testid={`card-phase-${index}`}>
              <div className="mb-6">{phase.icon}</div>
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-3">
                <span className="text-primary/50 text-sm font-mono">0{index + 1}</span>
                {phase.title}
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                {phase.description}
              </p>
            </Card>
          ))}
        </div>

        {/* FAQ Section */}
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-display font-bold text-center mb-12" data-testid="text-faq-title">Frequently Asked Questions</h2>
          <Accordion type="single" collapsible className="w-full space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`} className="glass-card px-6 border-none rounded-lg" data-testid={`faq-item-${index}`}>
                <AccordionTrigger className="text-left font-bold text-lg hover:no-underline hover:text-primary py-6">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground text-base pb-6">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* CTA */}
        <div className="mt-32 text-center bg-primary/5 border border-primary/20 rounded-2xl p-12 md:p-20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-secondary/10 blur-[100px] rounded-full -ml-32 -mb-32" />
          
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-6 relative z-10">Ready to boost your local presence?</h2>
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto relative z-10">
            Start your first campaign today and experience the power of verified, data-driven flyer distribution.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center relative z-10">
            <button 
              className="btn-primary-glow px-10 h-14 rounded-md font-bold text-lg"
              onClick={() => window.location.href = '/dashboard'}
              data-testid="button-cta-launch"
            >
              Launch Campaign
            </button>
            <button 
              className="px-10 h-14 rounded-md font-bold text-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              onClick={() => window.location.href = '/become-a-contractor'}
              data-testid="button-cta-deliver"
            >
              Become a Deliverer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
