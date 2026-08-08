import { useState } from "react";
import { Link } from "wouter";
import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

interface Phase {
  num: string;
  title: string;
  lines: string[];
  icon: string;
  tint: string; // rgba base color
}

const phases: Phase[] = [
  {
    num: "Phase 01",
    title: "Strategy",
    lines: ["Define your goals, audience, and the", "exact neighborhoods worth reaching"],
    icon: "/assets/figma/hiw-icon-target.svg",
    tint: "16,185,129",
  },
  {
    num: "Phase 02",
    title: "Creative",
    lines: ["Upload your flyer or start from a template", "— we make it print-ready."],
    icon: "/assets/figma/hiw-icon-creative.svg",
    tint: "245,158,11",
  },
  {
    num: "Phase 03",
    title: "Printing",
    lines: ["High-quality flyers printed and prepped", "for your campaign window."],
    icon: "/assets/figma/hiw-icon-printer.svg",
    tint: "149,45,228",
  },
  {
    num: "Phase 04",
    title: "Distribution",
    lines: ["Vetted FlyGuys & FlyGirls hand-deliver", "across your drawn zone."],
    icon: "/assets/figma/hiw-icon-send.svg",
    tint: "0,212,255",
  },
  {
    num: "Phase 05",
    title: "GPS Tracking",
    lines: ["Every delivery is GPS-verified with live", "breadcrumb tracking + proof photos."],
    icon: "/assets/figma/hiw-icon-gps.svg",
    tint: "59,130,246",
  },
  {
    num: "Phase 06",
    title: "Analytics",
    lines: ["QR scans, leads, and heatmaps roll up", "into one ROI dashboard."],
    icon: "/assets/figma/hiw-icon-diagram.svg",
    tint: "16,185,129",
  },
];

const faqs = [
  {
    q: "Where does FlyerFi currently deliver?",
    a: "We're live across Tampa Bay: Tampa, St. Petersburg, Riverview, Brandon, Wesley Chapel, and Clearwater, with more neighborhoods added regularly.",
  },
  {
    q: "How does GPS verification actually work?",
    a: "Every FlyGuy and FlyGirl uses our GPS-enabled app while delivering. Their route is recorded as a live breadcrumb trail, so every drop is location-stamped and time-stamped automatically.",
  },
  {
    q: "How do I know my flyers were really delivered?",
    a: "You can watch delivery routes in real time from your dashboard and review the final coverage map with verified timestamps and proof photos for every delivery.",
  },
  {
    q: "What's included in a campaign?",
    a: "Every campaign includes strategy support, print-ready creative, high-quality printing, GPS-verified hand delivery across your drawn zone, and a full analytics dashboard.",
  },
  {
    q: "How is pricing calculated?",
    a: "Pricing is based on the number of flyers and the delivery zone you draw. You see the full cost up front before launching — no hidden fees.",
  },
  {
    q: "How do QR codes and the landing page work?",
    a: "Each campaign gets a unique QR code linked to a trackable landing page, so every scan is measured and rolled into your ROI reporting.",
  },
  {
    q: "How long does a campaign take?",
    a: "Most campaigns are delivered within 3–5 business days after printing, depending on the size of your delivery zone.",
  },
  {
    q: "Who actually delivers my flyers?",
    a: "Vetted local contractors — our FlyGuys and FlyGirls — hand-deliver every flyer while being GPS-tracked from start to finish.",
  },
  {
    q: "How do I measure ROI?",
    a: "QR scans, leads, and delivery heatmaps roll up into one ROI dashboard so you can see exactly what your campaign produced.",
  },
];

