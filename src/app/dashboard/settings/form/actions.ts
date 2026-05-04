"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import {
  parseFormSchema,
  type FormFieldSchema,
} from "@/lib/form-schema";

export async function saveFormSchema(
  profileId: string,
  fields: FormFieldSchema[],
) {
  const validated = parseFormSchema(JSON.stringify(fields));

  const profile = await prisma.userProfile.update({
    where: { id: profileId },
    data: {
      formStructure: JSON.stringify(validated),
    },
    select: { profileSlug: true },
  });

  revalidatePath("/dashboard/settings/form");
  revalidatePath(`/u/${profile.profileSlug}`);

  return { fieldCount: validated.length };
}
