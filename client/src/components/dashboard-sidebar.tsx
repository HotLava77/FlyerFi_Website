import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Map, 
  PlusCircle, 
  BarChart3, 
  Settings, 
  LogOut,
  Layers,
  Trophy
} from "lucide-react";

export function DashboardSidebar() {
  const [location] = useLocation();

  const links = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "My Campaigns", href: "/dashboard/campaigns", icon: Map },
    { name: "Create Campaign", href: "/dashboard/create", icon: PlusCircle },
    { name: "Templates", href: "/dashboard/templates", icon: Layers },
    { name: "Analytics", href: "/dashboard/campaigns", icon: BarChart3 },
    { name: "Compete", href: "/dashboard/compete", icon: Trophy },
    { name: "Settings", href: "/dashboard/settings", icon: Settings },
  ];

  return (
    <div className="w-64 h-screen bg-card border-r border-white/10 flex flex-col sticky top-0">
      <div className="p-6 border-b border-white/5">
        <Link href="/">
          <div className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center border border-primary/50">
              <Map className="w-5 h-5 text-primary" />
            </div>
            <span className="font-display font-bold text-xl tracking-wider text-white">
              FLYER<span className="text-primary">FI</span>
            </span>
          </div>
        </Link>
      </div>

      <div className="flex-1 py-6 px-4 space-y-2">
        {links.map((link) => {
          const isActive = location === link.href;
          return (
            <Link key={link.href} href={link.href}>
              <a
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(37,99,235,0.1)]"
                    : "text-muted-foreground hover:bg-white/5 hover:text-white"
                )}
              >
                <link.icon className={cn("w-5 h-5", isActive ? "text-primary" : "text-muted-foreground")} />
                {link.name}
              </a>
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/5">
        <Link href="/">
          <a className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-muted-foreground hover:bg-red-500/10 hover:text-red-500 transition-colors">
            <LogOut className="w-5 h-5" />
            Sign Out
          </a>
        </Link>
      </div>
    </div>
  );
}
