import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, History, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/", label: "Today", icon: LayoutDashboard },
  { to: "/history", label: "History", icon: History },
  { to: "/insights", label: "Insights", icon: Sparkles },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav className="card-glass fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 border-t border-white/40">
      <div className="grid grid-cols-3">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex flex-col items-center gap-1 py-3 text-xs font-medium transition-colors",
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className={cn("size-5", active && "drop-shadow-[0_0_8px_var(--primary)]")} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