function PhaseCard({ p, index }: { p: Phase; index: number }) {
  return (
    <div
      className="backdrop-blur-[10px] bg-[#0d1d41] flex gap-4 items-start p-6 rounded-[20px] w-full"
      data-testid={`card-phase-${index}`}
    >
      <div
        className="relative shrink-0 size-[72px] rounded-[36px] flex items-center justify-center border"
        style={{
          backgroundColor: `rgba(${p.tint},0.07)`,
          borderColor: `rgba(${p.tint},0.2)`,
          boxShadow: `0px 0px 24px 0px rgba(${p.tint},0.12)`,
        }}
      >
        <img src={p.icon} alt="" className="size-[28px]" />
      </div>
      <div className="flex flex-col">
        <p className="font-mono text-[#cbd5e1] text-[12px] leading-4">{p.num}</p>
        <h3 className="font-bold text-[#f8fafc] text-[18px] leading-7">{p.title}</h3>
        <p className="text-[#cbd5e1] text-[14px] leading-5 pt-1">{p.lines.join(" ")}</p>
      </div>
    </div>
  );
}

function TimelineDot() {
  return (
    <div className="hidden lg:block shrink-0 size-3 rounded-full bg-[#00d4ff] shadow-[0px_0px_16px_0px_rgba(0,212,255,0.7)]" />
  );
}

