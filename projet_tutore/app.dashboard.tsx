import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MapPinned, Microscope, AlertTriangle, Droplets, Sprout, TrendingUp, MapPin, Plus } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Tableau de bord — DOUGOUP BI" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useAuth();

  const stats = useQuery({
    queryKey: ["dashboard-stats", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ count: nbParcelles }, { count: nbDiag }, { count: nbAlertes }, { data: recent }, { data: parcelles }] =
        await Promise.all([
          supabase.from("parcelles").select("*", { count: "exact", head: true }),
          supabase.from("diagnostics").select("*", { count: "exact", head: true }),
          supabase.from("alertes").select("*", { count: "exact", head: true }).eq("status", "envoyee").is("read_at", null),
          supabase.from("alertes").select("id,titre,message,severite,created_at,type").order("created_at", { ascending: false }).limit(5),
          supabase.from("parcelles").select("id,nom,culture,variete,superficie_ha,zone,created_at").order("created_at", { ascending: false }).limit(6),
        ]);
      return { nbParcelles: nbParcelles ?? 0, nbDiag: nbDiag ?? 0, nbAlertes: nbAlertes ?? 0, alertes: recent ?? [], parcelles: parcelles ?? [] };
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Bonjour 👋</h1>
        <p className="mt-1 text-muted-foreground">Voici un aperçu de vos cultures et alertes.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={MapPinned} label="Parcelles" value={stats.data?.nbParcelles ?? "—"} color="text-primary" />
        <StatCard icon={Microscope} label="Diagnostics" value={stats.data?.nbDiag ?? "—"} color="text-accent" />
        <StatCard icon={AlertTriangle} label="Alertes non lues" value={stats.data?.nbAlertes ?? "—"} color="text-[oklch(0.75_0.17_75)]" />
        <StatCard icon={TrendingUp} label="Statut système" value="OK" color="text-[oklch(0.6_0.15_145)]" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="rounded-2xl border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold">Mes parcelles</h2>
              <Link to="/app/parcelles" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                <Plus className="h-4 w-4" /> Nouvelle / voir tout
              </Link>
            </div>
            {(stats.data?.parcelles.length ?? 0) === 0 ? (
              <div className="mt-4 rounded-lg border border-dashed bg-background p-8 text-center">
                <Sprout className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">Aucune parcelle. Créez-en une pour commencer.</p>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {stats.data?.parcelles.map((p) => (
                  <Link key={p.id} to="/app/parcelles/$id" params={{ id: p.id }} className="group rounded-xl border bg-background p-4 transition-all hover:border-primary hover:shadow-soft">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{p.culture}{p.variete && ` · ${p.variete}`}</div>
                        <div className="mt-0.5 truncate font-display text-base font-semibold">{p.nom}</div>
                      </div>
                      <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-medium text-accent">{Number(p.superficie_ha)} ha</span>
                    </div>
                    {p.zone && (
                      <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <MapPin className="h-3 w-3" /> {p.zone}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 rounded-2xl border bg-card p-6 shadow-soft">
            <h2 className="font-display text-xl font-bold">Démarrer rapidement</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <QuickAction to="/app/parcelles" icon={Sprout} title="Ajouter une parcelle" desc="Enregistrez votre premier champ de mil ou sorgho." />
              <QuickAction to="/app/diagnostic" icon={Microscope} title="Diagnostiquer une maladie" desc="Prenez une photo, obtenez un diagnostic en 5 secondes." />
              <QuickAction to="/app/parcelles" icon={Droplets} title="Optimiser l'irrigation" desc="Recommandation basée sur humidité + météo." />
              <QuickAction to="/app/parcelles" icon={TrendingUp} title="Prédire le rendement" desc="Estimation ML avant récolte." />
            </div>
          </div>
        </div>



        <div className="rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="font-display text-xl font-bold">Alertes récentes</h2>
          <div className="mt-4 space-y-3">
            {(stats.data?.alertes.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Aucune alerte pour l'instant.</p>}
            {stats.data?.alertes.map((a) => (
              <div key={a.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-center gap-2">
                  <SeverityDot s={a.severite} />
                  <div className="text-sm font-medium">{a.titre}</div>
                </div>
                <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.message}</div>
                <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                  {formatDistanceToNow(new Date(a.created_at), { addSuffix: true, locale: fr })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Sprout; label: string; value: React.ReactNode; color: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <Icon className={`h-4 w-4 ${color}`} />
      </div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </div>
  );
}

function QuickAction({ to, icon: Icon, title, desc }: { to: string; icon: typeof Sprout; title: string; desc: string }) {
  return (
    <Link to={to} className="group rounded-xl border bg-background p-4 transition-colors hover:border-primary hover:bg-primary/5">
      <Icon className="h-5 w-5 text-primary" />
      <div className="mt-2 font-medium">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground">{desc}</div>
    </Link>
  );
}

function SeverityDot({ s }: { s: string | null }) {
  const color = s === "critique" ? "bg-destructive" : s === "elevee" ? "bg-[oklch(0.75_0.17_75)]" : s === "moderee" ? "bg-accent" : "bg-muted-foreground";
  return <span className={`h-2 w-2 shrink-0 rounded-full ${color}`} />;
}
