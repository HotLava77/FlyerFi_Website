import { Link } from "wouter";
import { Navbar } from "@/components/navbar";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      {/* HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center px-6 py-20">
        {/* Content Container */}
        <div className="relative z-10 max-w-6xl mx-auto text-center">
          
          {/* Main Title */}
          <h1 className="hero-title mb-6">
            Smarter Flyer Marketing.
            <br />
            <span className="text-gradient-cyan">
              GPS-Verified. Scan-Tracked.
            </span>
          </h1>

          {/* Feature Icons Row */}
          <div className="flex flex-wrap items-center justify-center gap-8 mb-12 text-base md:text-lg">
            <div className="flex items-center gap-3">
              <span className="feature-icon text-3xl">📍</span>
              <span className="text-white-glow">Map your delivery zone.</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="feature-icon text-3xl">📊</span>
              <span className="text-white-glow">See scan rates live.</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="feature-icon text-3xl">🔗</span>
              <span className="text-white-glow">Know the cost before you commit.</span>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-8">
            <Link href="/dashboard">
              <button className="btn-primary-glow cursor-pointer">
                Advertise My Business
              </button>
            </Link>
            <Link href="/contractor">
              <button className="btn-secondary-glow cursor-pointer">
                Become a Contractor
              </button>
            </Link>
          </div>

          {/* Contractor Link */}
          <p className="text-white-glow">
            Looking to deliver flyers?{' '}
            <Link href="/contractor">
              <a className="text-cyan-intense hover:underline cursor-pointer">
                Become a Contractor
              </a>
            </Link>
          </p>
        </div>
      </section>

      {/* CAMPAIGN PLANNING SECTION */}
      <section className="relative px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8 items-start">
            
            {/* Left: Campaign Form Card */}
            <div className="glass-card">
              <h3 className="text-2xl font-display font-bold mb-6 flex items-center gap-3">
                <span className="icon-glow-cyan">✈️</span>
                CamPlanning
              </h3>

              {/* File Upload */}
              <div className="bg-slate-900/60 border-2 border-dashed border-cyan-500/30 rounded-lg p-8 text-center mb-6 hover:border-cyan-500/60 transition-colors cursor-pointer">
                <div className="text-6xl mb-4">📄</div>
                <p className="text-white-glow mb-2">Upload Flyer</p>
                <p className="text-sm text-slate-400">exampleflyer.png</p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="icon-glow-blue text-3xl mb-2">🏘️</div>
                  <div className="text-sm text-slate-400 mb-1">ESTIMATED<br/>HOMES</div>
                  <div className="stat-number">3,100</div>
                </div>
                <div className="text-center">
                  <div className="icon-glow-cyan text-3xl mb-2">📄</div>
                  <div className="text-sm text-slate-400 mb-1">FLYER<br/>QUANTITY</div>
                  <div className="stat-number">3,250</div>
                </div>
                <div className="text-center">
                  <div className="icon-glow-blue text-3xl mb-2">💵</div>
                  <div className="text-sm text-slate-400 mb-1">ESTIMATED<br/>TOTAL</div>
                  <div className="stat-number text-cyan-intense">$1,500</div>
                </div>
              </div>

              {/* Start Button */}
              <button className="btn-campaign-start w-full mt-8 cursor-pointer">
                Start Campaign
              </button>
            </div>

            {/* Right: Map Visualization */}
            <div className="map-container">
              <h3 className="text-xl font-display font-bold mb-4 text-white-glow">
                Delivery Area
              </h3>
              
              {/* Map SVG */}
              <div className="relative bg-slate-900/80 rounded-lg aspect-video overflow-hidden">
                <svg 
                  viewBox="0 0 600 400" 
                  className="w-full h-full"
                  style={{ filter: 'drop-shadow(0 0 20px rgba(0, 212, 255, 0.3))' }}
                >
                  {/* Delivery Area Polygon */}
                  <polygon 
                    points="100,100 500,100 500,300 100,300" 
                    className="map-polygon-glow"
                  />
                  
                  {/* Corner Markers */}
                  <circle cx="100" cy="100" r="6" className="map-marker-cyan" />
                  <circle cx="500" cy="100" r="6" className="map-marker-cyan" />
                  <circle cx="500" cy="300" r="6" className="map-marker-cyan" />
                  <circle cx="100" cy="300" r="6" className="map-marker-cyan" />
                  
                  {/* Waypoint Markers (Yellow) */}
                  <circle cx="200" cy="150" r="8" className="map-marker-yellow" />
                  <circle cx="350" cy="180" r="8" className="map-marker-yellow" />
                  <circle cx="450" cy="250" r="8" className="map-marker-yellow" />
                  
                  {/* Center Point */}
                  <circle cx="300" cy="200" r="10" className="map-marker-cyan animate-glow-pulse" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section className="relative px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <h2 className="hero-title text-center mb-16">
            Precision Marketing
          </h2>

          <div className="grid md:grid-cols-4 gap-6">
            {/* Feature Card 1 */}
            <div className="glass-card text-center">
              <div className="icon-glow-blue text-5xl mb-4">🗺️</div>
              <h3 className="text-xl font-display font-bold mb-3">Targeted Mapping</h3>
              <p className="text-slate-400 text-sm">
                Draw your exact delivery zones on an interactive map. Filter by demographics.
              </p>
            </div>

            {/* Feature Card 2 */}
            <div className="glass-card text-center">
              <div className="icon-glow-cyan text-5xl mb-4">🛡️</div>
              <h3 className="text-xl font-display font-bold mb-3">GPS Verification</h3>
              <p className="text-slate-400 text-sm">
                Watch your campaign in real-time. Every flyer drop is GPS verified and logged.
              </p>
            </div>

            {/* Feature Card 3 */}
            <div className="glass-card text-center">
              <div className="text-purple-glow text-5xl mb-4">📊</div>
              <h3 className="text-xl font-display font-bold mb-3">QR Analytics</h3>
              <p className="text-slate-400 text-sm">
                Track engagement with built-in QR codes. Measure ROI instantly.
              </p>
            </div>

            {/* Feature Card 4 */}
            <div className="glass-card text-center">
              <div className="icon-glow-blue text-5xl mb-4">👥</div>
              <h3 className="text-xl font-display font-bold mb-3">Vetted Teams</h3>
              <p className="text-slate-400 text-sm">
                Our contractors are background checked, trained, and rated by you.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
