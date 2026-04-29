import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUTS = ["en_attente", "accepte", "refuse", "transfere"] as const;
type Statut = (typeof STATUTS)[number];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const statut = body?.statut as Statut | undefined;

  if (!statut || !STATUTS.includes(statut)) {
    return Response.json({ error: "Statut invalide." }, { status: 400 });
  }

  try {
    const submission = await prisma.submission.update({
      where: { id },
      data: { statut },
    });
    return Response.json(submission);
  } catch {
    return Response.json({ error: "Demande introuvable." }, { status: 404 });
  }
}
