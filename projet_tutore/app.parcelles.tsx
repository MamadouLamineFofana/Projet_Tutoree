import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, MapPin, Sprout } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

type Culture = Database["public"]["Enums"]["culture_type"];

export const Route = createFileRoute("/app/parcelles")({
  head: () => ({ meta: [{ title: "Mes parcelles — DOUGOUP BI" }] }),
  component: ParcellesList,
});

function ParcellesList() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<{ nom: string; culture: Culture; variete: string; superficie_ha: number; zone: string; date_semis: string }>({
    nom: "", culture: "mil", variete: "", superficie_ha: 1, zone: "", date_semis: "",
  });

  const parcelles = useQuery({
    queryKey: ["parcelles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("parcelles").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const create = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      const { error } = await supabase.from("parcelles").insert({
        owner_id: u.user.id,
        nom: form.nom,
        culture: form.culture,
        variete: form.variete || null,
        superficie_ha: form.superficie_ha,
        zone: form.zone || null,
        date_semis: form.date_semis || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Parcelle créée");
      setOpen(false);
      setForm({ nom: "", culture: "mil", variete: "", superficie_ha: 1, zone: "", date_semis: "" });
      qc.invalidateQueries({ queryKey: ["parcelles"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Mes parcelles</h1>
          <p className="mt-1 text-muted-foreground">Gérez vos champs de mil et de sorgho.</p>
        </div>
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-soft hover:opacity-90">
          <Plus className="h-4 w-4" /> Nouvelle parcelle
        </button>
      </div>

      {parcelles.isLoading && <div className="text-sm text-muted-foreground">Chargement…</div>}

      {parcelles.data?.length === 0 && !parcelles.isLoading && (
        <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
          <Sprout className="mx-auto h-10 w-10 text-muted-foreground" />
          <div className="mt-3 font-display text-lg font-semibold">Aucune parcelle pour l'instant</div>
          <p className="mt-1 text-sm text-muted-foreground">Ajoutez votre premier champ pour commencer à suivre vos cultures.</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {parcelles.data?.map((p) => (
          <Link key={p.id} to="/app/parcelles/$id" params={{ id: p.id }} className="group rounded-2xl border bg-card p-5 shadow-soft transition-all hover:border-primary hover:shadow-elev">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs uppercase tracking-wide text-muted-foreground">{p.culture} {p.variete && `· ${p.variete}`}</div>
                <div className="mt-1 font-display text-xl font-semibold">{p.nom}</div>
              </div>
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">{Number(p.superficie_ha)} ha</span>
            </div>
            {p.zone && (
              <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" /> {p.zone}
              </div>
            )}
          </Link>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-2xl bg-card p-6 shadow-elev" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-xl font-bold">Nouvelle parcelle</h2>
            <form onSubmit={(e) => { e.preventDefault(); create.mutate(); }} className="mt-4 space-y-3">
              <Input label="Nom de la parcelle" value={form.nom} onChange={(v) => setForm({ ...form, nom: v })} required />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Culture</span>
                  <select value={form.culture} onChange={(e) => setForm({ ...form, culture: e.target.value as Culture })} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                    <option value="mil">Mil</option><option value="sorgho">Sorgho</option>
                  </select>
                </label>
                <Input label="Variété" value={form.variete} onChange={(v) => setForm({ ...form, variete: v })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Superficie (ha)" type="number" value={String(form.superficie_ha)} onChange={(v) => setForm({ ...form, superficie_ha: Number(v) || 0 })} required />
                <Input label="Date de semis" type="date" value={form.date_semis} onChange={(v) => setForm({ ...form, date_semis: v })} />
              </div>
              <Input label="Zone / région" value={form.zone} onChange={(v) => setForm({ ...form, zone: v })} placeholder="Kaolack, Fatick…" />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="flex-1 rounded-lg border py-2 text-sm font-medium hover:bg-muted">Annuler</button>
                <button type="submit" disabled={create.isPending} className="flex-1 rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                  {create.isPending ? "…" : "Créer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function Input({ label, value, onChange, type = "text", ...rest }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" {...rest} />
    </label>
  );
}
