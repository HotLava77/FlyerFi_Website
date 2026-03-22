import { Link, useLocation } from "wouter";
import { Home, Briefcase, Wallet, User, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { NotificationBell } from "@/components/shared/NotificationBell";

interface ContractorLayoutProps {
  children: React.ReactNode;
}

export default function ContractorLayout({ children }: ContractorLayoutProps) {
  const [location] = useLocation();

  const navItems = [
    { icon: Home, label: "Home", href: "/app" },
    { icon: Briefcase, label: "Jobs", href: "/app/jobs" },
    { icon: Trophy, label: "Ranks", href: "/app/leaderboard" },
    { icon: Wallet, label: "Wallet", href: "/app/wallet" },
    { icon: User, label: "Profile", href: "/app/profile" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center">
      <div className="w-full max-w-[430px] min-h-screen flex flex-col bg-[#0a0e1a] relative shadow-2xl">
        <header className="sticky top-0 z-50 flex items-center justify-between px-6 py-4 bg-background/80 backdrop-blur-md border-b border-white/5">
          <Link href="/app" className="flex items-center gap-2">
            <span className="font-display font-bold text-xl tracking-wider text-white">
              FLYER<span className="text-primary">FI</span>
            </span>
          </Link>
          <NotificationBell />
        </header>

        <main className="flex-1 overflow-y-auto pb-24 px-4 pt-4">
          {children}
        </main>

        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-background/80 backdrop-blur-lg border-t border-white/10 px-6 py-3 z-50">
          <div className="flex justify-between items-center">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/app" && location.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex flex-col items-center gap-1 transition-colors",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                  data-testid={`link-nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className={cn("w-6 h-6", isActive && "glow-triple-blue rounded-full")} />
                  <span className="text-[10px] font-medium uppercase tracking-wider">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
