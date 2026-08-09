import { Link } from "wouter";

export function SiteFooter() {
  return (
    <footer className="relative w-full bg-[#070a1a] pt-20 overflow-hidden" data-testid="footer-website">
      <div className="max-w-[1240px] mx-auto px-6">
        <div className="flex flex-col md:flex-row gap-10 md:gap-8 items-start justify-between">
          {/* Features */}
          <div className="flex flex-col gap-4">
            <p className="capitalize font-bold text-[24px] text-white">Features</p>
            <div className="flex flex-col gap-4">
              <Link href="/how-it-works" className="text-[16px] font-medium text-[#c8d1d2] hover:text-white transition-colors" data-testid="link-footer-how-it-works">
                How It Works
              </Link>
              <Link href="/register" className="text-[16px] font-medium text-[#c8d1d2] hover:text-white transition-colors" data-testid="link-footer-start-campaign">
                Start Campaign
              </Link>
            </div>
          </div>
          <div className="hidden md:block self-stretch w-px bg-white/10" />
          {/* Legal */}
          <div className="flex flex-col gap-4">
            <p className="capitalize font-bold text-[24px] text-white">Legal</p>
            <Link href="/privacy" className="text-[16px] font-medium text-[#c8d1d2] hover:text-white transition-colors" data-testid="link-footer-privacy">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-[16px] font-medium text-[#c8d1d2] hover:text-white transition-colors" data-testid="link-footer-terms">
              Terms &amp; Conditions
            </Link>
          </div>
          <div className="hidden md:block self-stretch w-px bg-white/10" />
          {/* Contractor */}
          <div className="flex flex-col gap-4">
            <p className="capitalize font-bold text-[24px] text-white">Contractor</p>
            <Link href="/become-a-contractor" className="text-[16px] font-medium text-[#c8d1d2] hover:text-white transition-colors" data-testid="link-footer-join-fly-network">
              Join the Fly Network
            </Link>
          </div>
          <div className="hidden md:block self-stretch w-px bg-white/10" />
          {/* Social */}
          <div className="flex flex-col gap-4">
            <p className="capitalize font-bold text-[24px] text-white">Social Media</p>
            <div className="flex gap-4 items-center">
              {[
                ["frame5513-imgGroup.svg", "Facebook"],
                ["frame5513-imgGroup1.svg", "Instagram"],
                ["frame5513-imgFi2175193.svg", "X"],
              ].map(([src, label]) => (
                // Social profiles not yet available — decorative badges until URLs exist
                <span
                  key={label}
                  aria-label={label}
                  className="border border-[#3b82f6] rounded-full p-[9px] inline-flex"
                  data-testid={`badge-footer-social-${label.toLowerCase()}`}
                >
                  <img src={`/assets/figma/${src}`} alt="" className="w-[18px] h-[18px]" />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Giant wordmark */}
      <div className="mt-16 w-full">
        <img src="/assets/figma/footer-wordmark.svg" alt="FlyerFi" className="w-full h-auto block opacity-90" />
      </div>
    </footer>
  );
}
