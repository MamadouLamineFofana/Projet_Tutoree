import { createFileRoute, Link } from "@tanstack/react-router";
import { Sprout, Cpu, CloudRain, Microscope, LineChart, MessageSquare, ArrowRight, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DOUGOUP BI — Agriculture intelligente pour le mil et le sorgho" },
      { name: "description", content: "IA + IoT au service des agriculteurs sénégalais. Diagnostic maladie par image, irrigation intelligente, alertes SMS, prédiction de rendement." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-mil text-primary-foreground">
              <Sprout className="h-5 w-5" />
            </div>
            <div className="font-display text-lg font-bold">DOUGOUP BI</div>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/auth" className="rounded-md px-4 py-2 text-sm font-medium hover:bg-muted">Connexion</Link>
            <Link to="/auth" search={{ mode: "signup" } as never} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-soft hover:opacity-90">
              Créer un compte
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-hero opacity-95" />
        <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(ellipse at top right, oklch(0.78 0.15 85 / 0.35), transparent 60%)" }} />
        <div className="relative mx-auto max-w-6xl px-4 py-24 text-primary-foreground md:py-32">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Master 1 IABD · Sénégal 2024-2025
            </div>
            <h1 className="font-display text-5xl font-bold leading-tight md:text-7xl">
              Une graine intelligente<br />
              pour le mil et le sorgho <span className="italic text-[oklch(0.78_0.15_85)]">du Sahel</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/85">
              DOUGOUP BI combine <strong>Intelligence Artificielle</strong> et <strong>Internet des Objets</strong> pour aider les agriculteurs
              sénégalais à diagnostiquer les maladies, optimiser l'irrigation et prédire les rendements — même en zone à faible connectivité.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" search={{ mode: "signup" } as never} className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-primary shadow-elev hover:bg-white/90">
                Commencer <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#fonctionnalites" className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold hover:bg-white/10">
                Découvrir la plateforme
              </a>
            </div>
            <div className="mt-12 grid max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4">
              {[
                ["+30 %", "Rendement"], ["−40 %", "Eau consommée"],
                ["−50 %", "Pertes maladies"], ["×3", "Meilleure décision"],
              ].map(([v, l]) => (
                <div key={l}>
                  <div className="font-display text-3xl font-bold">{v}</div>
                  <div className="mt-1 text-xs uppercase tracking-wide text-white/70">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Fonctionnalités */}
      <section id="fonctionnalites" className="mx-auto max-w-6xl px-4 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 text-sm font-medium uppercase tracking-widest text-accent">Fonctionnalités</div>
          <h2 className="font-display text-4xl font-bold md:text-5xl">Toute la ferme dans votre poche</h2>
          <p className="mt-4 text-muted-foreground">
            Six modules pensés pour les réalités du terrain sénégalais — connectivité limitée, ressources rares, décisions à prendre vite.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Cpu, title: "Capteurs IoT", desc: "Humidité, température et pH transmis en continu depuis vos parcelles via LoRa / GSM." },
            { icon: Microscope, title: "Diagnostic par image", desc: "Photographiez une feuille : notre modèle CNN identifie la maladie en moins de 5 secondes." },
            { icon: CloudRain, title: "Irrigation optimisée", desc: "Recommandations personnalisées croisant humidité du sol et prévisions météo locales." },
            { icon: LineChart, title: "Prédiction de rendement", desc: "Estimation avant récolte grâce au machine learning sur vos données historiques." },
            { icon: MessageSquare, title: "Alertes SMS", desc: "Notifications immédiates en cas de stress hydrique ou de maladie sévère, même sans Internet." },
            { icon: CheckCircle2, title: "Validation experte", desc: "Un phytopathologue valide chaque diagnostic incertain pour garantir la fiabilité scientifique." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="group rounded-2xl border bg-card p-6 shadow-soft transition-all hover:shadow-elev">
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Approche */}
      <section className="border-y bg-muted/30 py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 md:grid-cols-2">
          <div>
            <div className="mb-3 text-sm font-medium uppercase tracking-widest text-accent">Notre approche</div>
            <h2 className="font-display text-4xl font-bold">Quatre couches, un seul objectif : la souveraineté alimentaire.</h2>
            <p className="mt-4 text-muted-foreground">
              De la terre au tableau de bord, chaque couche est conçue pour tenir dans les contraintes réelles du Sahel : matériel low-cost, connectivité limitée, agriculteurs peu digitalisés.
            </p>
          </div>
          <div className="space-y-4">
            {[
              ["1", "Couche terrain (IoT)", "Capteurs Arduino/ESP32, stations météo, drones."],
              ["2", "Couche communication", "LoRa, GSM, 4G — MQTT + edge computing."],
              ["3", "Couche IA", "Random Forest, CNN, LSTM — modèles légers et explicables."],
              ["4", "Couche application", "Dashboard web/mobile, alertes SMS, aide à la décision."],
            ].map(([n, t, d]) => (
              <div key={n} className="flex gap-4 rounded-xl border bg-card p-4 shadow-soft">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-mil text-primary-foreground font-bold">{n}</div>
                <div>
                  <div className="font-semibold">{t}</div>
                  <div className="text-sm text-muted-foreground">{d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="mx-auto max-w-4xl px-4 py-24 text-center">
        <h2 className="font-display text-4xl font-bold md:text-5xl">Rejoignez l'agriculture augmentée du Sahel</h2>
        <p className="mt-4 text-muted-foreground">
          Créez un compte gratuit, ajoutez votre première parcelle et testez le diagnostic par image en moins de deux minutes.
        </p>
        <Link to="/auth" search={{ mode: "signup" } as never} className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-elev hover:opacity-90">
          Créer mon compte <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <footer className="border-t bg-card">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground md:flex-row">
          <div>© 2025 DOUGOUP BI · Projet tutoré Master 1 IABD</div>
          <div>Astou Diouf · Mouhamadou L. Fofana · Alioune B. M. Diend · El Hadji T. Dieng</div>
        </div>
      </footer>
    </div>
  );
}
