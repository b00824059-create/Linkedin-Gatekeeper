export type Priority = "high" | "medium" | "low";

export const PRIORITIES: Priority[] = ["high", "medium", "low"];

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
};

/**
 * Score floor associated with each priority level. When a rule matches,
 * the submission's score is pushed to at least this value, which in turn
 * drives the inbox folder via classify() in submissions.ts:
 *   - 70+ → Prioritaires
 *   - 30-69 → À revoir
 *   - <30  → Archives / Bruit
 */
export const PRIORITY_FLOOR: Record<Priority, number> = {
  high: 85,
  medium: 55,
  low: 20,
};

export const PRIORITY_BADGE_CLASS: Record<Priority, string> = {
  high: "bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900",
  medium:
    "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-900",
  low: "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:border-neutral-800",
};

export type RuleOperator = "equals_any" | "contains_any";

export const OPERATORS: RuleOperator[] = ["contains_any", "equals_any"];

export const OPERATOR_LABELS: Record<RuleOperator, string> = {
  equals_any: "est exactement",
  contains_any: "contient",
};

export type PriorityRule = {
  field: string;
  operator: RuleOperator;
  values: string[];
  priority: Priority;
};

export function parsePriorityRules(
  json: string | null | undefined,
): PriorityRule[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr
      .map(sanitizeRule)
      .filter((r): r is PriorityRule => r !== null);
  } catch {
    return [];
  }
}

function sanitizeRule(raw: unknown): PriorityRule | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  if (typeof r.field !== "string" || r.field.trim().length === 0) return null;
  if (r.operator !== "equals_any" && r.operator !== "contains_any") return null;
  if (r.priority !== "high" && r.priority !== "medium" && r.priority !== "low")
    return null;

  const values = Array.isArray(r.values)
    ? r.values
        .filter((v): v is string => typeof v === "string")
        .map((v) => v.trim())
        .filter((v) => v.length > 0)
    : [];
  if (values.length === 0) return null;

  return {
    field: r.field.trim(),
    operator: r.operator,
    values,
    priority: r.priority,
  };
}

export function matchRule(
  values: Record<string, string>,
  rule: PriorityRule,
): boolean {
  const v = values[rule.field];
  if (typeof v !== "string" || v.length === 0) return false;

  if (rule.operator === "equals_any") {
    return rule.values.some((rv) => rv === v);
  }
  const lower = v.toLowerCase();
  return rule.values.some((rv) => lower.includes(rv.toLowerCase()));
}

export type RuleApplication = {
  score: number;
  matched: PriorityRule[];
  reasons: string[];
};

export function applyPriorityRules(
  values: Record<string, string>,
  rules: PriorityRule[],
): RuleApplication {
  let score = 0;
  const matched: PriorityRule[] = [];
  const reasons: string[] = [];

  for (const rule of rules) {
    if (!matchRule(values, rule)) continue;
    matched.push(rule);
    const floor = PRIORITY_FLOOR[rule.priority];
    if (floor > score) score = floor;
    reasons.push(
      `${rule.field} ${OPERATOR_LABELS[rule.operator]} «${rule.values.join(" / ")}» → ${PRIORITY_LABELS[rule.priority]}`,
    );
  }

  return { score, matched, reasons };
}
