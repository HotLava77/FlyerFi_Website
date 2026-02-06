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
            src="/assets/images/hero-network-city-v2.png"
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
              className="text-[4.5rem] font-display font-extrabold leading-tight tracking-tight mb-4"
              style={{ letterSpacing: '-0.02em', color: '#fefefd', textShadow: '0 0 15px rgba(255, 255, 255, 0.2)' }}
            >
              Smarter Flyer Marketing.
            </motion.h1>

            <motion.h2
              variants={itemVariants}
              className="text-5xl md:text-7xl font-display font-extrabold mb-8 tracking-tight"
            >
              <span style={{ color: '#eeabf9', textShadow: '0 0 20px rgba(206, 166, 247, 0.4)' }}>GPS-Verified,</span>
              <br />
              <span style={{ color: '#708bfc', textShadow: '0 0 20px rgba(112, 139, 252, 0.4)' }}>Scan-Tracked<span style={{ color: '#708bfc' }}>.</span></span>
            </motion.h2>

            <motion.div 
              variants={itemVariants}
              className="flex flex-wrap items-center justify-center gap-6 md:gap-12 font-medium text-lg md:text-xl"
            >
              <div className="flex items-center gap-3">
                <div className="text-3xl" style={{ color: '#01b0f8' }}>
                  <Map className="w-8 h-8" />
                </div>
                <span>Map your delivery zone</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-3xl" style={{ color: '#4972e6' }}>
                   <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="2" y1="12" x2="22" y2="12"></line>
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                </div>
                <span>See scan rates live</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-3xl" style={{ color: '#25a7da' }}>
                  <Receipt className="w-8 h-8" />
                </div>
                <span>Know the cost before you commit</span>
              </div>
            </motion.div>

            <motion.div
              variants={itemVariants}
              className="flex flex-col items-center justify-center gap-4 pt-8 w-full"
            >
              <Link href="/dashboard">
                <div className="button-container">
                  <div className="corner corner-tl"></div>
                  <div className="corner corner-tr"></div>
                  <div className="corner corner-bl"></div>
                  <div className="corner corner-br"></div>
                  <div className="button-inner-border">
                    <button className="advertise-button">
                      <span className="button-text">Advertise My Business</span>
                    </button>
                  </div>
                </div>
              </Link>
              
              <Link href="/contractor">
                <a className="text-blue-300/70 hover:text-white transition-colors text-sm md:text-base mt-2 flex items-center gap-1 group">
                  Looking to deliver flyers? Become a Contractor <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </Link>
            </motion.div>

            {/* Interactive CamPlanning Mockup */}
            <motion.div
              variants={itemVariants}
              className="w-full max-w-5xl mt-16 relative"
            >
              <div className="relative z-10 glass-card rounded-2xl overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(37,99,235,0.2)]">
                {/* Header */}
                <div className="h-12 border-b border-white/5 bg-black/40 px-6 flex items-center gap-3">
                  <div className="w-6 h-6 rounded bg-primary/20 flex items-center justify-center">
                    <Map className="w-4 h-4 text-primary" />
                  </div>
                  <span className="font-display font-semibold text-white tracking-wide">CamPlanning</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 h-[450px]">
                  {/* Left Panel */}
                  <div className="bg-black/20 border-r border-white/5 p-6 flex flex-col gap-6">
                    <div className="flex-1 bg-white/5 rounded-xl border border-white/5 relative group overflow-hidden flex items-center justify-center p-8">
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent opacity-50" />
                      <img 
                        src="/assets/images/flyer-placeholder.png" 
                        alt="Flyer Preview" 
                        className="w-full h-auto rounded shadow-2xl transform group-hover:scale-105 transition-transform duration-500" 
                      />
                      <div className="absolute top-4 left-4 right-4 h-1 bg-white/10 rounded-full overflow-hidden">
                        <div className="w-1/3 h-full bg-primary" />
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-lg border border-white/5">
                      <div className="w-8 h-8 rounded bg-blue-500/20 flex items-center justify-center">
                        <Upload className="w-4 h-4 text-blue-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">exampleflyer.png</p>
                        <p className="text-xs text-muted-foreground">2.4 MB</p>
                      </div>
                    </div>

                    <Button variant="outline" className="w-full border-white/10 bg-white/5 hover:bg-white/10 text-white h-12">
                      Upload Flyer
                    </Button>
                  </div>

                  {/* Right Panel - Map */}
                  <div className="lg:col-span-2 relative bg-black/40 overflow-hidden">
                     {/* Map Background Image simulation */}
                     <div className="absolute inset-0 opacity-60">
                        <img src="/assets/images/hero-map-bg.png" className="w-full h-full object-cover grayscale brightness-50" alt="" />
                     </div>
                     
                     {/* Overlay Grid */}
                     <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-20" />
                     
                     {/* Polygon Overlay */}
                     <svg className="absolute inset-0 w-full h-full" style={{ filter: 'drop-shadow(0 0 10px #06b6d4)' }}>
                        <polygon 
                           points="150,100 450,80 550,250 350,350 180,280" 
                           fill="rgba(6, 182, 212, 0.1)" 
                           stroke="#06b6d4" 
                           strokeWidth="4"
                           style={{ filter: 'drop-shadow(0 0 10px #06b6d4) drop-shadow(0 0 20px #06b6d4) drop-shadow(0 0 30px #06b6d4)' }}
                           className="animate-pulse"
                        />
                        {/* Waypoints */}
                        <circle cx="150" cy="100" r="6" fill="#FCD34D" className="animate-map-pulse" style={{ filter: 'drop-shadow(0 0 15px #FCD34D)', animationDelay: '0s' }} />
                        <circle cx="450" cy="80" r="6" fill="#FCD34D" className="animate-map-pulse" style={{ filter: 'drop-shadow(0 0 15px #FCD34D)', animationDelay: '0.2s' }} />
                        <circle cx="550" cy="250" r="6" fill="#FCD34D" className="animate-map-pulse" style={{ filter: 'drop-shadow(0 0 15px #FCD34D)', animationDelay: '0.4s' }} />
                        <circle cx="350" cy="350" r="6" fill="#FCD34D" className="animate-map-pulse" style={{ filter: 'drop-shadow(0 0 15px #FCD34D)', animationDelay: '0.6s' }} />
                        <circle cx="180" cy="280" r="6" fill="#00D4FF" className="animate-pulse" style={{ filter: 'drop-shadow(0 0 15px #00D4FF)' }} />
                     </svg>

                     {/* Stats Overlay */}
                     <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/90 via-black/60 to-transparent border-t border-white/5 backdrop-blur-sm">
                        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                           <div className="flex items-center gap-8">
                              <div>
                                 <p className="flex items-center gap-2 text-xs text-blue-300/70 font-medium uppercase tracking-wider mb-1">
                                    <Home className="w-3 h-3" /> Estimated Homes
                                 </p>
                                 <p className="text-2xl font-display font-bold text-white">3,100</p>
                              </div>
                              <div>
                                 <p className="flex items-center gap-2 text-xs text-blue-300/70 font-medium uppercase tracking-wider mb-1">
                                    <Layers className="w-3 h-3" /> Flyer Quantity
                                 </p>
                                 <p className="text-2xl font-display font-bold text-white">3,250</p>
                              </div>
                              <div>
                                 <p className="flex items-center gap-2 text-xs text-blue-300/70 font-medium uppercase tracking-wider mb-1">
                                    <DollarSign className="w-3 h-3" /> Estimated Total
                                 </p>
                                 <p className="text-2xl font-display font-bold text-secondary glow-triple-cyan">$1,500</p>
                              </div>
                           </div>
                           
                           <Button className="h-12 px-8 bg-gradient-to-r from-primary to-blue-600 hover:brightness-110 shadow-[0_0_20px_rgba(37,99,235,0.4)] border border-white/10 rounded-lg font-bold tracking-wide">
                              Start Campaign
                           </Button>
                        </div>
                     </div>
                  </div>
                </div>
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
