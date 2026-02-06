import { motion, Variants, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Map, BarChart3, Receipt, Upload, Play, Home, Layers, DollarSign, ShieldCheck, Users } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { cn } from "@/lib/utils";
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
      <section className="relative min-h-screen flex flex-col items-center justify-center pt-20 pb-32 overflow-hidden hero-no-overlay">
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
            className="max-w-5xl mx-auto space-y-8 flex flex-col items-center mt-0 md:mt-[-150px]"
          >
            <motion.h1
              variants={itemVariants}
              className="text-5xl md:text-[4.5rem] font-display font-extrabold leading-tight tracking-tight mb-4"
              style={{ letterSpacing: '-0.02em', color: '#fefefd', textShadow: '0 0 15px rgba(255, 255, 255, 0.2)' }}
            >
              Smarter Flyer Marketing.
            </motion.h1>

            <motion.h2
              variants={itemVariants}
              className="text-3xl md:text-7xl font-display font-extrabold mb-8 tracking-tight"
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
              
            </motion.div>
          </motion.div>

          {/* Moved outside the main container to separate it visually */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1, duration: 1 }}
            className="absolute bottom-2 left-0 right-0 flex justify-center z-30"
          >
              <Link href="/contractor">
                <a 
                  className="hover:text-white transition-colors text-sm md:text-base mt-2 flex items-center gap-1 group font-medium"
                  style={{ color: '#fefefd', textShadow: '0 0 15px rgba(255, 255, 255, 0.2)' }}
                >
                  Looking to deliver flyers? Become a Contractor <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </a>
              </Link>
          </motion.div>
        </div>
      </section>

      {/* Reloop Video Section */}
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
