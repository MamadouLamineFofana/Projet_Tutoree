import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Edit3, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/app/validation")({
  head: () => ({ meta: [{ title: "Validation experte — DOUGOUP BI" }] }),
  component: ValidationPage,
});

function ValidationPage() {
  const qc = useQueryClient();
  const { user, hasRole, loading } = useAuth();
  const [editing, setEditing] = useState<string | null>(null);
  const [correction, setCorrection] = useState("");
  const [note, setNote] = useState("");

  const queue = useQuery({
    queryKey: ["validation-queue"],
    enabled: !!user && (hasRole("phytopathologue") || hasRole("administrateur")),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("diagnostics")
        .select("*, parcelles(nom,culture,zone)")
        .in("status", ["en_validation_expert", "en_attente"])
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const validate = useMutation({
    mutationFn: async ({ id, action, correctedDiag, expertNote }: { id: string; action: "confirmer" | "corriger" | "rejeter"; correctedDiag?: string; expertNote?: string }) => {
      if (!user) throw new Error("Non connecté");
      const status = action === "confirmer" ? "valide_expert" : action === "corriger" ? "corrige_expert" : "rejete";
      const { error } = await supabase.from("diagnostics").update({
        expert_id: user.id,
        expert_note: expertNote ?? null,
        validated_at: new Date().toISOString(),
        status,
        expert_diagnostic: action === "corriger" ? (correctedDiag ?? null) : null,
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Diagnostic mis à jour");
      qc.invalidateQueries({ queryKey: ["validation-queue"] });
      setEditing(null); setCorrection(""); setNote("");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  if (loading) return <div className="text-sm text-muted-foreground">Chargement…</div>;

  if (!hasRole("phytopathologue") && !hasRole("administrateur")) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-8 text-center shadow-soft">
        <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 font-display text-xl font-bold">Accès réservé</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Cette section est réservée aux phytopathologues. Contactez un administrateur pour obtenir ce rôle.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">File de validation experte</h1>
        <p className="mt-1 text-muted-foreground">
          {queue.data?.length ?? 0} diagnostic{(queue.data?.length ?? 0) > 1 ? "s" : ""} en attente de votre expertise.
        </p>
      </div>

      {(queue.data?.length ?? 0) === 0 && (
        <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[oklch(0.6_0.15_145)]" />
          <div className="mt-3 font-display text-lg font-semibold">File vide</div>
          <p className="mt-1 text-sm text-muted-foreground">Aucun diagnostic incertain à valider actuellement.</p>
        </div>
      )}

      <div className="space-y-4">
        {queue.data?.map((d) => {
          const parc = (d as { parcelles?: { nom: string; culture: string; zone: string | null } }).parcelles;
          return (
            <div key={d.id} className="rounded-2xl border bg-card p-6 shadow-soft">
              <div className="grid gap-6 md:grid-cols-[240px_1fr]">
                <img src={d.image_url} alt="Diagnostic" className="h-56 w-full rounded-lg object-cover md:h-full" />
                <div className="flex flex-col">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{parc?.culture}</span>
                    <span className="text-xs text-muted-foreground">Parcelle : {parc?.nom} {parc?.zone && `· ${parc.zone}`}</span>
                  </div>
                  <div className="font-display text-lg font-bold">Proposition IA : {d.maladie_detectee}</div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    Confiance : <strong>{d.score_confiance != null ? `${(Number(d.score_confiance) * 100).toFixed(0)}%` : "—"}</strong>
                    {" · "} Sévérité : <strong>{d.severite}</strong>
                  </div>
                  {d.recommandation && <p className="mt-2 rounded-lg bg-muted p-3 text-sm">{d.recommandation}</p>}

                  {editing === d.id ? (
                    <div className="mt-4 space-y-2">
                      <input type="text" placeholder="Diagnostic corrigé" value={correction} onChange={(e) => setCorrection(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
                      <textarea placeholder="Note experte (optionnelle)" value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" />
                      <div className="flex gap-2">
                        <button onClick={() => validate.mutate({ id: d.id, action: "corriger", correctedDiag: correction, expertNote: note })} disabled={!correction} className="flex-1 rounded-lg bg-accent py-2 text-sm font-medium text-accent-foreground hover:opacity-90 disabled:opacity-50">
                          Enregistrer correction
                        </button>
                        <button onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2 text-sm">Annuler</button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-auto flex flex-wrap gap-2 pt-4">
                      <button onClick={() => validate.mutate({ id: d.id, action: "confirmer" })} className="inline-flex items-center gap-1 rounded-lg bg-[oklch(0.6_0.15_145)] px-3 py-2 text-sm font-medium text-white hover:opacity-90">
                        <CheckCircle2 className="h-4 w-4" /> Confirmer
                      </button>
                      <button onClick={() => { setEditing(d.id); setCorrection(d.maladie_detectee ?? ""); }} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted">
                        <Edit3 className="h-4 w-4" /> Corriger
                      </button>
                      <button onClick={() => validate.mutate({ id: d.id, action: "rejeter" })} className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10">
                        <XCircle className="h-4 w-4" /> Rejeter
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
