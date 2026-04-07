import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const GLOW_BUTTON_CSS = `
  .gb-container { position: relative; display: inline-block; }
  .gb-container.gb-full { display: block; width: 100%; }
  .gb-corner { position: absolute; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.5); box-shadow: 0 0 12px rgba(120,80,255,0.35); }
  .gb-corner.tl { top: -6px; left: -6px; border-right: none; border-bottom: none; }
  .gb-corner.tr { top: -6px; right: -6px; border-left: none; border-bottom: none; }
  .gb-corner.bl { bottom: -6px; left: -6px; border-right: none; border-top: none; }
  .gb-corner.br { bottom: -6px; right: -6px; border-left: none; border-top: none; }
  .gb-border { border-radius: 16px; padding: 3px; background: linear-gradient(135deg, rgba(255,255,255,0.3), rgba(120,80,255,0.4), rgba(255,50,180,0.3)); }
  .gb-btn {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    background: linear-gradient(135deg, #1a0533, #0d1a4a, #0a0e1a);
    border-radius: 14px; border: none; cursor: pointer;
    font-weight: 800; font-style: italic; letter-spacing: 0.04em;
    color: #ffffff;
    text-shadow: 0 0 10px rgba(255,255,255,0.5), 0 0 20px rgba(100,200,255,0.3);
    animation: gb-glow 3s ease-in-out infinite;
    width: 100%; font-family: inherit;
    transition: opacity 0.2s;
  }
  .gb-btn:disabled { opacity: 0.5; cursor: not-allowed; animation: none; }
  @keyframes gb-glow {
    0%   { box-shadow: 0 0 12px rgba(99,102,241,0.35); }
    50%  { box-shadow: 0 0 24px rgba(236,72,153,0.5); }
    100% { box-shadow: 0 0 12px rgba(99,102,241,0.35); }
  }
`;

interface GlowButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  fullWidth?: boolean;
  padding?: string;
  fontSize?: string;
}

export function GlowButton({
  children,
  fullWidth = false,
  padding = "12px 32px",
  fontSize = "1rem",
  disabled,
  className,
  style,
  ...props
}: GlowButtonProps) {
  useEffect(() => {
    if (document.getElementById("glow-button-styles")) return;
    const el = document.createElement("style");
    el.id = "glow-button-styles";
    el.textContent = GLOW_BUTTON_CSS;
    document.head.appendChild(el);
  }, []);

  return (
    <div className={cn("gb-container", fullWidth && "gb-full")}>
      <span className="gb-corner tl" />
      <span className="gb-corner tr" />
      <span className="gb-corner bl" />
      <span className="gb-corner br" />
      <div className="gb-border">
        <button
          className={cn("gb-btn", className)}
          disabled={disabled}
          style={{ padding, fontSize, ...style }}
          {...props}
        >
          {children}
        </button>
      </div>
    </div>
  );
}
