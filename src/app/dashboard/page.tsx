import { Fragment } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  Archive,
  Briefcase,
  ExternalLink,
  GraduationCap,
  Inbox,
  type LucideIcon,
  MessageCircle,
  Star,
  Users,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  FOLDERS,
  OBJET_BADGE_CLASS,
  OBJET_LABELS,
  STATUT_BADGE_CLASS,
  STATUT_LABELS,
  URGENCE_LABELS,
  classify,
  isFolderId,
  parseMetadata,
  type FolderId,
  type ParsedMetadata,
} from "@/lib/submissions";
import { QuickActions } from "./quick-actions";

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
  searchParams: Promise<{ folder?: string; id?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const folder: FolderId = isFolderId(sp.folder) ? sp.folder : "prioritaires";

  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
  });

  const classified: EnrichedSubmission[] = submissions.map((s) => ({
    ...s,
    folder: classify(s),
    meta: parseMetadata(s.metadata),
  }));

  const counts: Record<FolderId, number> = {
    prioritaires: 0,
    a_revoir: 0,
    archives: 0,
  };
  for (const s of classified) counts[s.folder]++;

  const inFolder = classified.filter((s) => s.folder === folder);
  const selected = sp.id
    ? (classified.find((s) => s.id === sp.id) ?? inFolder[0])
    : inFolder[0];

  return (
    <main className="flex h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b px-6 py-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Boîte de réception
          </h1>
          <p className="text-xs text-muted-foreground">
            {submissions.length} demande{submissions.length > 1 ? "s" : ""} ·
            classement automatique par pertinence
          </p>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(320px,420px)_1fr]">
        <aside className="flex min-h-0 flex-col border-r bg-muted/20">
          <nav className="flex gap-1 border-b p-2">
            {FOLDERS.map((f) => {
              const Icon = folderIcon[f.id];
              const active = f.id === folder;
              return (
                <Link
                  key={f.id}
                  href={`/dashboard?folder=${f.id}`}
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

          <div className="min-h-0 flex-1 overflow-y-auto">
            {inFolder.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                Aucune demande dans ce dossier.
              </p>
            ) : (
              <ul className="divide-y">
                {inFolder.map((s) => (
                  <MessageRow
                    key={s.id}
                    submission={s}
                    folder={folder}
                    isSelected={s.id === selected?.id}
                  />
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className="min-h-0 overflow-y-auto">
          {selected ? (
            <DetailView submission={selected} folder={folder} />
          ) : (
            <EmptyDetail />
          )}
        </section>
      </div>
    </main>
  );
}

function MessageRow({
  submission: s,
  folder,
  isSelected,
}: {
  submission: EnrichedSubmission;
  folder: FolderId;
  isSelected: boolean;
}) {
  const Icon = objetIcon[s.objet] ?? MessageCircle;
  const preview = previewText(s);
  return (
    <li>
      <Link
        href={`/dashboard?folder=${folder}&id=${s.id}`}
        aria-current={isSelected ? "true" : undefined}
        className={cn(
          "flex flex-col gap-1.5 border-l-2 px-4 py-3 transition-colors",
          isSelected
            ? "border-l-primary bg-background"
            : "border-l-transparent hover:bg-muted/40",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{s.nom}</span>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {dateFormatter.format(s.createdAt)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={cn("gap-1 border", OBJET_BADGE_CLASS[s.objet])}
          >
            <Icon className="size-3!" />
            {OBJET_LABELS[s.objet] ?? s.objet}
          </Badge>
          <span className="truncate text-xs text-muted-foreground">
            {s.email}
          </span>
        </div>
        {preview && (
          <p className="line-clamp-1 text-xs text-muted-foreground">
            {preview}
          </p>
        )}
      </Link>
    </li>
  );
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
}: {
  submission: EnrichedSubmission;
  folder: FolderId;
}) {
  const Icon = objetIcon[s.objet] ?? MessageCircle;
  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6 p-8">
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
          <span className="ml-auto text-xs text-muted-foreground">
            Score de pertinence ·{" "}
            <span className="font-medium text-foreground">
              {s.scorePertinence}/100
            </span>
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
    <div className="space-y-6 rounded-lg border bg-card p-6 shadow-xs">
      {rows.length > 0 && (
        <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-3 text-sm">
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
