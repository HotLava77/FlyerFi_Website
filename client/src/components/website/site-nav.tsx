import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Become a FlyGuy/FlyGirl", href: "/become-a-contractor" },
  { label: "Join the Hunt", href: "/hunt" },
];

export function SiteNav() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[min(1240px,calc(100%-24px))]">
      <nav
        className="flex items-center justify-between gap-4 rounded-[80px] bg-[rgba(16,24,45,0.89)] backdrop-blur-[122px] px-6 py-2.5 border border-white/5"
        data-testid="nav-website"
      >
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center shrink-0" data-testid="link-nav-logo">
            <span className="relative block h-[36px] w-[137px]">
              <img src="/assets/figma/nav-imgGroup.svg" alt="" className="absolute left-[2.78%] right-[19.65%] top-0 bottom-0" />
              <img src="/assets/figma/nav-imgGroup1.svg" alt="FlyerFi" className="absolute inset-x-0 top-[15.39%] bottom-0" />
            </span>
          </Link>
          <div className="hidden lg:flex items-center gap-2">
            {navLinks.map((l) => {
              const active = location === l.href;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center justify-center p-3 text-[17px] font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap ${
                    active ? "border-b-2 border-[#3b82f6]" : "rounded-[60px]"
                  }`}
                  data-testid={`link-nav-${l.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                >
                  {l.label}
                </Link>
              );
            })}
          </div>
        </div>
        <div className="hidden lg:flex items-center gap-4">
          <Link
            href="/login"
            className="p-2.5 rounded-[60px] font-mono font-bold text-[18px] text-white whitespace-nowrap hover:text-[#3b82f6] transition-colors"
            data-testid="link-nav-login"
          >
            Login/Signup
          </Link>
          <Link
            href="/register"
            className="px-3.5 py-2.5 rounded-[16px] font-mono font-bold text-[18px] text-white whitespace-nowrap bg-gradient-to-b from-[#3b82f6] to-[#0042ae] hover:brightness-110 transition"
            data-testid="link-nav-start-campaign"
          >
            Start Campaign
          </Link>
        </div>
        <button
          className="lg:hidden text-white p-2"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
          aria-expanded={open}
          aria-controls="mobile-nav-menu"
          data-testid="button-nav-menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>
      {open && (
        <div id="mobile-nav-menu" className="lg:hidden mt-2 rounded-3xl bg-[rgba(16,24,45,0.97)] backdrop-blur-xl border border-white/5 p-4 flex flex-col gap-1">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="p-3 text-white/80 hover:text-white text-[16px] font-medium"
              data-testid={`link-mobilenav-${l.label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/login" onClick={() => setOpen(false)} className="p-3 font-mono font-bold text-white" data-testid="link-mobilenav-login">
            Login/Signup
          </Link>
          <Link
            href="/register"
            onClick={() => setOpen(false)}
            className="p-3 rounded-2xl text-center font-mono font-bold text-white bg-gradient-to-b from-[#3b82f6] to-[#0042ae]"
            data-testid="link-mobilenav-start-campaign"
          >
            Start Campaign
          </Link>
        </div>
      )}
    </header>
  );
}
