import Link from "next/link";
import {
  ArrowRight,
  Filter,
  Inbox,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { Show, UserButton } from "@clerk/nextjs";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-[oklch(0.985_0_0)] text-foreground">
      <NavBar />

      <Hero />

      <Features />

      <HowItWorks />

      <FinalCta />

      <Footer />
    </main>
  );
}

function NavBar() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-lg font-medium tracking-tight"
        >
          LinkedIn Gatekeeper
        </Link>
        <nav className="flex items-center gap-2">
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-muted-foreground hover:text-foreground",
              )}
            >
              Tableau de bord
            </Link>
            <UserButton />
          </Show>
          <Show when="signed-out">
            <Link
              href="/sign-in"
              className={cn(
                buttonVariants({ variant: "ghost", size: "sm" }),
                "text-muted-foreground hover:text-foreground",
              )}
            >
              Connexion
            </Link>
            <Link
              href="/sign-up"
              className={cn(buttonVariants({ size: "sm" }))}
            >
              Créer mon lien
            </Link>
          </Show>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,oklch(0.97_0_0)_0%,transparent_70%)]"
      />
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-6 pb-24 pt-20 text-center sm:pt-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/60 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          <Sparkles className="h-3 w-3" />
          Filtrage intelligent
        </span>

        <h1 className="mt-6 font-[family-name:var(--font-display)] text-5xl font-medium leading-[1.05] tracking-tight sm:text-6xl">
          Filtrez vos demandes LinkedIn,
          <br />
          <span className="italic text-foreground/70">
            ne gardez que l&apos;essentiel.
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Partagez un lien unique au lieu de votre LinkedIn. Recevez des
          demandes qualifiées, classées automatiquement par pertinence — pour
          ne plus jamais perdre de temps avec les sollicitations à côté de la
          plaque.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/sign-up"
            className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
          >
            Créer mon lien gratuit
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/u/jean-dupont"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 px-5 text-sm",
            )}
          >
            Voir un exemple
          </Link>
        </div>

        <p className="mt-6 text-xs text-muted-foreground">
          Sans inscription · Sans carte bancaire · 100&nbsp;% gratuit
        </p>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: Filter,
      title: "Un formulaire à votre image",
      body:
        "Définissez vos questions, vos champs obligatoires, votre seuil de longueur. Seules les personnes prêtes à se présenter sérieusement passent.",
    },
    {
      icon: Target,
      title: "Score de pertinence automatique",
      body:
        "Chaque demande est notée selon vos critères : école, entreprise, mots-clés, urgence. Les meilleures remontent, le bruit disparaît.",
    },
    {
      icon: Inbox,
      title: "Une boîte de réception, trois dossiers",
      body:
        "Prioritaires, à revoir, archives. Un seul coup d'œil suffit pour savoir à qui répondre aujourd'hui — et à qui ne pas répondre du tout.",
    },
    {
      icon: ShieldCheck,
      title: "Vous reprenez le contrôle",
      body:
        "Plus de DM noyés, plus de relances opportunistes. Votre lien public devient le seul point d'entrée — vous décidez du reste.",
    },
  ];

  return (
    <section className="border-b border-border/60 px-6 py-20">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Pourquoi
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight sm:text-4xl">
            Votre attention vaut plus qu&apos;un scroll infini.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            LinkedIn Gatekeeper trie pour vous et n&apos;affiche que ce qui
            mérite votre temps.
          </p>
        </div>

        <ul className="mt-14 grid gap-6 sm:grid-cols-2">
          {items.map((it) => {
            const Icon = it.icon;
            return (
              <li
                key={it.title}
                className="rounded-xl border border-border/70 bg-background p-6"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground/[0.04] text-foreground">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-[family-name:var(--font-display)] text-lg font-medium tracking-tight">
                  {it.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {it.body}
                </p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Créez votre lien",
      body:
        "Choisissez votre identifiant et personnalisez le formulaire que verront les personnes qui veulent vous contacter.",
    },
    {
      n: "02",
      title: "Partagez-le partout",
      body:
        "Mettez votre lien en bio LinkedIn, en signature email, dans votre bio Twitter — à la place de vos coordonnées directes.",
    },
    {
      n: "03",
      title: "Lisez, répondez, archivez",
      body:
        "Ouvrez votre boîte de réception : les demandes prioritaires d'abord, le reste plus tard. Ou jamais.",
    },
  ];

  return (
    <section className="border-b border-border/60 bg-background px-6 py-20">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
            Comment ça marche
          </p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight sm:text-4xl">
            Trois étapes, zéro friction.
          </h2>
        </div>

        <ol className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border/70 bg-border/70 sm:grid-cols-3">
          {steps.map((s) => (
            <li
              key={s.n}
              className="flex flex-col gap-3 bg-background p-6"
            >
              <span className="font-[family-name:var(--font-display)] text-3xl italic text-muted-foreground">
                {s.n}
              </span>
              <h3 className="font-[family-name:var(--font-display)] text-lg font-medium tracking-tight">
                {s.title}
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {s.body}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="px-6 py-24">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center rounded-2xl border border-border/70 bg-background px-8 py-14 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight sm:text-4xl">
          Reprenez le contrôle de votre boîte LinkedIn.
        </h2>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          Un lien, des demandes qualifiées, une boîte de réception silencieuse.
          Créez le vôtre en quelques secondes.
        </p>
        <Link
          href="/sign-up"
          className={cn(
            buttonVariants({ size: "lg" }),
            "mt-8 h-11 px-6 text-sm",
          )}
        >
          Créer mon lien gratuit
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 px-6 py-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 text-xs text-muted-foreground sm:flex-row">
        <p className="font-[family-name:var(--font-display)] tracking-tight">
          LinkedIn Gatekeeper
        </p>
        <p className="uppercase tracking-[0.2em]">
          © {new Date().getFullYear()} · Tous droits réservés
        </p>
      </div>
    </footer>
  );
}
