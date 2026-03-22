import { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

interface HeroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  fullWidth?: boolean;
  containerClassName?: string;
  padding?: string;
  fontSize?: string;
}

export function HeroButton({
  children,
  fullWidth = false,
  containerClassName,
  className,
  style,
  disabled,
  padding = "12px 32px",
  fontSize = "15px",
  ...props
}: HeroButtonProps) {
  return (
    <div
      className={cn("button-container", containerClassName)}
      style={fullWidth ? { display: "block", width: "100%" } : undefined}
    >
      <div className="corner corner-tl" />
      <div className="corner corner-tr" />
      <div className="corner corner-bl" />
      <div className="corner corner-br" />
      <div className="button-inner-border">
        <button
          className={cn(
            "advertise-button flex items-center justify-center gap-2",
            fullWidth && "w-full",
            disabled && "opacity-50 cursor-not-allowed",
            className
          )}
          disabled={disabled}
          style={{
            padding,
            fontSize,
            fontStyle: "italic",
            fontWeight: 500,
            color: "#ffffff",
            letterSpacing: "0.5px",
            textShadow:
              "0 0 10px rgba(255,255,255,0.5), 0 0 20px rgba(100,200,255,0.3)",
            ...style,
          }}
          {...props}
        >
          {children}
        </button>
      </div>
    </div>
  );
}