export default function HowItWorks() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#070a1a] text-white overflow-x-hidden">
      <SiteNav />

      {/* ambient glows */}
      <div className="pointer-events-none absolute -left-52 -top-16 size-[600px] rounded-full bg-[#3b82f6]/10 blur-[120px]" />
      <div className="pointer-events-none absolute right-[-150px] top-[-33px] size-[600px] rounded-full bg-[#00d4ff]/10 blur-[120px]" />

      <main className="relative pt-40 pb-24 flex flex-col gap-[140px] items-center">
        {/* Hero */}
        <section className="w-full max-w-[1200px] px-6 lg:px-10 flex flex-col lg:flex-row gap-12 items-center justify-center">
          <div className="flex-1 flex flex-col gap-4 items-start">
            <p className="font-semibold text-[#00d4ff] text-[12px] tracking-[2.4px] uppercase" data-testid="text-hiw-eyebrow">
              How It Works
            </p>
            <h1
              className="font-bold text-[48px] md:text-[72px] leading-[1.2] bg-gradient-to-b from-[#3b82f6] to-[#0042ae] bg-clip-text text-transparent"
              data-testid="text-page-title"
            >
              How FlyerFi Works
            </h1>
            <p className="text-[#cbd5e1] text-[18px] md:text-[22px] leading-[1.5] max-w-[574px]">
              From strategy to ROI dashboard — one connected flow, every step GPS-verified.
            </p>
            <div className="flex flex-wrap gap-4 items-center pt-5">
              <Link
                href="/register"
                className="bg-gradient-to-b from-[#3b82f6] to-[#0042ae] flex items-center justify-center px-8 py-4 rounded-[16px] font-bold text-[16px] tracking-[0.32px] text-white"
                data-testid="button-hiw-start-campaign"
              >
                Start Your First Campaign
              </Link>
              <Link
                href="/become-a-contractor"
                className="border border-[#3b82f6] flex items-center justify-center px-8 py-4 rounded-[16px] font-bold text-[16px] tracking-[0.32px] text-white hover:bg-[#3b82f6]/10 transition-colors"
                data-testid="button-hiw-become-contractor"
              >
                Become Contractor
              </Link>
            </div>
          </div>
          <div className="shrink-0 w-full max-w-[519px] lg:w-[519px] h-auto lg:h-[461px] overflow-hidden">
            <img src="/assets/figma/hiw-hero.png" alt="FlyerFi delivery flow illustration" className="w-full h-full object-cover" />
          </div>
        </section>

        {/* Process timeline */}
        <section className="w-full flex flex-col gap-16 items-center px-6">
          <div className="flex flex-col gap-4 items-center text-center max-w-[1012px]">
            <h2 className="font-bold text-[36px] md:text-[62px] leading-[1.3] text-white" data-testid="text-process-title">
              Every Campaign Follows a Proven Process
            </h2>
            <p className="text-[#cbd5e1] text-[18px] md:text-[22px] leading-[1.5]">
              Six simple steps from strategy to measurable results.
            </p>
          </div>

          <div className="relative w-full max-w-[1000px] flex flex-col gap-4">
            {/* center divider */}
            <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#3b82f6]/50 to-transparent" />
            {phases.map((p, i) => {
              const left = i % 2 === 0;
              return (
                <div
                  key={p.num}
                  className={`flex gap-8 items-center w-full ${left ? "" : "lg:pl-[491px]"}`}
                >
                  {left ? (
                    <>
                      <div className="w-full lg:w-[464px] lg:px-8">
                        <PhaseCard p={p} index={i} />
                      </div>
                      <TimelineDot />
                    </>
                  ) : (
                    <>
                      <TimelineDot />
                      <div className="flex-1 lg:px-8">
                        <PhaseCard p={p} index={i} />
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section className="w-full flex flex-col gap-16 items-center px-6">
          <div className="flex flex-col gap-4 items-center text-center max-w-[1122px]">
            <h2 className="font-bold text-[36px] md:text-[62px] leading-[1.3] text-white" data-testid="text-faq-title">
              Frequently Asked Questions
            </h2>
            <p className="text-[#cbd5e1] text-[18px] md:text-[22px] leading-7 max-w-[920px]">
              Everything you need to know about FlyerFi, from campaign setup to verified delivery and performance tracking.
            </p>
          </div>

          <div className="w-full max-w-[820px] flex flex-col gap-3">
            {faqs.map((f, i) => {
              const isOpen = open === i;
              return (
                <div
                  key={f.q}
                  className="backdrop-blur-[10px] bg-[#0d1d41] border border-[#3b82f6]/20 rounded-[20px] overflow-hidden"
                  data-testid={`faq-item-${i}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left"
                    data-testid={`button-faq-${i}`}
                  >
                    <span className="font-semibold text-[#f8fafc] text-[16px] md:text-[18px] leading-7">{f.q}</span>
                    <span
                      className={`shrink-0 size-8 rounded-full bg-[#3b82f6]/15 flex items-center justify-center transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d="M4 6l4 4 4-4" stroke="#3b82f6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5">
                      <p className="text-[#cbd5e1] text-[16px] leading-[26px]">{f.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* CTA */}
        <section className="w-full max-w-[1240px] px-6">
          <div
            className="relative border border-[#3b82f6]/30 rounded-[28px] overflow-hidden flex flex-col gap-4 items-center px-8 py-16 md:py-20 text-center"
            style={{
              backgroundImage:
                "radial-gradient(884px 880px at 30% 20%, rgba(59,130,246,0.3) 0%, rgba(37,75,142,0.65) 30%, rgba(15,19,38,1) 60%)",
            }}
          >
            <div className="absolute -left-[60px] -top-20 size-[280px] rounded-full bg-[#00d4ff]/20 blur-[60px]" />
            <div className="absolute -right-[60px] -bottom-[100px] size-[320px] rounded-full bg-[#3b82f6]/25 blur-[60px]" />
            <h2 className="relative font-extrabold text-[#fefefd] text-[32px] md:text-[48px] leading-[1.1]" data-testid="text-cta-title">
              Ready to launch your first campaign?
            </h2>
            <p className="relative text-[#cbd5e1] text-[18px] leading-7">Design, deliver, and prove it — all in one place.</p>
            <div className="relative flex flex-wrap gap-4 items-center justify-center pt-5">
              <Link
                href="/register"
                className="bg-gradient-to-b from-[#3b82f6] to-[#0042ae] flex items-center justify-center px-8 py-4 rounded-[16px] font-bold text-[16px] tracking-[0.32px] text-white"
                data-testid="button-cta-start-campaign"
              >
                Start Your First Campaign
              </Link>
              <Link
                href="/become-a-contractor"
                className="border border-[#3b82f6] flex items-center justify-center px-8 py-4 rounded-[16px] font-bold text-[16px] tracking-[0.32px] text-white hover:bg-[#3b82f6]/10 transition-colors"
                data-testid="button-cta-become-contractor"
              >
                Become Contractor
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
