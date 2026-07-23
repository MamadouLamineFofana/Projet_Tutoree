import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { seedSensorData } from "@/lib/seed.functions";
import { computeIrrigation } from "@/lib/irrigation.functions";
import { ArrowLeft, Droplets, Thermometer, FlaskConical, Radio, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

export const Route = createFileRoute("/app/parcelles/$id")({
  head: () => ({ meta: [{ title: "Parcelle — DOUGOUP BI" }] }),
  component: ParcelleDetail,
});

function ParcelleDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const seedFn = useServerFn(seedSensorData);
  const irrigFn = useServerFn(computeIrrigation);

  const parcelle = useQuery({
    queryKey: ["parcelle", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("parcelles").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const mesures = useQuery({
    queryKey: ["mesures", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("mesures").select("*").eq("parcelle_id", id).order("captured_at", { ascending: true }).limit(48);
      if (error) throw error;
      return data;
    },
  });

  const recos = useQuery({
    queryKey: ["recos", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("recommandations").select("*").eq("parcelle_id", id).order("created_at", { ascending: false }).limit(5);
      if (error) throw error;
      return data;
    },
  });

  const diags = useQuery({
    queryKey: ["diags", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("diagnostics").select("*").eq("parcelle_id", id).order("created_at", { ascending: false }).limit(5);
      if (error) throw error;
      return data;
    },
  });

  const seed = useMutation({
    mutationFn: () => seedFn({ data: { parcelle_id: id, hours: 24 } }),
    onSuccess: () => { toast.success("Mesures simulées ingérées"); qc.invalidateQueries({ queryKey: ["mesures", id] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });
  const irrig = useMutation({
    mutationFn: () => irrigFn({ data: { parcelle_id: id } }),
    onSuccess: () => { toast.success("Recommandation générée"); qc.invalidateQueries({ queryKey: ["recos", id] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("parcelles").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Parcelle supprimée"); navigate({ to: "/app/parcelles" }); },
  });

  const last = mesures.data?.[mesures.data.length - 1];
  const chartData = (mesures.data ?? []).map((m) => ({
    time: format(new Date(m.captured_at), "HH:mm"),
    humidite: Number(m.humidite_sol ?? 0),
    temp: Number(m.temperature ?? 0),
    ph: Number(m.ph ?? 0),
  }));

  if (parcelle.isLoading) return <div className="text-sm text-muted-foreground">Chargement…</div>;
  if (!parcelle.data) return <div>Parcelle introuvable.</div>;

  const p = parcelle.data;
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link to="/app/parcelles" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Retour
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{p.culture} {p.variete && `· ${p.variete}`}</div>
          <h1 className="mt-1 font-display text-3xl font-bold">{p.nom}</h1>
          <div className="mt-1 text-sm text-muted-foreground">
            {Number(p.superficie_ha)} ha {p.zone && `· ${p.zone}`} {p.date_semis && `· semis ${format(new Date(p.date_semis), "d MMM yyyy", { locale: fr })}`}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => seed.mutate()} disabled={seed.isPending} className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50">
            <Radio className="h-4 w-4" /> Simuler capteurs
          </button>
          <button onClick={() => irrig.mutate()} disabled={irrig.isPending} className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-50">
            <Sparkles className="h-4 w-4" /> Analyser irrigation
          </button>
          <button onClick={() => { if (confirm("Supprimer cette parcelle ?")) del.mutate(); }} className="rounded-lg border border-destructive/40 p-2 text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard icon={Droplets} label="Humidité sol" value={last?.humidite_sol != null ? `${Number(last.humidite_sol).toFixed(1)} %` : "—"} />
        <MetricCard icon={Thermometer} label="Température" value={last?.temperature != null ? `${Number(last.temperature).toFixed(1)} °C` : "—"} />
        <MetricCard icon={FlaskConical} label="pH sol" value={last?.ph != null ? Number(last.ph).toFixed(2) : "—"} />
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="font-display text-xl font-bold">Mesures des dernières 24h</h2>
        {chartData.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Aucune mesure. Cliquez sur « Simuler capteurs » pour générer des données de démo.</p>
        ) : (
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.9 0.02 80)" />
                <XAxis dataKey="time" stroke="oklch(0.5 0.03 60)" fontSize={11} />
                <YAxis stroke="oklch(0.5 0.03 60)" fontSize={11} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="humidite" name="Humidité (%)" stroke="oklch(0.6 0.12 230)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="temp" name="Température (°C)" stroke="oklch(0.42 0.13 45)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="font-display text-xl font-bold">Recommandations</h2>
          <div className="mt-3 space-y-3">
            {(recos.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Aucune recommandation. Lancez une analyse d'irrigation.</p>}
            {recos.data?.map((r) => (
              <div key={r.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{r.titre}</div>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{r.type}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{r.contenu}</p>
                <div className="mt-1 text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(r.created_at), { addSuffix: true, locale: fr })}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Diagnostics récents</h2>
            <Link to="/app/diagnostic" className="text-sm text-primary hover:underline">Nouveau</Link>
          </div>
          <div className="mt-3 space-y-3">
            {(diags.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Aucun diagnostic.</p>}
            {diags.data?.map((d) => (
              <div key={d.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium">{d.maladie_detectee ?? "En cours…"}</div>
                  <StatusBadge status={d.status} />
                </div>
                {d.score_confiance != null && (
                  <div className="mt-1 text-xs text-muted-foreground">Confiance : {(Number(d.score_confiance) * 100).toFixed(0)}%</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ icon: Icon, label, value }: { icon: typeof Droplets; label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
        <span>{label}</span><Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, [string, string]> = {
    auto_valide: ["Validé auto", "bg-[oklch(0.6_0.15_145)]/15 text-[oklch(0.45_0.15_145)]"],
    en_validation_expert: ["Expert", "bg-[oklch(0.75_0.17_75)]/15 text-[oklch(0.5_0.17_75)]"],
    valide_expert: ["Validé expert", "bg-primary/15 text-primary"],
    corrige_expert: ["Corrigé expert", "bg-accent/15 text-accent"],
    en_attente: ["En attente", "bg-muted text-muted-foreground"],
    rejete: ["Rejeté", "bg-destructive/15 text-destructive"],
  };
  const [label, cls] = map[status] ?? [status, "bg-muted text-muted-foreground"];
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cls}`}>{label}</span>;
}
