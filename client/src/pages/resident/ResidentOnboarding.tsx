/**
 * ResidentOnboarding — FlyerFi
 * Shows once on first launch before the 3D map loads.
 * Stored in localStorage key: ff_onboarding_complete
 */
import { useEffect, useState } from "react";

interface Props {
  nearestBusiness?: { name: string; distanceM: number; rewardText: string; dollarValue?: string; coins: number };
  onComplete: () => void;
}

const css = `
@keyframes obFadeIn { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
@keyframes obPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.04)} }
@keyframes obSlide { from{opacity:0;transform:translateX(-12px)} to{opacity:1;transform:translateX(0)} }
.ob-root{position:fixed;inset:0;z-index:1000;background:#07080e;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 24px;font-family:'Inter',system-ui,sans-serif;color:#fff;overflow:hidden}
.ob-bg{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(59,130,246,0.12) 0%,transparent 70%);pointer-events:none}
.ob-logo{font-size:22px;font-weight:900;letter-spacing:3px;color:#fff;margin-bottom:8px;animation:obFadeIn 0.6s ease both}
.ob-logo span{color:#3b82f6}
.ob-tagline{font-size:12px;color:rgba(255,255,255,0.35);letter-spacing:2px;text-transform:uppercase;margin-bottom:48px;animation:obFadeIn 0.6s 0.1s ease both}
.ob-card{width:100%;max-width:360px;background:rgba(11,13,22,0.92);border:0.5px solid rgba(255,255,255,0.12);border-radius:20px;padding:20px;margin-bottom:24px;animation:obFadeIn 0.6s 0.2s ease both;backdrop-filter:blur(18px)}
.ob-card-lbl{font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:2px;color:rgba(255,255,255,0.3);margin-bottom:12px}
.ob-biz-row{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.ob-coin{font-size:26px;font-weight:900;color:#ffb800;line-height:1;flex-shrink:0}
.ob-biz-name{font-size:18px;font-weight:800;color:#fff;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ob-reward-row{display:flex;align-items:center;gap:6px;font-size:13px;color:rgba(255,255,255,0.55);margin-bottom:6px}
.ob-dollar{background:rgba(16,185,129,0.15);color:#10b981;border:0.5px solid rgba(16,185,129,0.35);border-radius:20px;padding:2px 8px;font-size:11px;font-weight:800;flex-shrink:0}
.ob-dist-row{display:flex;align-items:center;gap:6px;font-size:12px;color:rgba(255,255,255,0.35)}
.ob-steps{width:100%;max-width:360px;display:flex;flex-direction:column;gap:14px;margin-bottom:36px;animation:obFadeIn 0.6s 0.35s ease both}
.ob-step{display:flex;align-items:flex-start;gap:12px}
.ob-step-num{width:26px;height:26px;border-radius:50%;background:rgba(59,130,246,0.18);border:0.5px solid rgba(59,130,246,0.4);color:#60a5fa;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:1px}
.ob-step-text{font-size:13px;color:rgba(255,255,255,0.7);line-height:1.5}
.ob-step-text strong{color:#fff;font-weight:700}
.ob-cta{width:100%;max-width:360px;background:linear-gradient(180deg,#3b82f6,#1d4ed8);color:#fff;font-weight:800;font-size:16px;padding:14px;border-radius:14px;border:0.5px solid rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;font-family:inherit;animation:obPulse 2.5s 1s ease-in-out infinite,obFadeIn 0.6s 0.5s ease both;margin-bottom:16px}
.ob-skip{font-size:12px;color:rgba(255,255,255,0.28);background:none;border:none;cursor:pointer;font-family:inherit;animation:obFadeIn 0.6s 0.6s ease both;padding:8px}
.ob-skip:hover{color:rgba(255,255,255,0.5)}
`;

export default function ResidentOnboarding({ nearestBusiness, onComplete }: Props) {
  const [visible, setVisible] = useState(true);

  function handleComplete() {
    localStorage.setItem("ff_onboarding_complete", "1");
    setVisible(false);
    setTimeout(onComplete, 300);
  }

  if (!visible) return null;

  const fmtD = (d: number) => d < 1000 ? `${Math.round(d)}m away` : `${(d / 1000).toFixed(1)}km away`;

  return (
    <div className="ob-root onboarding-screen" data-testid="onboarding-screen">
      <style>{css}</style>
      <div className="ob-bg" />

      <div className="ob-logo">FLYER<span>FI</span></div>
      <div className="ob-tagline">Your neighborhood. Playable.</div>

      {nearestBusiness && (
        <div className="ob-card">
          <div className="ob-card-lbl">Nearest mission</div>
          <div className="ob-biz-row">
            <span className="ob-coin">+{nearestBusiness.coins}</span>
            <span style={{ fontSize: 18, lineHeight: 1 }}>🪙</span>
            <span className="ob-biz-name">{nearestBusiness.name}</span>
          </div>
          <div className="ob-reward-row">
            <span>🎁</span>
            <span>{nearestBusiness.rewardText}</span>
            {nearestBusiness.dollarValue && (
              <span className="ob-dollar">{nearestBusiness.dollarValue}</span>
            )}
          </div>
          <div className="ob-dist-row">
            <span>📍</span>
            <span>{fmtD(nearestBusiness.distanceM)}</span>
          </div>
        </div>
      )}

      {!nearestBusiness && (
        <div className="ob-card">
          <div className="ob-card-lbl">How it works</div>
          <div style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
            Businesses in your neighborhood have placed QR flyers in their locations.
            Find them, scan them, earn real rewards.
          </div>
        </div>
      )}

      <div className="ob-steps">
        <div className="ob-step">
          <div className="ob-step-num">1</div>
          <div className="ob-step-text"><strong>Pick a mission.</strong> The map shows businesses near you with coin rewards.</div>
        </div>
        <div className="ob-step">
          <div className="ob-step-num">2</div>
          <div className="ob-step-text"><strong>Walk there.</strong> Tap Go There for directions. The app knows when you arrive.</div>
        </div>
        <div className="ob-step">
          <div className="ob-step-num">3</div>
          <div className="ob-step-text"><strong>Scan the flyer.</strong> Find the QR code inside. Scan it to claim your real reward.</div>
        </div>
      </div>

      <button className="ob-cta" onClick={handleComplete} data-testid="btn-start-hunting">
        <span>🗺️</span>
        <span>Start Hunting</span>
      </button>
      <button className="ob-skip" onClick={handleComplete} data-testid="btn-skip-intro">Skip intro</button>
    </div>
  );
}
