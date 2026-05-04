"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  Briefcase,
  ExternalLink,
  GraduationCap,
  Info,
  type LucideIcon,
  Mail,
  MessageCircle,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  OBJET_BADGE_CLASS,
  OBJET_LABELS,
  STATUT_BADGE_CLASS,
  STATUT_LABELS,
  URGENCE_LABELS,
  scorePillClass,
  type FolderId,
  type ParsedMetadata,
} from "@/lib/submissions";

export type ListMessage = {
  id: string;
  nom: string;
  email: string;
  objet: string;
  ecole: string | null;
  experience: string | null;
  raisonDemande: string | null;
  scorePertinence: number;
  statut: string;
  meta: ParsedMetadata;
  preview: string;
  dateShort: string;
  dateLong: string;
};

const objetIcon: Record<string, LucideIcon> = {
  stage: GraduationCap,
  affaires: Briefcase,
  networking: Users,
  autre: MessageCircle,
};

export function InboxList({
  messages,
  folder,
  selectedId,
}: {
  messages: ListMessage[];
  folder: FolderId;
  selectedId?: string;
}) {
  const [drawerMessage, setDrawerMessage] = useState<ListMessage | null>(null);

  useEffect(() => {
    if (!drawerMessage) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDrawerMessage(null);
    }
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerMessage]);

  if (messages.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-muted-foreground">
        Aucune demande dans ce dossier.
      </p>
    );
  }

  return (
    <>
      <ul className="divide-y">
        {messages.map((m) => {
          const Icon = objetIcon[m.objet] ?? MessageCircle;
          const isSelected = m.id === selectedId;
          return (
            <li key={m.id} className="relative">
              <Link
                href={`/dashboard?folder=${folder}&id=${m.id}`}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "flex flex-col gap-1.5 border-l-2 px-4 py-3 pr-12 transition-colors",
                  isSelected
                    ? "border-l-primary bg-background"
                    : "border-l-transparent hover:bg-muted/40",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <ScorePill score={m.scorePertinence} />
                    <span className="truncate text-sm font-semibold">
                      {m.nom}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {m.dateShort}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className={cn("gap-1 border", OBJET_BADGE_CLASS[m.objet])}
                  >
                    <Icon className="size-3!" />
                    {OBJET_LABELS[m.objet] ?? m.objet}
                  </Badge>
                  <span className="truncate text-xs text-muted-foreground">
                    {m.email}
                  </span>
                </div>
                {m.preview && (
                  <p className="line-clamp-1 text-xs text-muted-foreground">
                    {m.preview}
                  </p>
                )}
              </Link>
              <button
                type="button"
                onClick={() => setDrawerMessage(m)}
                aria-label={`Voir les détails de la demande de ${m.nom}`}
                title="Détails"
                className="absolute right-3 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground opacity-60 transition-all hover:bg-muted hover:text-foreground hover:opacity-100 focus-visible:opacity-100"
              >
                <Info className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>

      <DetailsDrawer
        message={drawerMessage}
        onClose={() => setDrawerMessage(null)}
      />
    </>
  );
}

export function ScorePill({
  score,
  size = "sm",
}: {
  score: number;
  size?: "sm" | "lg";
}) {
  return (
    <span
      title={`Score de pertinence : ${score}/100`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tabular-nums",
        size === "sm"
          ? "h-5 min-w-[1.25rem] px-1 text-[10px]"
          : "h-7 min-w-[1.75rem] px-1.5 text-xs",
        scorePillClass(score),
      )}
    >
      {score}
    </span>
  );
}

function DetailsDrawer({
  message,
  onClose,
}: {
  message: ListMessage | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {message && (
        <Fragment key={message.id}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-black/40"
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label={`Détails de la demande de ${message.nom}`}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 280 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l bg-background shadow-2xl"
          >
            <DrawerContent message={message} onClose={onClose} />
          </motion.aside>
        </Fragment>
      )}
    </AnimatePresence>
  );
}

function DrawerContent({
  message: m,
  onClose,
}: {
  message: ListMessage;
  onClose: () => void;
}) {
  const Icon = objetIcon[m.objet] ?? MessageCircle;
  const rows = detailRows(m);
  return (
    <>
      <header className="flex items-start justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn("gap-1 border", OBJET_BADGE_CLASS[m.objet])}
            >
              <Icon className="size-3!" />
              {OBJET_LABELS[m.objet] ?? m.objet}
            </Badge>
            <Badge
              variant="outline"
              className={cn("border", STATUT_BADGE_CLASS[m.statut])}
            >
              {STATUT_LABELS[m.statut] ?? m.statut}
            </Badge>
            <ScorePill score={m.scorePertinence} size="lg" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight">{m.nom}</h2>
            <a
              href={`mailto:${m.email}`}
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              <Mail className="h-3.5 w-3.5" />
              {m.email}
            </a>
          </div>
          <p className="text-xs text-muted-foreground">Reçu le {m.dateLong}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="-mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        {rows.length > 0 && (
          <section>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Détails
            </h3>
            <dl className="grid grid-cols-[120px_1fr] gap-x-4 gap-y-2 text-sm">
              {rows.map((r) => (
                <Fragment key={r.label}>
                  <dt className="text-muted-foreground">{r.label}</dt>
                  <dd className="min-w-0 font-medium">{r.value}</dd>
                </Fragment>
              ))}
            </dl>
          </section>
        )}

        {m.raisonDemande && (
          <section className="mt-6">
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Motivation
            </h3>
            <p className="whitespace-pre-wrap rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed">
              {m.raisonDemande}
            </p>
          </section>
        )}

        {rows.length === 0 && !m.raisonDemande && (
          <p className="text-sm text-muted-foreground">
            Aucun détail supplémentaire pour cette demande.
          </p>
        )}
      </div>

      <footer className="border-t bg-muted/30 px-5 py-3">
        <Link
          href={`/dashboard?folder=${folderForCurrentURL()}&id=${m.id}`}
          onClick={onClose}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "w-full")}
        >
          Ouvrir dans la boîte
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </footer>
    </>
  );
}

