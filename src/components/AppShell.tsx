import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Sprout, LayoutDashboard, MapPinned, Microscope, ShieldCheck, Users, LogOut, Menu, X, User as UserIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Item = { to: string; label: string; icon: typeof Sprout; roles?: AppRole[] };

const NAV: Item[] = [
  { to: "/app/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { to: "/app/parcelles", label: "Parcelles", icon: MapPinned, roles: ["agriculteur", "administrateur"] },
  { to: "/app/diagnostic", label: "Diagnostic IA", icon: Microscope, roles: ["agriculteur", "administrateur"] },
  { to: "/app/validation", label: "Validation experte", icon: ShieldCheck, roles: ["phytopathologue", "administrateur"] },
  { to: "/app/admin", label: "Administration", icon: Users, roles: ["administrateur"] },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, roles, loading, hasRole } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => { setOpen(false); }, [pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-sm text-muted-foreground">Chargement…</div>
      </div>
    );
  }

  const visible = NAV.filter((n) => !n.roles || n.roles.some((r) => hasRole(r)));

  async function logout() {
    await supabase.auth.signOut();
    toast.success("Déconnecté");
    navigate({ to: "/" });
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-72 shrink-0 border-r bg-card transition-transform lg:static lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full",
      )}>
        <div className="flex h-full flex-col p-4">
          <Link to="/app/dashboard" className="mb-6 flex items-center gap-2 px-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-mil text-primary-foreground">
              <Sprout className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-lg font-bold leading-none">DOUGOUP BI</div>
              <div className="text-xs text-muted-foreground">Sahel · Mil · Sorgho</div>
            </div>
          </Link>

          <nav className="flex-1 space-y-1">
            {visible.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to || pathname.startsWith(item.to + "/");
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-primary text-primary-foreground shadow-soft" : "text-foreground/70 hover:bg-muted",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 rounded-lg border bg-muted/50 p-3">
            <div className="flex items-center gap-2 text-sm">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-primary/10">
                <UserIcon className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium">{user.email}</div>
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{roles.join(" · ") || "agriculteur"}</div>
              </div>
            </div>
            <button
              onClick={logout}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-md border border-input py-1.5 text-xs font-medium hover:bg-background"
            >
              <LogOut className="h-3.5 w-3.5" /> Déconnexion
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay mobile */}
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-card px-4 py-3 lg:hidden">
          <button onClick={() => setOpen(!open)} className="rounded-md p-2 hover:bg-muted">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="font-display text-lg font-bold">DOUGOUP BI</div>
          <div className="w-9" />
        </header>
        <main className="flex-1 overflow-x-hidden p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
