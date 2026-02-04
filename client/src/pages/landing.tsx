import { motion, Variants } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Map, ShieldCheck, BarChart3, Users } from "lucide-react";
import { Navbar } from "@/components/navbar";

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
      <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/85 to-background z-10" />
          <motion.img
            initial={{ scale: 1.1 }}
            animate={{ y: [0, -20, 0] }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            src="/assets/images/hero-map-bg.png"
            alt="Futuristic City Map"
            className="w-full h-full object-cover opacity-60"
          />
        </div>

        <div className="container relative z-20 px-4 mx-auto text-center">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="max-w-5xl mx-auto space-y-10"
          >
            <motion.div variants={itemVariants} className="inline-block">
              <div className="px-6 py-2 rounded-full border border-secondary/30 bg-secondary/10 backdrop-blur-md glow-triple-cyan">
                <span className="text-secondary font-mono text-sm tracking-wider uppercase flex items-center gap-3 font-bold">
                  <span className="w-2 h-2 rounded-full bg-secondary animate-pulse-glow" />
                  GPS-Verified Distribution
                </span>
              </div>
            </motion.div>

            <motion.h1
              variants={itemVariants}
              className="text-6xl md:text-[4.5rem] font-display font-black leading-tight tracking-tight"
              style={{ letterSpacing: '-0.02em' }}
            >
              <span className="text-white drop-shadow-2xl">Target Real Homes.</span>
              <br />
              <span className="text-gradient-cyan-blue pb-4 block">
                Verify Every Drop.
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto font-light leading-relaxed"
            >
              The first flyer distribution platform with real-time GPS tracking, 
              audience targeting, and verified proof of delivery.
            </motion.p>

            <motion.div
              variants={itemVariants}
              className="flex flex-col md:flex-row items-center justify-center gap-8 pt-10"
            >
              <Link href="/dashboard">
                <Button size="lg" className="h-16 px-10 text-xl btn-primary-glow shine-effect rounded-lg font-bold tracking-wide group">
                  Advertise My Business
                  <ArrowRight className="ml-2 w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/contractor">
                <Button size="lg" variant="outline" className="h-16 px-10 text-xl border-white/20 bg-white/5 hover:bg-white/10 hover:border-secondary/50 hover:text-secondary hover:shadow-[0_0_20px_rgba(6,182,212,0.3)] transition-all rounded-lg font-bold tracking-wide">
                  Become a Contractor
                </Button>
              </Link>
            </motion.div>

            {/* Stats */}
            <motion.div
              variants={itemVariants}
              className="grid grid-cols-2 md:grid-cols-4 gap-8 pt-24 border-t border-white/10 mt-24"
            >
              {[
                { label: "Homes Reached", value: "1.2M+" },
                { label: "Active Contractors", value: "500+" },
                { label: "Campaigns", value: "850+" },
                { label: "Delivery Rate", value: "99.8%" },
              ].map((stat, i) => (
                <div key={i} className="space-y-2 p-4 glass-card rounded-xl">
                  <div className="text-4xl font-display font-bold text-white drop-shadow-md">{stat.value}</div>
                  <div className="text-sm text-secondary font-mono uppercase tracking-widest font-bold">{stat.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 relative overflow-hidden">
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

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-black/20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">How It Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">
            {/* Connector Line */}
            <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-blue-500/20 via-cyan-500/50 to-purple-500/20 z-0" />

            {[
              {
                step: "01",
                title: "Create Campaign",
                desc: "Upload your design, draw your target area on the map, and set your budget."
              },
              {
                step: "02",
                title: "We Distribute",
                desc: "Verified contractors pick up your flyers and deliver them with GPS tracking."
              },
              {
                step: "03",
                title: "Track & Grow",
                desc: "Watch real-time progress and analyze results with detailed heatmaps."
              }
            ].map((item, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center">
                <div className="w-24 h-24 rounded-2xl bg-background border border-white/10 shadow-xl flex items-center justify-center mb-8 relative group">
                  <div className="absolute inset-0 bg-primary/10 rounded-2xl blur-lg group-hover:bg-primary/30 transition-all" />
                  <span className="text-4xl font-display font-bold text-white relative z-10">{item.step}</span>
                </div>
                <h3 className="text-2xl font-bold mb-3 font-display">{item.title}</h3>
                <p className="text-muted-foreground max-w-xs">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-primary/5" />
        <div className="container mx-auto px-4 relative z-10 text-center">
          <h2 className="text-4xl md:text-6xl font-display font-bold mb-8">Ready to dominate your neighborhood?</h2>
          <Link href="/dashboard">
            <Button size="lg" className="h-16 px-12 text-xl bg-gradient-to-r from-primary to-secondary hover:brightness-110 shadow-lg shadow-primary/20 border-0">
              Launch Your First Campaign
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-12 border-t border-white/10 bg-background/50">
        <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
          <p>© 2026 FlyerFi. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
