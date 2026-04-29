import {
  BUSINESS_OPPORTUNITY_THRESHOLD_EUR,
  SCORING_WEIGHTS,
  SHORT_MESSAGE_THRESHOLD,
  TOP_TIER_SCHOOLS,
  URGENCY_KEYWORDS,
} from "./scoring-rules";

export type Objet = "stage" | "affaires" | "networking" | "autre";
export type UrgencyLevel = "high" | "medium" | "low";

export type ScoreInput = {
  objet: Objet;
  ecole?: string | null;
  raisonDemande?: string | null;
  metadata?: Record<string, string>;
};

export type ScoreBreakdown = {
  score: number;
  urgency: UrgencyLevel;
  reasons: string[];
};

function isTopTierSchool(ecole: string | null | undefined): boolean {
  if (!ecole) return false;
  const n = ecole.toLowerCase();
  return TOP_TIER_SCHOOLS.some((s) => n.includes(s));
}

/**
 * Détecte le niveau d'urgence d'une demande.
 *
 * Stratégie légère, sans appel LLM :
 * 1. Si un champ `urgence` explicite existe (formulaire "affaires"), il fait foi.
 * 2. Sinon, recherche de mots-clés dans le message libre (`raisonDemande`).
 *
 * Pour passer plus tard à une détection IA, remplacer ce corps par un
 * appel à un modèle classifieur — la signature reste stable.
 */
export function detectUrgency(input: ScoreInput): UrgencyLevel {
  const explicit = input.metadata?.urgence?.toLowerCase();
  if (explicit === "elevee" || explicit === "élevée") return "high";
  if (explicit === "moyenne") return "medium";
  if (explicit === "faible") return "low";

  const text = (input.raisonDemande ?? "").toLowerCase();
  if (!text) return "low";
  if (URGENCY_KEYWORDS.high.some((k) => text.includes(k))) return "high";
  if (URGENCY_KEYWORDS.medium.some((k) => text.includes(k))) return "medium";
  return "low";
}

function urgencyWeight(level: UrgencyLevel): number {
  if (level === "high") return SCORING_WEIGHTS.urgencyHigh;
  if (level === "medium") return SCORING_WEIGHTS.urgencyMedium;
  return SCORING_WEIGHTS.urgencyLow;
}

export function computeScore(input: ScoreInput): ScoreBreakdown {
  let score = 0;
  const reasons: string[] = [];

  if (input.objet === "affaires") {
    const taille = Number(input.metadata?.tailleEnjeu);
    if (
      Number.isFinite(taille) &&
      taille > BUSINESS_OPPORTUNITY_THRESHOLD_EUR
    ) {
      score += SCORING_WEIGHTS.affairesHighStakes;
      reasons.push(
        `Enjeu > ${BUSINESS_OPPORTUNITY_THRESHOLD_EUR.toLocaleString("fr-FR")}€ (+${SCORING_WEIGHTS.affairesHighStakes})`,
      );
    }
  }

  if (input.objet === "stage" && isTopTierSchool(input.ecole)) {
    score += SCORING_WEIGHTS.stageTopTierSchool;
    reasons.push(`École Top Tier (+${SCORING_WEIGHTS.stageTopTierSchool})`);
  }

  const message = input.raisonDemande ?? "";
  if (message.length > 0 && message.length < SHORT_MESSAGE_THRESHOLD) {
    score += SCORING_WEIGHTS.shortMessage;
    reasons.push(
      `Message court (<${SHORT_MESSAGE_THRESHOLD} car.) (${SCORING_WEIGHTS.shortMessage})`,
    );
  }

  const urgency = detectUrgency(input);
  const delta = urgencyWeight(urgency);
  if (delta !== 0) {
    score += delta;
    reasons.push(`Urgence ${urgency} (${delta > 0 ? "+" : ""}${delta})`);
  }

  return { score, urgency, reasons };
}
