import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Non authentifié." }, { status: 401 });
  }

  const profile = await prisma.userProfile.findUnique({
    where: { clerkUserId: userId },
    select: { id: true },
  });
  if (!profile) {
    return Response.json({ count: 0 });
  }

  const count = await prisma.submission.count({
    where: { userId: profile.id },
  });

  return Response.json({ count });
}
