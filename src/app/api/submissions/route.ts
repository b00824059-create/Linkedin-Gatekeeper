import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeScore, type Objet } from "@/lib/scoring";
import {
  applyPriorityRules,
  parsePriorityRules,
} from "@/lib/priority-rules";

const OBJETS = ["stage", "affaires", "networking", "autre"] as const satisfies readonly Objet[];

export async function GET() {
  const submissions = await prisma.submission.findMany({
    orderBy: { createdAt: "desc" },
  });
  return Response.json(submissions);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { nom, email, objet, userId, details } = body as {
    nom?: string;
    email?: string;
    objet?: Objet;
    userId?: string;
    details?: Record<string, string | undefined>;
  };

  if (!nom || !email || !userId || !objet || !OBJETS.includes(objet)) {
    return Response.json(
      { error: "Champs requis manquants ou objet invalide." },
      { status: 400 }
    );
  }

  const d = details ?? {};
  const ecole = d.ecole ?? null;
  const raisonDemande = d.raisonDemande ?? null;
  const experience =
    objet === "stage" && d.specialisation ? d.specialisation : null;

  const metadataObj: Record<string, string> = {};
  for (const [k, v] of Object.entries(d)) {
    if (k === "ecole" || k === "raisonDemande" || k === "specialisation")
      continue;
    if (typeof v === "string" && v.length > 0) metadataObj[k] = v;
  }

  const profile = await prisma.userProfile.findUnique({
    where: { id: userId },
    select: { scoringRules: true },
  });
  const rules = parsePriorityRules(profile?.scoringRules);

  const valueMap: Record<string, string> = {
    nom,
    email,
    objet,
    ...(ecole ? { ecole } : {}),
    ...(experience ? { experience } : {}),
    ...(raisonDemande ? { raisonDemande } : {}),
    ...metadataObj,
  };
  const ruleResult = applyPriorityRules(valueMap, rules);

  const heuristic = computeScore({
    objet,
    ecole,
    raisonDemande,
    metadata: metadataObj,
  });

  const finalScore = Math.max(heuristic.score, ruleResult.score);
  const reasons = [...heuristic.reasons, ...ruleResult.reasons];

  const finalMetadata = {
    ...metadataObj,
    urgency: heuristic.urgency,
    scoreReasons: reasons.join(" | "),
    matchedRules: String(ruleResult.matched.length),
  };

  const submission = await prisma.submission.create({
    data: {
      nom,
      email,
      objet,
      ecole,
      experience,
      raisonDemande,
      metadata: JSON.stringify(finalMetadata),
      scorePertinence: finalScore,
      userId,
    },
  });

  return Response.json(submission, { status: 201 });
}
