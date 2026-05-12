import { Link, useLocation } from "wouter";
import { FileText, List, ClipboardList, BarChart2, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", icon: List, label: "Pagamentos" },
  { href: "/pagamento/novo", icon: FileText, label: "Novo" },
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/relatorio", icon: BarChart2, label: "Relatório" },
  { href: "/logs", icon: ClipboardList, label: "Logs" },
];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
        <div className="container py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight" style={{ fontFamily: "'Playfair Display', serif" }}>
              Recibo Saúde
            </h1>
            <p className="text-xs text-primary-foreground/60 mt-0.5">Gestão de Pagamentos</p>
          </div>
          <div className="w-9 h-9 rounded-full bg-primary-foreground/10 flex items-center justify-center">
            <span className="text-sm font-semibold text-primary-foreground/80">RS</span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 pb-24">
        {children}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border bottom-nav">
        <div className="container">
          <div className="flex items-center justify-around py-2">
            {navItems.map(({ href, icon: Icon, label }) => {
              const isActive = href === "/" ? location === "/" : location.startsWith(href);
              return (
                <Link key={href} href={href}>
                  <button
                    className={cn(
                      "flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all duration-200",
                      isActive
                        ? "text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                      isActive ? "bg-primary/10" : "bg-transparent"
                    )}>
                      <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
                    </div>
                    <span className={cn(
                      "text-[10px] font-medium tracking-wide",
                      isActive ? "text-primary" : "text-muted-foreground"
                    )}>
                      {label}
                    </span>
                  </button>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
}
