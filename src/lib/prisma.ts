import { PrismaClient } from "@/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function createPrismaClient() {
  const adapter = new PrismaLibSql({
    url: process.env.DATABASE_URL!,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });
  return new PrismaClient({ adapter });
}

function isStale(client: PrismaClient | undefined): boolean {
  if (!client) return true;
  const c = client as unknown as Record<string, unknown>;
  return !c.userProfile || !c.submission;
}

export const prisma =
  process.env.NODE_ENV === "production"
    ? (globalForPrisma.prisma ?? createPrismaClient())
    : isStale(globalForPrisma.prisma)
      ? createPrismaClient()
      : globalForPrisma.prisma!;

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
