import { Link } from "wouter";
import { SiteNav } from "@/components/website/site-nav";
import { SiteFooter } from "@/components/website/site-footer";

const A = "/assets/figma";

/* ── Section heading ─────────────────────────────────────────────── */
function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col gap-4 items-center justify-center text-center w-full">
      <h2 className="font-bold leading-[1.3] text-[38px] md:text-[52px] lg:text-[62px] text-white">{title}</h2>
      <p className="font-medium leading-[1.5] text-[18px] md:text-[22px] text-white/70">{subtitle}</p>
    </div>
  );
}

/* ── Hero ─────────────────────────────────────────────────────────── */
function Hero() {
  const chips = [
    { icon: `${A}/hero-imgImage72.png`, label: "Draw your delivery zone" },
    { icon: `${A}/hero-imgImage74.png`, label: "GPS\u2011verified every delivery" },
    { icon: `${A}/hero-imgImage73.png`, label: "QR scan analytics included" },
  ];
  return (
    <section className="relative pt-[160px] pb-20 flex flex-col gap-20 items-center px-4" data-testid="section-hero">
      <div className="flex flex-col gap-14 items-center w-full">
        <div className="flex flex-col gap-8 items-center w-full">
          <div className="flex flex-col gap-6 items-center w-full">
            <div className="flex gap-3 items-center justify-center w-full max-w-[916px]">
              <img src={`${A}/hero-imgLine1.svg`} alt="" className="hidden md:block w-[275px] -scale-y-100 rotate-180" />
              <p className="font-mono font-bold leading-[1.5] text-[16px] md:text-[22px] text-white whitespace-nowrap">
                Serving Tampa Bay Businesses
              </p>
              <img src={`${A}/hero-imgLine2.svg`} alt="" className="hidden md:block w-[275px]" />
            </div>
            <div className="flex flex-col gap-4 items-center justify-center text-center w-full">
              <h1 className="font-bold leading-[1.3] text-[40px] md:text-[56px] lg:text-[72px] text-white">
                Smarter Flyer Marketing,
                <br />
                Verified From Drop to Scan
              </h1>
              <p className="font-medium leading-[1.5] text-[16px] md:text-[22px] text-white/70">
                GPS-verified delivery. QR analytics. Real proof for every campaign
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="relative flex gap-2.5 items-center px-[34px] py-3 rounded-[16px] bg-gradient-to-b from-[#3b82f6] to-[#0042ae] shadow-[0px_3.51px_5.014px_0px_#3b82f6] hover:brightness-110 transition"
            data-testid="link-hero-advertise"
          >
            <span className="font-mono font-bold leading-[1.5] text-[20px] text-white whitespace-nowrap">
              Advertise My Business
            </span>
          </Link>
        </div>
        <div className="flex flex-wrap gap-4 md:gap-8 items-start justify-center">
          {chips.map((c) => (
            <div
              key={c.label}
              className="flex gap-2 items-center justify-center px-[15px] py-2.5 rounded-[12px] bg-gradient-to-b from-[rgba(59,130,246,0.2)] to-[rgba(0,66,174,0.2)]"
            >
              <div className="flex gap-4 items-center justify-center">
                <img src={c.icon} alt="" className="size-6 opacity-85 object-cover" />
                <p className="font-semibold leading-[1.5] text-[14px] md:text-[16px] text-white whitespace-nowrap">{c.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="w-full flex justify-center">
        <div className="w-[min(1123px,100%)] rounded-[35px] border-2 border-white overflow-hidden">
          <img src={`${A}/hero-photo.png`} alt="FlyerFi delivery in action" className="w-full h-auto block" data-testid="img-hero-photo" />
        </div>
      </div>
    </section>
  );
}

/* ── Every Delivery, Fully Accountable ────────────────────────────── */
function Accountability() {
  const cards = [
    {
      img: `${A}/card-zone.png`,
      tag: "ZONE-PRECISE TARGETING",
      title: "Draw Your Delivery Zone",
      desc: "Use the interactive map to draw exactly where your flyers land down to specific streets, neighborhoods, and blocks.",
    },
    {
      img: `${A}/card-gps.png`,
      tag: "LIVE BREADCRUMB TRACKING",
      title: "GPS-Verified Every Delivery",
      desc: "Contractors use our PWA to log live GPS breadcrumbs. The exact route walked timestamped, verified, and fraud-proof.",
    },
    {
      img: `${A}/card-qr.png`,
      tag: "LIVE BREADCRUMB TRACKING",
      title: "QR Scan Analytics Included",
      desc: "Every flyer has a unique QR code. Track scans in real time. See who responded, when, and from which neighborhood.",
    },
  ];
  return (
    <section className="flex flex-col gap-20 items-center px-4 py-20" data-testid="section-accountability">
      <SectionHeading
        title="Every Delivery, Fully Accountable."
        subtitle="FlyerFi proves every drop with GPS, timestamps, and QR analytics"
      />
      <div className="flex flex-col lg:flex-row gap-6 items-stretch justify-center w-full max-w-[1240px]">
        {cards.map((c) => (
          <div
            key={c.title}
            className="bg-[#0d1d41] flex flex-col gap-6 items-center justify-start overflow-hidden px-6 py-10 rounded-[16px] flex-1"
            data-testid={`card-feature-${c.title.toLowerCase().replace(/[^a-z]+/g, "-")}`}
          >
            <img src={c.img} alt="" className="w-full max-w-[349px] rounded-[20px] block" />
            <div className="flex flex-col gap-3 items-start w-full max-w-[349px]">
              <div className="flex gap-2 items-center">
                <span className="size-2 rounded-full bg-[#3b82f6] shadow-[0_0_8px_#3b82f6]" />
                <p className="font-mono text-[11px] tracking-[1.5px] text-[#00d4ff] uppercase">{c.tag}</p>
              </div>
              <h3 className="font-semibold text-[22px] leading-[1.3] text-white">{c.title}</h3>
              <p className="font-medium text-[16px] leading-[1.5] text-white/60">{c.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── How It Works ─────────────────────────────────────────────────── */
function HowItWorks() {
  const steps = [
    {
      icon: `${A}/feat2-imgSvg.svg`,
      accent: "59,130,246",
      num: "01",
      title: "Draw Your Area",
      desc: "Use our interactive map to draw your exact delivery zone. Get an instant price based on home density.",
    },
    {
      icon: `${A}/feat2-imgSvg1.svg`,
      accent: "0,212,255",
      num: "02",
      title: "We Handle Delivery",
      desc: "A verified contractor GPS-tracks every single flyer delivery in real-time. No guesswork",
    },
    {
      icon: `${A}/feat2-imgSvg2.svg`,
      accent: "16,185,129",
      num: "03",
      title: "See Proof + Results",
      desc: "Receive a GPS proof report, track QR scan analytics, and capture SMS leads all from your dashboard",
    },
  ];
  return (
    <section className="flex flex-col gap-20 items-center px-4 py-20" data-testid="section-how-it-works">
      <SectionHeading title="How It Works" subtitle="3 simple steps to smarter flyer marketing" />
      <div className="flex flex-col lg:flex-row gap-6 items-stretch justify-center w-full max-w-[1240px]">
        {steps.map((s) => (
          <div
            key={s.num}
            className="bg-[#0d1d41] flex flex-col gap-6 items-center justify-center overflow-hidden px-6 py-10 rounded-[16px] flex-1"
            data-testid={`card-step-${s.num}`}
          >
            <div className="flex flex-col gap-6 items-start justify-center w-full">
              <div className="flex items-center justify-between w-full">
                <div
                  className="flex items-center justify-center p-px rounded-[36px] size-[72px] relative"
                  style={{
                    backgroundColor: `rgba(${s.accent},0.07)`,
                    border: `1px solid rgba(${s.accent},0.2)`,
                    boxShadow: `0px 0px 24px 0px rgba(${s.accent},0.12)`,
                  }}
                >
                  <span
                    className="absolute inset-[5.6px] rounded-full"
                    style={{ backgroundColor: `rgba(${s.accent},0.06)` }}
                  />
                  <img src={s.icon} alt="" className="size-7 relative" />
                </div>
                <p className="font-semibold leading-[1.3] opacity-80 text-[55px] text-white/20 whitespace-nowrap">{s.num}</p>
              </div>
              <div className="flex flex-col gap-2 items-start w-full">
                <h3 className="font-semibold leading-[1.3] text-[24px] text-white w-full">{s.title}</h3>
                <p className="font-medium leading-[1.5] text-[18px] text-white/60 w-full">{s.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ── Comparison ───────────────────────────────────────────────────── */
function Comparison() {
  const flyerfi = [
    ["GPS-verified delivery", "Every delivery is tracked and verified"],
    ["QR scan analytics", "See who scanned, when, and where"],
    ["Custom delivery zones", "You choose the exact streets and areas"],
    ["Clear campaign insights", "Real data that shows real results"],
    ["Contractor powered tracking", "Reliable delivery by a network you trust"],
  ];
  const traditional = [
    ["No GPS proof", "No way to verify flyers were delivered"],
    ["No scan tracking", "No idea if anyone engaged with your flyers"],
    ["Generic delivery areas", "No control over where your flyers go"],
    ["Limited visibility", "Hard to know your campaign made impact"],
    ["Manual follow-up", "Inconsistent, hard-to-manage process"],
  ];
  return (
    <section className="flex flex-col gap-20 items-center justify-center px-4 py-20" data-testid="section-comparison">
      <SectionHeading
        title="The Difference Between FlyerFi & Traditional Flyer Drops"
        subtitle="FlyerFi turns flyer delivery into a verified, measurable marketing campaign"
      />
      <div className="flex flex-col lg:flex-row gap-7 items-center lg:items-stretch justify-center w-full max-w-[1240px]">
        {/* FlyerFi panel */}
        <div className="bg-[#0d1d41] flex flex-col gap-2 items-center justify-center overflow-hidden p-6 rounded-[24px] w-full max-w-[556px]">
          <div className="flex flex-col gap-[38px] items-start py-6 w-full">
            <div className="flex items-center h-[74px]">
              <span className="relative block h-[46px] w-[178px]">
                <img src={`${A}/nav-imgGroup.svg`} alt="" className="absolute left-[2.78%] right-[19.65%] top-0 bottom-0" />
                <img src={`${A}/nav-imgGroup1.svg`} alt="FlyerFi" className="absolute inset-x-0 top-[15.39%] bottom-0" />
              </span>
            </div>
            {flyerfi.map(([title, desc]) => (
              <div key={title} className="flex flex-col gap-4 items-start w-full border-t border-white/10 pt-[38px] -mt-px">
                <div className="flex gap-3 items-center">
                  <img src={`${A}/feat3-imgImage74.png`} alt="" className="size-10 object-cover" />
                  <p className="font-bold text-[20px] md:text-[24px] text-white tracking-[0.48px]">{title}</p>
                </div>
                <p className="font-normal text-[18px] md:text-[24px] text-white/70 tracking-[0.48px]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
        {/* Vs divider */}
        <div className="flex lg:flex-col gap-3 items-center justify-center lg:w-[70px] w-full">
          <span className="hidden lg:block flex-1 w-px bg-gradient-to-b from-transparent via-[#347aed] to-[#347aed]" />
          <span className="lg:hidden flex-1 h-px bg-gradient-to-r from-transparent via-[#347aed] to-[#347aed]" />
          <span className="bg-[#08155a] border border-[#347aed] rounded-[60px] p-4 font-semibold text-[24px] md:text-[30px] text-white tracking-[0.6px] drop-shadow-[0px_4.366px_22.185px_rgba(22,90,201,0.5)]">
            Vs
          </span>
          <span className="hidden lg:block flex-1 w-px bg-gradient-to-t from-transparent via-[#347aed] to-[#347aed]" />
          <span className="lg:hidden flex-1 h-px bg-gradient-to-l from-transparent via-[#347aed] to-[#347aed]" />
        </div>
        {/* Traditional panel */}
        <div className="bg-[#121524] flex flex-col gap-2 items-start overflow-hidden p-6 rounded-[24px] w-full max-w-[556px]">
          <div className="flex flex-col gap-[38px] items-start py-6 w-full">
            <div className="flex gap-3 h-[74px] items-center">
              <img src={`${A}/feat3-imgImage80.png`} alt="" className="size-[74px] object-cover opacity-75" />
              <p className="font-semibold text-[20px] md:text-[24px] text-white tracking-[0.48px]">Traditional Flyer Drops</p>
            </div>
            {traditional.map(([title, desc]) => (
              <div key={title} className="flex flex-col gap-4 items-start w-full border-t border-white/10 pt-[38px] -mt-px">
                <p className="font-bold text-[20px] md:text-[24px] text-white tracking-[0.48px]">{title}</p>
                <p className="font-normal text-[18px] md:text-[24px] text-white/70 tracking-[0.48px]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Now Serving Tampa Bay ────────────────────────────────────────── */
function TampaBay() {
  const cities = ["Tampa", "St. Petersburg", "Riverview", "Brandon", "Wesley Chapel", "Clearwater"];
  const pins: Array<[string, string, string]> = [
    ["16%", "41%", "30px"],
    ["64%", "28%", "30px"],
    ["94%", "44%", "30px"],
    ["51%", "41%", "145px"],
    ["76%", "72%", "30px"],
    ["16%", "64%", "30px"],
  ];
  return (
    <section className="relative w-full mt-20" data-testid="section-tampa-bay">
      <div className="relative w-full pt-[380px] md:pt-[629px]">
        <div aria-hidden className="absolute inset-0 pointer-events-none overflow-hidden">
          <img src={`${A}/feat4-imgFrame2147225111.png`} alt="" className="absolute size-full object-cover object-bottom max-w-none" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070a1a] to-[rgba(13,17,40,0.1)] to-[37%]" />
          {pins.map(([left, top, size], i) => (
            <img
              key={i}
              src={`${A}/feat4-imgImage79.png`}
              alt=""
              className="absolute opacity-85 object-cover"
              style={{ left, top, width: size, height: size === "145px" ? "145px" : "31px", filter: "drop-shadow(0px 4px 24px #0073ff)" }}
            />
          ))}
        </div>
        <div className="relative backdrop-blur-[27px] bg-gradient-to-b from-[rgba(7,10,26,0)] to-[rgba(23,47,99,0.2)] flex flex-col gap-8 items-center justify-center overflow-hidden px-6 md:px-20 py-8 w-full">
          <div className="flex flex-col gap-8 items-start w-full max-w-[1280px]">
            <div className="flex flex-col gap-6 items-start w-full">
              <h2 className="font-bold leading-[1.3] text-[38px] md:text-[62px] text-white w-full">Now Serving Tampa Bay</h2>
              <p className="font-medium leading-[1.5] text-[18px] md:text-[22px] text-white/70 w-full">
                FlyerFi is currently helping local businesses reach real neighborhoods across Tampa Bay.
              </p>
            </div>
            <div className="flex flex-wrap gap-4 items-stretch w-full">
              {cities.map((c, i) => (
                <div
                  key={c}
                  className={`flex flex-1 min-w-[140px] flex-col gap-2 items-center justify-center p-[15px] relative rounded-[16px] ${
                    i === 0
                      ? "border-2 border-[#377ef1] drop-shadow-[0px_7px_5px_#3b82f6]"
                      : ""
                  }`}
                  data-testid={`chip-city-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-0 pointer-events-none rounded-[16px] ${
                      i === 0 ? "bg-gradient-to-b from-[#3b82f6] to-[#0042ae]" : "bg-[rgba(23,47,99,0.7)]"
                    }`}
                  />
                  <p className="relative font-semibold leading-[1.5] text-[16px] md:text-[20px] text-white whitespace-nowrap">{c}</p>
                  <span aria-hidden className="absolute inset-0 pointer-events-none rounded-[16px] shadow-[inset_0px_4px_24px_0px_rgba(255,255,255,0.17)]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── CTA ──────────────────────────────────────────────────────────── */
function CTA() {
  const bullets = [
    "GPS-verified every delivery",
    "QR scan analytics included",
    "Pay only for verified drops",
    "No long-term commitment",
  ];
  return (
    <section className="px-4 py-20 flex justify-center" data-testid="section-cta">
      <div className="flex flex-col lg:flex-row items-stretch overflow-hidden p-px relative rounded-[28px] border border-[#21263f] shadow-[0px_32px_80px_0px_rgba(0,0,0,0.4)] w-full max-w-[1240px]">
        <div className="backdrop-blur-[27px] bg-[#000d3d] flex-1 min-w-0">
          <div className="flex flex-col items-start justify-center px-8 md:px-[52px] py-[60px] size-full">
            <div className="flex flex-col gap-8 items-start w-full">
              <div className="flex flex-col gap-4 items-start w-full">
                <div className="flex flex-col gap-[11px] items-start w-full">
                  <p className="font-mono font-bold text-[#00d4ff] text-[11px] tracking-[1.54px] uppercase">FOR LOCAL BUSINESSES</p>
                  <div className="flex flex-col gap-[11px] items-start w-full">
                    <h2 className="font-black leading-[1.4] text-[#f8fafc] text-[28px] md:text-[38px] w-full">
                      Ready to Put Your Business Directly in Front of Local Customers?
                    </h2>
                    <p className="font-normal leading-[27.2px] text-[#64748b] text-[16px] w-full">
                      Launch your first GPS-verified flyer campaign in minutes.
                      <br />
                      No setup fee, no long-term contracts.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col gap-[11px] items-start w-full">
                  {bullets.map((b) => (
                    <div key={b} className="flex gap-2.5 items-center w-full">
                      <img src={`${A}/sectionX-imgSvg.svg`} alt="" className="size-3.5" />
                      <p className="font-normal text-[#94a3b8] text-[14px]">{b}</p>
                    </div>
                  ))}
                </div>
              </div>
              <Link
                href="/register"
                className="flex gap-[9px] items-center justify-center px-8 py-4 rounded-[16px] bg-gradient-to-b from-[#3b82f6] to-[#0042ae] hover:brightness-110 transition"
                data-testid="link-cta-start-campaign"
              >
                <img src={`${A}/sectionX-imgSvg1.svg`} alt="" className="size-[15px]" />
                <span className="font-bold text-[16px] text-white tracking-[0.32px]">Start Your First Campaign</span>
              </Link>
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-0 relative min-h-[300px] lg:min-h-[595px]">
          <img src={`${A}/sectionX-imgBackground.png`} alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[rgba(6,8,16,0.6)] to-[rgba(6,8,16,0.1)]" />
        </div>
      </div>
    </section>
  );
}

/* ── Page ─────────────────────────────────────────────────────────── */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070a1a] text-white overflow-x-hidden font-sans">
      <SiteNav />
      <main>
        <Hero />
        <Accountability />
        <HowItWorks />
        <Comparison />
        <TampaBay />
        <CTA />
      </main>
      <SiteFooter />
    </div>
  );
}
