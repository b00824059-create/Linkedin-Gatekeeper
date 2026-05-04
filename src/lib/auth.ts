import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { uniqueProfileSlug } from "@/lib/slugify";
import type { UserProfile } from "@/generated/prisma/client";

/**
 * Look up (or lazily create) the UserProfile for the signed-in Clerk user.
 *
 * Lazy creation lets us avoid a Clerk webhook in dev — every protected page
 * goes through this helper, so the profile is materialised on first visit.
 * Redirects to /sign-in when no Clerk session exists.
 */
export async function ensureUserProfile(): Promise<UserProfile> {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");

  const existing = await prisma.userProfile.findUnique({
    where: { clerkUserId: userId },
  });
  if (existing) return existing;

  const user = await currentUser();
  if (!user) redirect("/sign-in");

  const fullName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    user.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "Utilisateur";

  const profileSlug = await uniqueProfileSlug(fullName);

  return prisma.userProfile.create({
    data: {
      clerkUserId: userId,
      name: fullName,
      profileSlug,
    },
  });
}
