/**
 * Configuration centrale des règles de scoring.
 *
 * Modifier les poids ici suffit à ajuster le scoring : la logique
 * d'application vit dans `scoring.ts`.
 */

export const SCORING_WEIGHTS = {
  /** "Opportunité d'affaires" ET enjeu > seuil */
  affairesHighStakes: 50,
  /** "Stage" ET école dans la liste Top Tier */
  stageTopTierSchool: 20,
  /** Message libre trop court */
  shortMessage: -10,
  /** Détection d'urgence via mots-clés ou champ explicite */
  urgencyHigh: 15,
  urgencyMedium: 5,
  urgencyLow: 0,
} as const;

/** Seuil (en euros) au-delà duquel un enjeu d'affaires est considéré "fort". */
export const BUSINESS_OPPORTUNITY_THRESHOLD_EUR = 100_000;

/** Longueur minimale (caractères) d'un message libre pour ne pas être pénalisé. */
export const SHORT_MESSAGE_THRESHOLD = 50;

/**
 * Liste des écoles/universités "Top Tier".
 * La comparaison est insensible à la casse et utilise un `includes`,
 * donc "ESSEC Business School" matchera "essec".
 */
export const TOP_TIER_SCHOOLS = [
  "essec",
  "hec",
  "escp",
  "edhec",
  "em lyon",
  "polytechnique",
  "x ",
  "ens ",
  "ens-",
  "sciences po",
  "centrale",
  "mines",
  "ponts",
  "insead",
  "dauphine",
] as const;

/**
 * Mots-clés français/anglais utilisés pour détecter le niveau d'urgence
 * dans un texte libre. La détection s'arrête au premier niveau qui matche
 * (high > medium > low).
 */
export const URGENCY_KEYWORDS = {
  high: [
    "urgent",
    "urgence",
    "asap",
    "immédiat",
    "immediat",
    "tout de suite",
    "dès que possible",
    "des que possible",
    "au plus vite",
    "critique",
  ],
  medium: [
    "rapidement",
    "vite",
    "deadline",
    "bientôt",
    "bientot",
    "prochainement",
    "sous peu",
    "cette semaine",
  ],
} as const;
