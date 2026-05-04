import type { Submission } from "@/generated/prisma/client";

export type FolderId = "prioritaires" | "a_revoir" | "archives";

export const FOLDERS: { id: FolderId; label: string; description: string }[] = [
  {
    id: "prioritaires",
    label: "Prioritaires",
    description: "Forts enjeux ou profils à fort potentiel.",
  },
  {
    id: "a_revoir",
    label: "À revoir",
    description: "Demandes sérieuses, à qualifier.",
  },
  {
    id: "archives",
    label: "Archives / Bruit",
    description: "Hors critères ou peu qualifiées.",
  },
];

export function isFolderId(value: string | undefined): value is FolderId {
  return (
    value === "prioritaires" || value === "a_revoir" || value === "archives"
  );
}

export type ParsedMetadata = Record<string, string>;

export function parseMetadata(
  metadata: string | null | undefined,
): ParsedMetadata {
  if (!metadata) return {};
  try {
    const parsed = JSON.parse(metadata);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: ParsedMetadata = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string") out[k] = v;
      }
      return out;
    }
  } catch {
    // ignore malformed metadata
  }
  return {};
}

const HIGH_STAKES_THRESHOLD = 50_000;
const TOP_SCORE = 70;
const NOISE_SCORE = 30;

export function classify(sub: Submission): FolderId {
  if (sub.statut !== "en_attente") return "archives";

  if (sub.scorePertinence >= TOP_SCORE) return "prioritaires";

  const meta = parseMetadata(sub.metadata);

  if (sub.objet === "affaires") {
    const enjeu = Number.parseInt(meta.tailleEnjeu ?? "", 10);
    const isHighStakes = !Number.isNaN(enjeu) && enjeu >= HIGH_STAKES_THRESHOLD;
    if (isHighStakes || meta.urgence === "elevee") return "prioritaires";
    return "a_revoir";
  }

  if (sub.scorePertinence > 0 && sub.scorePertinence < NOISE_SCORE)
    return "archives";

  if (sub.objet === "stage" || sub.objet === "networking") return "a_revoir";

  return "archives";
}

export const OBJET_LABELS: Record<string, string> = {
  stage: "Étudiant",
  affaires: "Affaires",
  networking: "Networking",
  autre: "Autre",
};

export const OBJET_BADGE_CLASS: Record<string, string> = {
  stage:
    "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-900",
  affaires:
    "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200 dark:border-green-900",
  networking:
    "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-900",
  autre:
    "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-800",
};

export const STATUT_LABELS: Record<string, string> = {
  en_attente: "En attente",
  accepte: "Accepté",
  refuse: "Refusé",
  transfere: "Transféré",
};

export const STATUT_BADGE_CLASS: Record<string, string> = {
  en_attente:
    "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:border-yellow-900",
  accepte:
    "bg-green-100 text-green-800 border-green-200 dark:bg-green-950 dark:text-green-200 dark:border-green-900",
  refuse:
    "bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900",
  transfere:
    "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-900",
};

export const URGENCE_LABELS: Record<string, string> = {
  faible: "Faible",
  moyenne: "Moyenne",
  elevee: "Élevée",
};

export type CategoryId = "all" | "pro" | "perso";

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: "all", label: "Tout" },
  { id: "pro", label: "Pro" },
  { id: "perso", label: "Perso" },
];

export function isCategoryId(value: string | undefined): value is CategoryId {
  return value === "all" || value === "pro" || value === "perso";
}

export function categoryOf(objet: string): "pro" | "perso" {
  return objet === "affaires" || objet === "networking" ? "pro" : "perso";
}

export function scorePillClass(score: number): string {
  if (score >= 70)
    return "bg-green-100 text-green-800 ring-1 ring-green-200/60 dark:bg-green-950 dark:text-green-200 dark:ring-green-900";
  if (score >= 30)
    return "bg-amber-100 text-amber-800 ring-1 ring-amber-200/60 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900";
  if (score > 0)
    return "bg-red-100 text-red-700 ring-1 ring-red-200/60 dark:bg-red-950 dark:text-red-200 dark:ring-red-900";
  return "bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200/60 dark:bg-neutral-900 dark:text-neutral-400 dark:ring-neutral-800";
}
