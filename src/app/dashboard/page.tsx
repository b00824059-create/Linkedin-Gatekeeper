import { Fragment } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { connection } from "next/server";
import {
  Archive,
  ArrowLeft,
  Briefcase,
  ExternalLink,
  GraduationCap,
  Inbox,
  type LucideIcon,
  Mail,
  MessageCircle,
  Star,
  User,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ensureUserProfile } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CATEGORIES,
  FOLDERS,
  OBJET_BADGE_CLASS,
  OBJET_LABELS,
  STATUT_BADGE_CLASS,
  STATUT_LABELS,
  URGENCE_LABELS,
  type CategoryId,
  categoryOf,
  classify,
  isCategoryId,
  isFolderId,
  parseMetadata,
  type FolderId,
  type ParsedMetadata,
} from "@/lib/submissions";
import { Navbar } from "@/components/navbar";
import { QuickActions } from "./quick-actions";
import { InboxList, type ListMessage, ScorePill } from "./inbox-list";
import { BioLinkCard } from "./bio-link-card";
import { NewMessagePoller } from "./new-message-poller";

type Submission = Awaited<
  ReturnType<typeof prisma.submission.findMany>
>[number];

type EnrichedSubmission = Submission & {
  folder: FolderId;
  meta: ParsedMetadata;
};

const folderIcon: Record<FolderId, LucideIcon> = {
  prioritaires: Star,
  a_revoir: Inbox,
  archives: Archive,
};

const objetIcon: Record<string, LucideIcon> = {
  stage: GraduationCap,
  affaires: Briefcase,
  networking: Users,
  autre: MessageCircle,
};

