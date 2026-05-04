import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DynamicSubmissionForm } from "@/components/dynamic-submission-form";
import { parseFormSchema } from "@/lib/form-schema";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const profile = await prisma.userProfile.findUnique({
    where: { profileSlug: slug },
    select: { name: true, jobTitle: true, company: true },
  });
  if (!profile) return { title: "Profil introuvable" };
  const subtitle = [profile.jobTitle, profile.company].filter(Boolean).join(" · ");
  return {
    title: `${profile.name} — Demande de connexion`,
    description: subtitle || `Contactez ${profile.name}`,
    viewport:
      "width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=5",
  };
}

export default async function BioPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const profile = await prisma.userProfile.findUnique({
    where: { profileSlug: slug },
  });

  if (!profile) notFound();

  const formStructure = parseFormSchema(profile.formStructure);

  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <main className="flex min-h-[100dvh] flex-col bg-[oklch(0.985_0_0)]">
      <div className="px-3 pt-[max(env(safe-area-inset-top),0.75rem)] sm:px-8 sm:pt-6">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-muted-foreground hover:text-foreground",
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Accueil
        </Link>
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-8 sm:py-16">
        <header className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-border/60 bg-card text-sm font-medium tracking-[0.2em] text-foreground sm:h-16 sm:w-16 sm:text-base">
            {initials || "?"}
          </div>
          <h1 className="mt-5 font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight text-foreground sm:mt-6 sm:text-5xl">
            {profile.name}
          </h1>
          {(profile.jobTitle || profile.company) && (
            <p className="mt-2 text-sm tracking-wide text-foreground/70">
              {[profile.jobTitle, profile.company].filter(Boolean).join(" · ")}
            </p>
          )}
          {profile.industry && (
            <p className="mt-1 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
              {profile.industry}
            </p>
          )}
          {profile.bio && (
            <p className="mx-auto mt-5 max-w-md whitespace-pre-wrap text-[15px] leading-relaxed text-foreground/75 sm:mt-6 sm:text-sm">
              {profile.bio}
            </p>
          )}

          <div
            className="mx-auto mt-8 h-px w-12 bg-foreground/30 sm:mt-10"
            aria-hidden
          />
        </header>

        <div className="mt-8 sm:mt-10">
          <div className="mb-6 text-center sm:mb-8">
            <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-muted-foreground">
              Demande de connexion
            </p>
            <h2 className="mt-3 font-[family-name:var(--font-display)] text-xl font-medium tracking-tight sm:text-2xl">
              Présentez-vous
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Toutes les demandes sont lues. Soyez précis et concis.
            </p>
          </div>

          {formStructure.length > 0 ? (
            <DynamicSubmissionForm
              userId={profile.id}
              schema={formStructure}
            />
          ) : (
            <p className="rounded-md border border-dashed bg-muted/30 p-8 text-center text-sm text-muted-foreground">
              {profile.name} n&apos;accepte pas de demandes pour le moment.
            </p>
          )}
        </div>

        <footer className="mt-12 text-center sm:mt-16">
          <p className="text-[11px] uppercase tracking-[0.22em] text-muted-foreground/70">
            linkedin-gatekeeper · /u/{profile.profileSlug}
          </p>
        </footer>
      </div>
    </main>
  );
}
