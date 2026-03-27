import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Map, 
  Users, 
  CheckSquare, 
  Wallet,
  LogOut,
  ShieldCheck,
  BarChart3,
  Search,
  Trophy,
  ScanLine,
  Store,
  Gift,
  Zap
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { NotificationBell } from "@/components/shared/NotificationBell";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [location] = useLocation();
  const { logout } = useAuth();

  const links = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "Campaigns", href: "/admin/campaigns", icon: Map },
    { name: "Contractors", href: "/admin/contractors", icon: Users },
    { name: "Proof Review", href: "/admin/proof-review", icon: CheckSquare },
    { name: "Withdrawals", href: "/admin/withdrawals", icon: Wallet },
    { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { name: "Search", href: "/admin/campaigns/search", icon: Search },
    { name: "Gamification", href: "/admin/gamification", icon: Trophy },
    { name: "Scan Platform", href: "/admin/scan", icon: ScanLine, section: true },
    { name: "Locations & QR", href: "/admin/scan/businesses", icon: Store },
    { name: "Residents", href: "/admin/scan/residents", icon: Users },
    { name: "Rewards", href: "/admin/scan/rewards", icon: Gift },
    { name: "Surprise Events", href: "/admin/scan/events", icon: Zap },
  ];

  return (
    <div className="flex min-h-screen bg-background font-sans">
      <div className="w-64 bg-card/50 backdrop-blur-sm border-r border-white/5 flex flex-col sticky top-0 h-screen">
        <div className="p-6 border-b border-white/5">
          <Link href="/admin" className="flex flex-col gap-1 group" data-testid="link-admin-home">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center border border-primary/50">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <span className="font-display font-bold text-xl tracking-wider text-white">
                FLYER<span className="text-primary">FI</span> <span className="text-primary text-xs ml-1">ADMIN</span>
              </span>
            </div>
            <Badge variant="outline" className="w-fit text-[10px] py-0 border-primary/30 text-primary uppercase tracking-widest">
              Administrator
            </Badge>
          </Link>
        </div>

        <div className="flex-1 py-6 px-4 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const isActive = location === link.href;
            if ((link as { section?: boolean }).section) {
              return (
                <div key={link.href}>
                  <div className="pt-3 pb-1 px-2">
                    <p className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">Scan Platform</p>
                  </div>
                  <Link
                    href={link.href}
                    data-testid={`link-nav-${link.name.toLowerCase().replace(/\s+/g, '-')}`}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                      isActive
                        ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(37,99,235,0.1)]"
                        : "text-muted-foreground hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <link.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                    {link.name}
                  </Link>
                </div>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                data-testid={`link-nav-${link.name.toLowerCase().replace(/\s+/g, '-')}`}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(37,99,235,0.1)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                )}
              >
                <link.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                {link.name}
              </Link>
            );
          })}
        </div>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={() => logout.mutate()}
            data-testid="button-signout"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-40 flex items-center justify-end px-8 py-4 bg-background/80 backdrop-blur-md border-b border-white/5">
          <NotificationBell />
        </header>
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
