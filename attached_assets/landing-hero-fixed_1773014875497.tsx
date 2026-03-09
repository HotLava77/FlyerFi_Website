// DROP-IN REPLACEMENT for the Hero section in landing.tsx
// Replace everything from {/* Hero Section */} through the closing </section>
// Keep all imports, keep the video section and features section below — only replace the hero

import { motion, Variants, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, MapPin, ShieldCheck, BarChart3, ChevronDown } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { useRef, useEffect } from "react";

export default function LandingPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoSectionRef = useRef<HTMLElement>(null);
  const isVideoInView = useInView(videoSectionRef, { amount: 0.5 });

  useEffect(() => {
    if (videoRef.current) {
      if (isVideoInView) {
        videoRef.current.play().catch(e => console.error("Video play failed:", e));
      } else {
        videoRef.current.pause();
      }
    }
  }, [isVideoInView]);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.12 },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 24, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden font-sans">
      <Navbar />

      {/* ─── HERO SECTION ─────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">

        {/* Background image — slow Ken Burns zoom */}
        <div className="absolute inset-0 z-0">
          <motion.img
            initial={{ scale: 1.08 }}
            animate={{ scale: 1.14 }}
            transition={{ duration: 22, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
            src="/assets/images/hero-network-city-v2.png"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
          {/* Gradient: dark at top (for nav readability), heavy at bottom */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/80" />
          {/* Subtle vignette on sides */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]" />
        </div>

        {/* ── HERO CONTENT ── */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-6 flex flex-col items-center text-center">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center gap-6"
          >

            {/* Eyebrow badge */}
            <motion.div variants={itemVariants}>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/5 backdrop-blur-sm text-xs font-semibold tracking-[0.12em] uppercase text-white/70">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                Now serving Tampa Bay, FL
              </span>
            </motion.div>

            {/* Primary headline — single, unified, no competing h2 */}
            <motion.h1
              variants={itemVariants}
              className="font-display font-extrabold leading-[1.05] tracking-tight"
              style={{ fontSize: "clamp(2.6rem, 7vw, 5.5rem)" }}
            >
              <span className="text-white">Your Flyers.</span>
              <br />
              <span
                style={{
                  background: "linear-gradient(135deg, #60a5fa 0%, #3b82f6 40%, #06b6d4 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Delivered. Proven.
              </span>
            </motion.h1>

            {/* Subheadline — one clean sentence, not three fragments */}
            <motion.p
              variants={itemVariants}
              className="max-w-xl text-base md:text-lg text-white/65 leading-relaxed font-normal"
            >
              GPS-verified door-to-door distribution for local businesses.
              Draw your area, we deliver with tracking, you get a proof report.
            </motion.p>

            {/* CTA row — primary + secondary, side by side */}
            <motion.div
              variants={itemVariants}
              className="flex flex-col sm:flex-row items-center gap-3 pt-2"
            >
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="h-12 px-8 text-sm font-semibold tracking-wide bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/50 shadow-[0_0_24px_rgba(59,130,246,0.35)] hover:shadow-[0_0_32px_rgba(59,130,246,0.5)] transition-all duration-200 font-display"
                >
                  Start a Campaign
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button
                  size="lg"
                  variant="ghost"
                  className="h-12 px-8 text-sm font-medium text-white/70 hover:text-white hover:bg-white/8 border border-white/10 hover:border-white/20 transition-all duration-200"
                >
                  See How It Works
                </Button>
              </a>
            </motion.div>

            {/* Trust pills — tight, compact, same visual weight */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap items-center justify-center gap-3 pt-4"
            >
              {[
                { icon: MapPin,      label: "Draw your delivery zone" },
                { icon: ShieldCheck, label: "GPS-verified every delivery" },
                { icon: BarChart3,   label: "QR scan analytics included" },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/5 backdrop-blur-sm border border-white/10 text-white/60 text-xs font-medium"
                >
                  <Icon className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                  {label}
                </div>
              ))}
            </motion.div>

            {/* Contractor link — below pills, understated */}
            <motion.div variants={itemVariants}>
              <Link href="/become-a-contractor">
                <a className="inline-flex items-center gap-1.5 text-xs text-white/40 hover:text-white/70 transition-colors group">
                  Looking to earn money delivering?
                  <span className="text-blue-400 group-hover:text-blue-300 font-medium">
                    Become a Contractor
                  </span>
                  <ArrowRight className="w-3 h-3 text-blue-400 group-hover:translate-x-0.5 transition-transform" />
                </a>
              </Link>
            </motion.div>

          </motion.div>
        </div>

        {/* Scroll indicator — bottom center, subtle */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1"
        >
          <span className="text-[10px] tracking-[0.15em] uppercase text-white/25 font-medium">Scroll</span>
          <motion.div
            animate={{ y: [0, 5, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown className="w-4 h-4 text-white/25" />
          </motion.div>
        </motion.div>

      </section>
      {/* ─── END HERO ──────────────────────────────────────────────────── */}


      {/* Reloop Video Section — keep exactly as-is */}
      <section ref={videoSectionRef} className="w-full bg-black py-0">
        <div className="w-full">
          <video
            ref={videoRef}
            loop
            muted
            playsInline
            preload="auto"
            className="w-full h-auto object-cover"
          >
            <source src="/assets/videos/reloop-video.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
      </section>


      {/* Features Section — keep exactly as-is below */}
      <section id="features" className="py-24 relative overflow-hidden">
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold">Precision Marketing</h2>
            <p className="text-lg text-muted-foreground">Stop guessing. Start tracking. Our platform gives you the data you need to grow.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: MapPin,
                title: "Targeted Mapping",
                desc: "Draw your exact delivery zones on an interactive map. Filter by demographics.",
                color: "text-blue-500",
              },
              {
                icon: ShieldCheck,
                title: "GPS Verification",
                desc: "Watch your campaign in real-time. Every flyer drop is GPS verified and logged.",
                color: "text-cyan-400",
              },
              {
                icon: BarChart3,
                title: "QR Analytics",
                desc: "Track engagement with built-in QR codes. Measure ROI instantly.",
                color: "text-purple-500",
              },
              {
                icon: () => (
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                ),
                title: "Vetted Teams",
                desc: "Our contractors are background checked, trained, and rated by you.",
                color: "text-green-500",
              }
            ].map((feature, i) => (
              <div
                key={i}
                className="group p-8 rounded-xl bg-card/40 backdrop-blur-sm border border-white/5 hover:bg-card/60 hover:border-white/10 transition-all duration-300"
              >
                <div className={`w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center mb-6 ${feature.color}`}>
                  {typeof feature.icon === "function" ? <feature.icon /> : <feature.icon className="w-6 h-6" />}
                </div>
                <h3 className="text-xl font-display font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>


      {/* Footer — keep as-is */}
      <footer className="py-12 border-t border-white/10 bg-background/50">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>© 2026 FlyerFi. All rights reserved.</p>
        </div>
      </footer>

    </div>
  );
}
