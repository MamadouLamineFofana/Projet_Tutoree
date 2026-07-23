import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Sprout } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

const search = z.object({ mode: z.enum(["signin", "signup"]).optional() });

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => search.parse(s),
  head: () => ({ meta: [{ title: "Connexion — DOUGOUP BI" }, { name: "description", content: "Accédez à votre tableau de bord agricole DOUGOUP BI." }] }),
  component: AuthPage,
});

function AuthPage() {
  const { mode: initialMode } = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(initialMode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [zone, setZone] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/app/dashboard" }); });
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: fullName, phone, zone, preferred_language: "fr" },
          },
        });
        if (error) throw error;
        toast.success("Compte créé ! Bienvenue sur DOUGOUP BI.");
        navigate({ to: "/app/dashboard" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Connecté");
        navigate({ to: "/app/dashboard" });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur";
      toast.error(msg.includes("Invalid login") ? "Identifiants invalides" : msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-hero lg:block">
        <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(ellipse at bottom left, oklch(0.78 0.15 85 / 0.4), transparent 60%)" }} />
        <div className="relative flex h-full flex-col justify-between p-12 text-primary-foreground">
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/15 backdrop-blur"><Sprout className="h-5 w-5" /></div>
            <div className="font-display text-xl font-bold">DOUGOUP BI</div>
          </div>
          <div className="max-w-md">
            <h2 className="font-display text-4xl font-bold leading-tight">
              « Une graine intelligente pour une agriculture sénégalaise durable. »
            </h2>
            <p className="mt-4 text-white/80">Master 1 IABD · 2024-2025</p>
          </div>
          <div className="text-xs text-white/60">© 2025 DOUGOUP BI</div>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-mil text-primary-foreground"><Sprout className="h-5 w-5" /></div>
            <div className="font-display text-lg font-bold">DOUGOUP BI</div>
          </div>

          <h1 className="font-display text-3xl font-bold">
            {mode === "signup" ? "Créer un compte" : "Se connecter"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup" ? "Rejoignez la communauté DOUGOUP BI." : "Ravi de vous revoir."}
          </p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && (
              <>
                <Field label="Nom complet" value={fullName} onChange={setFullName} required />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Téléphone" value={phone} onChange={setPhone} placeholder="+221 77 000 00 00" />
                  <Field label="Zone / région" value={zone} onChange={setZone} placeholder="Kaolack" />
                </div>
              </>
            )}
            <Field type="email" label="Email" value={email} onChange={setEmail} required />
            <Field type="password" label="Mot de passe" value={password} onChange={setPassword} required minLength={6} />

            <button type="submit" disabled={loading} className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-soft hover:opacity-90 disabled:opacity-50">
              {loading ? "Patientez…" : mode === "signup" ? "Créer mon compte" : "Se connecter"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signup" ? "Déjà un compte ?" : "Pas encore de compte ?"}{" "}
            <button onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="font-medium text-primary hover:underline">
              {mode === "signup" ? "Se connecter" : "Créer un compte"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", ...rest }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean; minLength?: number; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        {...rest}
      />
    </label>
  );
}
