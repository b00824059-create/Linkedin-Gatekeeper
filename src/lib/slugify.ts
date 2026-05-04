import { prisma } from "@/lib/prisma";

const MAX_SLUG_LEN = 60;

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LEN);
  return base.length > 0 ? base : "user";
}

export async function uniqueProfileSlug(name: string): Promise<string> {
  const base = slugify(name);
  let candidate = base;
  let n = 2;
  while (await prisma.userProfile.findUnique({ where: { profileSlug: candidate } })) {
    const suffix = `-${n++}`;
    candidate = `${base.slice(0, MAX_SLUG_LEN - suffix.length)}${suffix}`;
  }
  return candidate;
}
