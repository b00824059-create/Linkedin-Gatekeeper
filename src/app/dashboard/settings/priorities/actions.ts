"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  parsePriorityRules,
  type PriorityRule,
} from "@/lib/priority-rules";

export async function saveScoringRules(
  profileId: string,
  rules: PriorityRule[],
) {
  const validated = parsePriorityRules(JSON.stringify(rules));

  await prisma.userProfile.update({
    where: { id: profileId },
    data: {
      scoringRules: validated.length > 0 ? JSON.stringify(validated) : null,
    },
  });

  revalidatePath("/dashboard/settings/priorities");
  revalidatePath("/dashboard");

  return { ruleCount: validated.length };
}
