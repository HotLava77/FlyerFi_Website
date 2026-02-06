import { motion, Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Map, BarChart3, Receipt, Upload, Play, Home, Layers, DollarSign, ShieldCheck, Users } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";

export default function LandingPage() {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: 30, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: 0.6,
        ease: "easeOut",
      },
    },
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden font-sans">
      <Navbar />

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center pt-20 overflow-hidden hero-no-overlay">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/80 to-background z-10 hidden" />
          <motion.img
            initial={{ scale: 1.1 }}
            animate={{ scale: 1.15 }}
            transition={{ duration: 20, repeat: Infinity, repeatType: "reverse", ease: "linear" }}
            src="/assets/images/hero-network-city.jpg"
            alt="Futuristic City Network"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="container relative z-20 px-4 mx-auto text-center flex flex-col items-center">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-5xl mx-auto space-y-8 flex flex-col items-center"
          >
            <motion.h1
              variants={itemVariants}
              className="text-[4.5rem] font-display font-black leading-tight tracking-tight mb-4"
              style={{ letterSpacing: '-0.02em' }}
            >
              <span className="text-white drop-shadow-2xl block">Smarter Flyer Marketing.</span>
              <span className="text-gradient-cyan-blue block mt-2">GPS-Verified. Scan-Tracked.</span>
            </motion.h1>

            <motion.div 
              variants={itemVariants}
              className="flex flex-wrap items-center justify-center gap-6 md:gap-12 text-blue-200/80 font-medium text-lg md:text-xl"
            >
              <div className="flex items-center gap-3">
                <Map className="w-6 h-6 text-secondary glow-triple-cyan" />
                <span>Map your delivery zone.</span>
              </div>
              <div className="flex items-center gap-3">
                <BarChart3 className="w-6 h-6 text-primary glow-triple-blue" />
                <span>See scan rates live.</span>
              </div>
              <div className="flex items-center gap-3">
                <Receipt className="w-6 h-6 text-purple-500 glow-triple-blue" />
                <span>Know the cost before you commit.</span>
              </div>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="flex flex-col items-center justify-center gap-4 pt-8 w-full"
            >
              <Link href="/dashboard">
                <button
                  className="
                    advertise-button-exact
                    font-mono font-bold
                    text-white text-2xl tracking-wide
                    px-14 py-5
                    cursor-pointer
                  "
                >
                  Advertise My Business
                </button>
              </Link>
              
              <Link href="/contractor">
                <a className="text-blue-300/70 hover:text-white transition-colors text-sm md:text-base mt-2 flex items-center gap-1 group">
                  Looking to deliver flyers? Become a Contractor <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </Link>
            </motion.div>

            {/* Video Feature */}
            <motion.div
              variants={itemVariants}
              className="w-full max-w-5xl mt-16 relative"
            >
              <div className="relative z-10 glass-card rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(37,99,235,0.2)]">
                <video 
                  src="/assets/videos/hero-foreground.mp4" 
                  controls 
                  className="w-full h-auto aspect-video object-cover"
                />
              </div>
              
              {/* Glow behind the card */}
              <div className="absolute -inset-4 bg-primary/20 rounded-[2rem] blur-3xl -z-10 opacity-30 animate-pulse" />
            </motion.div>

          </motion.div>
        </div>
      </section>

      {/* Features Section - Keep existing but update spacing if needed */}
      <section id="features" className="py-24 relative overflow-hidden">
        {/* ... (Keeping existing content for now as focus was on Hero) ... */}
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-20 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold">Precision Marketing</h2>
            <p className="text-lg text-muted-foreground">Stop guessing. Start tracking. Our platform gives you the data you need to grow.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Map,
                title: "Targeted Mapping",
                desc: "Draw your exact delivery zones on an interactive map. Filter by demographics.",
                color: "text-blue-500",
                border: "group-hover:neon-border-blue"
              },
              {
                icon: ShieldCheck,
                title: "GPS Verification",
                desc: "Watch your campaign in real-time. Every flyer drop is GPS verified and logged.",
                color: "text-cyan-400",
                border: "group-hover:neon-border-cyan"
              },
              {
                icon: BarChart3,
                title: "QR Analytics",
                desc: "Track engagement with built-in QR codes. Measure ROI instantly.",
                color: "text-purple-500",
                border: "group-hover:border-purple-500/50"
              },
              {
                icon: Users,
                title: "Vetted Teams",
                desc: "Our contractors are background checked, trained, and rated by you.",
                color: "text-green-500",
                border: "group-hover:border-green-500/50"
              }
            ].map((feature, i) => (
              <div
                key={i}
                className={`group p-8 rounded-xl bg-card/40 backdrop-blur-sm border border-white/5 hover:bg-card/60 transition-all duration-300 ${feature.border}`}
              >
                <div className={`w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center mb-6 ${feature.color}`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-display font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer (Simplified) */}
      <footer className="py-12 border-t border-white/10 bg-background/50">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>© 2026 FlyerFi. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
