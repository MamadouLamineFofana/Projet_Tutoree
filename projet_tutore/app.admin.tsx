import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ShieldCheck, UserPlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import type { Database } from "@/integrations/supabase/types";

type Role = Database["public"]["Enums"]["app_role"];

export const Route = createFileRoute("/app/admin")({
  head: () => ({ meta: [{ title: "Administration — DOUGOUP BI" }] }),
  component: AdminPage,
});

function AdminPage() {
  const { hasRole, loading } = useAuth();
  const qc = useQueryClient();
  const [assignEmail, setAssignEmail] = useState("");
  const [assignRole, setAssignRole] = useState<Role>("phytopathologue");

  const users = useQuery({
    queryKey: ["all-user-roles"],
    enabled: hasRole("administrateur"),
    queryFn: async () => {
      const { data: profiles, error } = await supabase.from("profiles").select("id, full_name, phone, zone");
      if (error) throw error;
      const { data: roles } = await supabase.from("user_roles").select("user_id, role");
      return (profiles ?? []).map((p) => ({
        ...p,
        roles: (roles ?? []).filter((r) => r.user_id === p.id).map((r) => r.role as Role),
      }));
    },
  });

  const settings = useQuery({
    queryKey: ["all-settings"],
    enabled: hasRole("administrateur"),
    queryFn: async () => {
      const { data, error } = await supabase.from("system_settings").select("*").order("key");
      if (error) throw error;
      return data;
    },
  });

  const assign = useMutation({
    mutationFn: async () => {
      const target = users.data?.find((u) => u.full_name?.toLowerCase() === assignEmail.toLowerCase());
      if (!target) throw new Error("Utilisateur introuvable (recherche par nom complet)");
      const { error } = await supabase.from("user_roles").insert({ user_id: target.id, role: assignRole });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Rôle attribué"); setAssignEmail(""); qc.invalidateQueries({ queryKey: ["all-user-roles"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  const removeRole = useMutation({
    mutationFn: async ({ user_id, role }: { user_id: string; role: Role }) => {
      const { error } = await supabase.from("user_roles").delete().eq("user_id", user_id).eq("role", role);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Rôle retiré"); qc.invalidateQueries({ queryKey: ["all-user-roles"] }); },
  });

  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: string }) => {
      const parsed = isNaN(Number(value)) ? value : Number(value);
      const { error } = await supabase.from("system_settings").update({ value: parsed }).eq("key", key);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Paramètre mis à jour"); qc.invalidateQueries({ queryKey: ["all-settings"] }); },
  });

  if (loading) return <div className="text-sm text-muted-foreground">Chargement…</div>;

  if (!hasRole("administrateur")) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border bg-card p-8 text-center shadow-soft">
        <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-3 font-display text-xl font-bold">Accès réservé</h1>
        <p className="mt-2 text-sm text-muted-foreground">Cette section est réservée aux administrateurs.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Administration</h1>
        <p className="mt-1 text-muted-foreground">Gérez les utilisateurs, les rôles et les paramètres système.</p>
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-primary" />
          <h2 className="font-display text-xl font-bold">Attribuer un rôle</h2>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_200px_auto]">
          <input value={assignEmail} onChange={(e) => setAssignEmail(e.target.value)} placeholder="Nom complet de l'utilisateur" className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
          <select value={assignRole} onChange={(e) => setAssignRole(e.target.value as Role)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm">
            <option value="agriculteur">Agriculteur</option>
            <option value="phytopathologue">Phytopathologue</option>
            <option value="administrateur">Administrateur</option>
          </select>
          <button onClick={() => assign.mutate()} disabled={!assignEmail || assign.isPending} className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50">
            Attribuer
          </button>
        </div>
      </div>

      <div className="rounded-2xl border bg-card shadow-soft">
        <div className="border-b p-6">
          <h2 className="font-display text-xl font-bold">Utilisateurs ({users.data?.length ?? 0})</h2>
        </div>
        <div className="divide-y">
          {users.data?.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="font-medium">{u.full_name}</div>
                <div className="text-xs text-muted-foreground">{u.phone ?? "—"} · {u.zone ?? "—"}</div>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {u.roles.map((r) => (
                  <span key={r} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    {r}
                    <button onClick={() => removeRole.mutate({ user_id: u.id, role: r })} className="hover:text-destructive"><Trash2 className="h-3 w-3" /></button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border bg-card p-6 shadow-soft">
        <h2 className="font-display text-xl font-bold">Paramètres système</h2>
        <p className="mt-1 text-sm text-muted-foreground">Seuils utilisés par les algorithmes IA (confiance CNN, humidité critique, etc.).</p>
        <div className="mt-4 space-y-3">
          {settings.data?.map((s) => (
            <SettingRow key={s.key} settingKey={s.key} value={JSON.stringify(s.value)} description={s.description} onSave={(v) => updateSetting.mutate({ key: s.key, value: v })} />
          ))}
        </div>
      </div>
    </div>
  );
}

function SettingRow({ settingKey, value, description, onSave }: { settingKey: string; value: string; description: string | null; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  return (
    <div className="grid gap-2 rounded-lg border bg-background p-3 md:grid-cols-[1fr_120px_auto]">
      <div>
        <div className="font-mono text-sm font-medium">{settingKey}</div>
        {description && <div className="text-xs text-muted-foreground">{description}</div>}
      </div>
      <input value={v} onChange={(e) => setV(e.target.value)} className="rounded-md border border-input bg-background px-2 py-1 text-sm" />
      <button onClick={() => onSave(v)} className="rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:opacity-90">
        Enregistrer
      </button>
    </div>
  );
}