const categoryIcon: Record<CategoryId, LucideIcon> = {
  all: Mail,
  pro: Briefcase,
  perso: User,
};

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const longDateFormatter = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ folder?: string; id?: string; type?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const folder: FolderId = isFolderId(sp.folder) ? sp.folder : "prioritaires";
  const category: CategoryId = isCategoryId(sp.type) ? sp.type : "all";

  const profile = await ensureUserProfile();
  const [submissions, requestHeaders] = await Promise.all([
    prisma.submission.findMany({
      where: { userId: profile.id },
      orderBy: { createdAt: "desc" },
    }),
    headers(),
  ]);

  const bioPath = `/u/${profile.profileSlug}`;
  const publicUrl = `${resolveOrigin(requestHeaders)}${bioPath}`;

  const classified: EnrichedSubmission[] = submissions.map((s) => ({
    ...s,
    folder: classify(s),
    meta: parseMetadata(s.metadata),
  }));

  const inCategory =
    category === "all"
      ? classified
      : classified.filter((s) => categoryOf(s.objet) === category);

  const counts: Record<FolderId, number> = {
    prioritaires: 0,
    a_revoir: 0,
    archives: 0,
  };
  for (const s of inCategory) counts[s.folder]++;

  const categoryCounts: Record<CategoryId, number> = {
    all: classified.length,
    pro: classified.filter((s) => categoryOf(s.objet) === "pro").length,
    perso: classified.filter((s) => categoryOf(s.objet) === "perso").length,
  };

  const inFolder = inCategory.filter((s) => s.folder === folder);
  const selected = sp.id
    ? (classified.find((s) => s.id === sp.id) ?? inFolder[0])
    : inFolder[0];
  const hasSelectionFromUrl = Boolean(sp.id);

  const listMessages: ListMessage[] = inFolder.map((s) => ({
    id: s.id,
    nom: s.nom,
    email: s.email,
    objet: s.objet,
    ecole: s.ecole,
    experience: s.experience,
    raisonDemande: s.raisonDemande,
    scorePertinence: s.scorePertinence,
    statut: s.statut,
    meta: s.meta,
    preview: previewText(s),
    dateShort: dateFormatter.format(s.createdAt),
    dateLong: longDateFormatter.format(s.createdAt),
  }));

  return (
    <main className="flex h-[100dvh] flex-col bg-background">
      <Navbar profileSlug={profile.profileSlug} profileName={profile.name} />
      <NewMessagePoller initialCount={submissions.length} />
      <BioLinkCard publicUrl={publicUrl} bioPath={bioPath} />

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(320px,420px)_1fr]">
        <aside
          className={cn(
            "min-h-0 flex-col border-r bg-muted/20 md:flex",
            hasSelectionFromUrl ? "hidden md:flex" : "flex",
          )}
        >
          <nav className="flex gap-1 border-b p-2">
            {FOLDERS.map((f) => {
              const Icon = folderIcon[f.id];
              const active = f.id === folder;
              return (
                <Link
                  key={f.id}
                  href={`/dashboard?folder=${f.id}&type=${category}`}
                  aria-current={active ? "page" : undefined}
                  title={f.description}
                  className={cn(
                    "flex flex-1 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-background shadow-xs ring-1 ring-border"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{f.label}</span>
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 text-[11px] tabular-nums",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {counts[f.id]}
                  </span>
                </Link>
              );
            })}
          </nav>

          <div
            role="tablist"
            aria-label="Filtrer par type de demande"
            className="flex items-center gap-1 border-b bg-background/60 px-2 py-1.5"
          >
            {CATEGORIES.map((c) => {
              const Icon = categoryIcon[c.id];
              const active = c.id === category;
              return (
                <Link
                  key={c.id}
                  href={`/dashboard?folder=${folder}&type=${c.id}`}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                    active
                      ? "bg-foreground/[0.06] text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.label}
                  <span
                    className={cn(
                      "rounded-full px-1 text-[10px] tabular-nums",
                      active
                        ? "bg-foreground/10 text-foreground"
                        : "text-muted-foreground/70",
                    )}
                  >
                    {categoryCounts[c.id]}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <InboxList
              messages={listMessages}
              folder={folder}
              selectedId={selected?.id}
            />
          </div>
        </aside>

        <section
          className={cn(
            "min-h-0 overflow-y-auto md:block",
            hasSelectionFromUrl ? "block" : "hidden",
          )}
        >
          {selected ? (
            <DetailView
              submission={selected}
              folder={folder}
              category={category}
            />
          ) : (
            <EmptyDetail />
          )}
        </section>
      </div>
    </main>
  );
}

function resolveOrigin(h: Awaited<ReturnType<typeof headers>>): string {
  const envBase = process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, "");
  if (envBase) return envBase;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return "";
  const proto =
    h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function previewText(s: EnrichedSubmission): string {
  if (s.raisonDemande) return s.raisonDemande;
  if (s.objet === "stage") {
    return [s.experience, s.meta.anneeDiplome, s.ecole]
      .filter(Boolean)
      .join(" · ");
  }
  if (s.objet === "affaires") {
    const enjeu = s.meta.tailleEnjeu
      ? `${Number(s.meta.tailleEnjeu).toLocaleString("fr-FR")} €`
      : null;
    return [s.meta.entreprise, enjeu].filter(Boolean).join(" · ");
  }
  if (s.objet === "networking") return s.meta.linkedinUrl ?? "";
  return "";
}

function EmptyDetail() {
  return (
    <div className="flex h-full items-center justify-center p-8 text-center text-sm text-muted-foreground">
      Sélectionnez une demande pour la consulter.
    </div>
  );
}

function DetailView({
  submission: s,
  folder,
  category,
}: {
  submission: EnrichedSubmission;
  folder: FolderId;
  category: CategoryId;
}) {
  const Icon = objetIcon[s.objet] ?? MessageCircle;
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6 p-4 sm:p-8">
      <Link
        href={`/dashboard?folder=${folder}&type=${category}`}
        className={cn(
          buttonVariants({ variant: "ghost", size: "sm" }),
          "-ml-2 self-start md:hidden",
        )}
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à la liste
      </Link>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className={cn("gap-1 border", OBJET_BADGE_CLASS[s.objet])}
          >
            <Icon className="size-3!" />
            {OBJET_LABELS[s.objet] ?? s.objet}
          </Badge>
          <Badge
            variant="outline"
            className={cn("border", STATUT_BADGE_CLASS[s.statut])}
          >
            {STATUT_LABELS[s.statut] ?? s.statut}
          </Badge>
          <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
            Score
            <ScorePill score={s.scorePertinence} size="lg" />
          </span>
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{s.nom}</h2>
          <a
            href={`mailto:${s.email}`}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {s.email}
          </a>
        </div>
        <p className="text-xs text-muted-foreground">
          Reçu le {longDateFormatter.format(s.createdAt)}
        </p>
      </header>

      <QuickActions
        folder={folder}
        submission={{
          id: s.id,
          nom: s.nom,
          email: s.email,
          objet: s.objet,
          ecole: s.ecole,
          experience: s.experience,
          raisonDemande: s.raisonDemande,
          statut: s.statut,
        }}
      />

      <DetailFields submission={s} />
    </article>
  );
}

function DetailFields({ submission: s }: { submission: EnrichedSubmission }) {
  const meta = s.meta;
  const rows: { label: string; value: React.ReactNode }[] = [];

  if (s.objet === "stage") {
    if (s.ecole) rows.push({ label: "École", value: s.ecole });
    if (meta.anneeDiplome)
      rows.push({ label: "Année de diplôme", value: meta.anneeDiplome });
    if (s.experience)
      rows.push({ label: "Spécialisation", value: s.experience });
    if (meta.cvUrl)
      rows.push({ label: "CV", value: <ExternalAnchor href={meta.cvUrl} /> });
  } else if (s.objet === "affaires") {
    if (meta.entreprise)
      rows.push({ label: "Entreprise", value: meta.entreprise });
    if (meta.tailleEnjeu)
      rows.push({
        label: "Taille de l'enjeu",
        value: `${Number(meta.tailleEnjeu).toLocaleString("fr-FR")} €`,
      });
    if (meta.urgence)
      rows.push({
        label: "Urgence",
        value: URGENCE_LABELS[meta.urgence] ?? meta.urgence,
      });
  } else if (s.objet === "networking") {
    if (meta.linkedinUrl)
      rows.push({
        label: "Profil LinkedIn",
        value: <ExternalAnchor href={meta.linkedinUrl} />,
      });
  }

  return (
    <div className="space-y-6 rounded-lg border bg-card p-4 shadow-xs sm:p-6">
      {rows.length > 0 && (
        <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-3 text-sm sm:grid-cols-[140px_1fr] sm:gap-x-4">
          {rows.map((r) => (
            <Fragment key={r.label}>
              <dt className="text-muted-foreground">{r.label}</dt>
              <dd className="min-w-0 font-medium">{r.value}</dd>
            </Fragment>
          ))}
        </dl>
      )}
      {s.raisonDemande && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Message
          </h3>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {s.raisonDemande}
          </p>
        </div>
      )}
      {rows.length === 0 && !s.raisonDemande && (
        <p className="text-sm text-muted-foreground">
          Aucun détail supplémentaire.
        </p>
      )}
    </div>
  );
}

function ExternalAnchor({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 truncate text-primary underline-offset-4 hover:underline"
    >
      <span className="truncate">{href}</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  );
}
