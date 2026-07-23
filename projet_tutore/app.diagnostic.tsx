import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { analyzeCropImage } from "@/lib/diagnostic.functions";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, Microscope, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

export const Route = createFileRoute("/app/diagnostic")({
  head: () => ({ meta: [{ title: "Diagnostic IA — DOUGOUP BI" }] }),
  component: DiagnosticPage,
});

function DiagnosticPage() {
  const qc = useQueryClient();
  const analyze = useServerFn(analyzeCropImage);
  const fileInput = useRef<HTMLInputElement>(null);
  const [parcelleId, setParcelleId] = useState<string>("");
  const [preview, setPreview] = useState<string | null>(null);

  const parcelles = useQuery({
    queryKey: ["parcelles-list"],
    queryFn: async () => {
      const { data, error } = await supabase.from("parcelles").select("id,nom,culture").order("nom");
      if (error) throw error;
      return data;
    },
  });

  const diagnostics = useQuery({
    queryKey: ["diags-all"],
    queryFn: async () => {
      const { data, error } = await supabase.from("diagnostics").select("*, parcelles(nom,culture)").order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    },
  });

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!parcelleId) throw new Error("Sélectionnez une parcelle");
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Non connecté");
      // Vérif qualité minimale
      if (file.size < 10_000) throw new Error("Image trop petite / floue");
      if (file.size > 8_000_000) throw new Error("Image trop volumineuse (max 8 Mo)");
      const path = `${u.user.id}/${Date.now()}-${file.name.replace(/[^a-z0-9.]/gi, "_")}`;
      const { error: upErr } = await supabase.storage.from("diagnostics-images").upload(path, file);
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("diagnostics-images").createSignedUrl(path, 3600);
      if (!signed?.signedUrl) throw new Error("URL signée impossible");
      const parc = parcelles.data?.find((p) => p.id === parcelleId);
      const res = await analyze({ data: { parcelle_id: parcelleId, image_url: signed.signedUrl, culture: parc!.culture } });
      return res;
    },
    onSuccess: () => {
      toast.success("Diagnostic terminé");
      setPreview(null);
      if (fileInput.current) fileInput.current.value = "";
      qc.invalidateQueries({ queryKey: ["diags-all"] });
      qc.invalidateQueries({ queryKey: ["diags"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    upload.mutate(file);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Diagnostic de maladie par IA</h1>
        <p className="mt-1 text-muted-foreground">Photographiez une feuille ou une plante : notre modèle vision identifie la pathologie en quelques secondes.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="font-display text-xl font-bold">Nouvelle analyse</h2>
          <div className="mt-4 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">Parcelle concernée</span>
              <select value={parcelleId} onChange={(e) => setParcelleId(e.target.value)} className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                <option value="">— Choisir —</option>
                {parcelles.data?.map((p) => <option key={p.id} value={p.id}>{p.nom} ({p.culture})</option>)}
              </select>
              {(parcelles.data?.length ?? 0) === 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  Aucune parcelle. <Link to="/app/parcelles" className="text-primary hover:underline">Créez-en une</Link> d'abord.
                </span>
              )}
            </label>

            <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${!parcelleId ? "pointer-events-none opacity-50" : "hover:border-primary hover:bg-primary/5"}`}>
              {upload.isPending ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <div className="mt-2 text-sm font-medium">Analyse en cours…</div>
                </>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <div className="mt-2 text-sm font-medium">Téléverser une photo</div>
                  <div className="mt-1 text-xs text-muted-foreground">JPG / PNG · éclairage suffisant · max 8 Mo</div>
                </>
              )}
              <input ref={fileInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} disabled={!parcelleId || upload.isPending} />
            </label>

            {preview && (
              <img src={preview} alt="Aperçu" className="max-h-64 w-full rounded-lg object-cover" />
            )}
          </div>
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-soft">
          <h2 className="font-display text-xl font-bold">Historique</h2>
          <div className="mt-4 space-y-3">
            {(diagnostics.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">Aucun diagnostic pour l'instant.</p>}
            {diagnostics.data?.map((d) => (
              <div key={d.id} className="rounded-lg border bg-background p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{d.maladie_detectee ?? "En attente"}</div>
                    <div className="text-xs text-muted-foreground">
                      {(d as { parcelles?: { nom: string } }).parcelles?.nom} · {formatDistanceToNow(new Date(d.created_at), { addSuffix: true, locale: fr })}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {d.score_confiance != null && <div className="text-sm font-semibold">{(Number(d.score_confiance) * 100).toFixed(0)}%</div>}
                    <SeverityChip s={d.severite} />
                  </div>
                </div>
                {d.recommandation && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{d.recommandation}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SeverityChip({ s }: { s: string | null }) {
  if (!s) return null;
  const cls = s === "critique" ? "bg-destructive/15 text-destructive" : s === "elevee" ? "bg-[oklch(0.75_0.17_75)]/15 text-[oklch(0.5_0.17_75)]" : s === "moderee" ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground";
  return <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${cls}`}>{s}</span>;
}