function folderForCurrentURL(): string {
  if (typeof window === "undefined") return "prioritaires";
  const params = new URLSearchParams(window.location.search);
  return params.get("folder") ?? "prioritaires";
}

function detailRows(m: ListMessage): { label: string; value: React.ReactNode }[] {
  const meta = m.meta;
  const rows: { label: string; value: React.ReactNode }[] = [];

  if (m.objet === "stage") {
    if (m.ecole) rows.push({ label: "École", value: m.ecole });
    if (meta.anneeDiplome)
      rows.push({ label: "Année de diplôme", value: meta.anneeDiplome });
    if (m.experience)
      rows.push({ label: "Spécialisation", value: m.experience });
    if (meta.cvUrl)
      rows.push({ label: "CV", value: <ExternalAnchor href={meta.cvUrl} /> });
  } else if (m.objet === "affaires") {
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
  } else if (m.objet === "networking") {
    if (meta.linkedinUrl)
      rows.push({
        label: "Profil LinkedIn",
        value: <ExternalAnchor href={meta.linkedinUrl} />,
      });
  }

  for (const [k, v] of Object.entries(meta)) {
    if (
      k === "anneeDiplome" ||
      k === "cvUrl" ||
      k === "entreprise" ||
      k === "tailleEnjeu" ||
      k === "urgence" ||
      k === "linkedinUrl" ||
      k === "scoreReasons" ||
      k === "urgency"
    )
      continue;
    if (typeof v === "string" && v.length > 0)
      rows.push({ label: prettifyKey(k), value: v });
  }

  return rows;
}

function prettifyKey(k: string): string {
  return k
    .replace(/_/g, " ")
    .replace(/([A-Z])/g, " $1")
    .replace(/^\s+/, "")
    .replace(/^./, (c) => c.toUpperCase());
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
