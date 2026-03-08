import { motion, Variants, useInView } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, Map, BarChart3, Receipt, Upload, Play, Home, Layers, DollarSign, ShieldCheck, Users, Check, X, MapPin } from "lucide-react";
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
              <Link href="/become-a-contractor"
                  className="hover:text-white transition-colors text-sm md:text-base mt-2 flex items-center gap-1 group font-medium"
                  style={{ color: '#fefefd', textShadow: '0 0 15px rgba(255, 255, 255, 0.2)' }}
                >
                  Looking to deliver flyers? Become a Contractor <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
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

      {/* How It Works Section */}
      <section className="py-24 relative overflow-hidden bg-background/80">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold">How It Works</h2>
            <p className="text-lg text-muted-foreground">Three simple steps to smarter flyer marketing</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                step: "01",
                title: "Draw Your Area",
                desc: "Use our interactive map to draw your exact delivery zone. Get an instant price based on home density.",
                color: "#01b0f8",
              },
              {
                step: "02",
                title: "We Handle Delivery",
                desc: "A verified contractor GPS-tracks every single flyer delivery in real-time. No guesswork.",
                color: "#4972e6",
              },
              {
                step: "03",
                title: "See Proof + Results",
                desc: "Receive a GPS proof report, track QR scan analytics, and capture SMS leads — all from your dashboard.",
                color: "#25a7da",
              },
            ].map((item, i) => (
              <div key={i} className="relative p-8 rounded-xl bg-card/40 backdrop-blur-sm border border-white/5 text-center group hover:bg-card/60 transition-all">
                <div className="text-6xl font-extrabold mb-4 opacity-20" style={{ color: item.color }}>{item.step}</div>
                <h3 className="text-xl font-display font-semibold mb-3">{item.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VS Competitors Table */}
      <section className="py-24 relative overflow-hidden">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold">Why Flyify?</h2>
            <p className="text-lg text-muted-foreground">See how we compare to traditional methods</p>
          </div>

          <div className="max-w-5xl mx-auto overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="comparison-table">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="py-4 px-4 text-muted-foreground font-medium">Feature</th>
                  <th className="py-4 px-4 text-center font-bold" style={{ color: '#708bfc' }}>Flyify</th>
                  <th className="py-4 px-4 text-center text-muted-foreground font-medium">USPS EDDM</th>
                  <th className="py-4 px-4 text-center text-muted-foreground font-medium">Valpak</th>
                  <th className="py-4 px-4 text-center text-muted-foreground font-medium hidden md:table-cell">Generic</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["GPS Proof of Delivery", true, false, false, false],
                  ["QR Scan Analytics", true, false, false, false],
                  ["SMS/MMS Follow-Up", true, false, false, false],
                  ["Custom Delivery Area", true, "Limited", false, "Limited"],
                  ["Instant Price Calculator", true, false, false, false],
                  ["Real-Time Dashboard", true, false, false, false],
                  ["Recurring Campaigns", true, "Manual", "Manual", false],
                ].map(([feature, ...vals], i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02]">
                    <td className="py-3 px-4 text-sm font-medium">{feature as string}</td>
                    {(vals as (boolean | string)[]).map((val, j) => (
                      <td key={j} className={`py-3 px-4 text-center ${j >= 3 ? "hidden md:table-cell" : ""}`}>
                        {val === true ? (
                          <Check className="w-5 h-5 mx-auto" style={{ color: '#708bfc' }} />
                        ) : val === false ? (
                          <X className="w-5 h-5 mx-auto text-white/20" />
                        ) : (
                          <span className="text-xs text-muted-foreground">{val}</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Coverage Area */}
      <section className="py-24 relative overflow-hidden bg-background/80">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-12 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold">Coverage Area</h2>
            <p className="text-lg text-muted-foreground">Launching in Tampa Bay, FL — expanding soon</p>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="flex flex-wrap justify-center gap-3 mb-8">
              {["Tampa", "Riverview", "Brandon", "Lithia", "Wimauma", "Gibsonton"].map((city) => (
                <div key={city} className="flex items-center gap-2 px-4 py-2 rounded-full bg-card/40 backdrop-blur-sm border border-white/10">
                  <MapPin className="w-4 h-4" style={{ color: '#708bfc' }} />
                  <span className="text-sm font-medium">{city}</span>
                </div>
              ))}
            </div>
            <div className="rounded-xl overflow-hidden border border-white/10 h-[300px] bg-card/20 flex items-center justify-center">
              <div className="text-center text-muted-foreground">
                <MapPin className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm">Tampa Bay Service Area</p>
                <p className="text-xs mt-1 opacity-60">Interactive map available in dashboard</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual CTA Section */}
      <section className="py-0 relative overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-2">
          <div className="p-12 md:p-16 flex flex-col justify-center items-center text-center" style={{ background: 'linear-gradient(135deg, #1a1f3a 0%, #0f1328 100%)' }}>
            <h3 className="text-2xl md:text-3xl font-display font-bold mb-4">For Local Businesses</h3>
            <p className="text-muted-foreground mb-6 max-w-md">Get GPS-verified flyer delivery with real-time tracking and QR analytics.</p>
            <Link href="/register">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-6 text-lg" data-testid="button-start-campaign">
                Start Your First Campaign <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
          <div className="p-12 md:p-16 flex flex-col justify-center items-center text-center" style={{ background: 'linear-gradient(135deg, #0f1328 0%, #0a0e1f 100%)' }}>
            <h3 className="text-2xl md:text-3xl font-display font-bold mb-4">For Contractors</h3>
            <p className="text-muted-foreground mb-2 max-w-md">Set your schedule. Get paid per campaign.</p>
            <p className="text-sm text-muted-foreground mb-6">Earn $40–$120 per delivery</p>
            <Link href="/become-a-contractor">
              <Button variant="outline" className="border-white/20 hover:bg-white/10 px-8 py-6 text-lg" data-testid="button-earn-delivering">
                Earn Money Delivering <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 border-t border-white/10 bg-background/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-6 text-sm text-muted-foreground">
              <Link href="/how-it-works" className="hover:text-white transition-colors">How It Works</Link>
              <Link href="/become-a-contractor" className="hover:text-white transition-colors">Become a Contractor</Link>
              <Link href="/login" className="hover:text-white transition-colors">Login</Link>
            </div>
            <p className="text-muted-foreground text-sm">© 2025 Flyify LLC · Tampa, FL</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
