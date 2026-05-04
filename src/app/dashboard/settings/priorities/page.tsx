import { connection } from "next/server";
import { ensureUserProfile } from "@/lib/auth";
import {
  fieldName,
  parseFormSchema,
  uniqueFieldNames,
} from "@/lib/form-schema";
import { parsePriorityRules } from "@/lib/priority-rules";
import { Navbar } from "@/components/navbar";
import {
  PriorityRulesEditor,
  type AvailableField,
} from "./priority-rules-editor";

export default async function PrioritiesPage() {
  await connection();
  const profile = await ensureUserProfile();

  const initialRules = parsePriorityRules(profile.scoringRules);
  const fields = parseFormSchema(profile.formStructure);
  const namesByField = uniqueFieldNames(fields);
  const availableFields: AvailableField[] = fields.map((f) => ({
    name: namesByField.get(f) ?? fieldName(f.label),
    label: f.label,
    type: f.type,
    options: f.options ?? [],
  }));

  return (
    <main className="flex min-h-[100dvh] flex-col bg-background">
      <Navbar profileSlug={profile.profileSlug} profileName={profile.name} />

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Critères de priorité
          </h1>
          <p className="text-sm text-muted-foreground">
            Profil :{" "}
            <span className="font-medium text-foreground">{profile.name}</span>{" "}
            · /u/{profile.profileSlug}
          </p>
          <p className="text-sm text-muted-foreground">
            Chaque règle, lorsqu&apos;elle est satisfaite par une demande
            entrante, force un score plancher qui détermine son dossier dans
            l&apos;inbox :{" "}
            <span className="font-medium text-foreground">Haute → 85</span>,{" "}
            <span className="font-medium text-foreground">Moyenne → 55</span>,{" "}
            <span className="font-medium text-foreground">Basse → 20</span>. Les
            règles sont combinées par maximum (la plus haute priorité gagne).
          </p>
        </div>
        <PriorityRulesEditor
          profileId={profile.id}
          initialRules={initialRules}
          availableFields={availableFields}
        />
      </div>
    </main>
  );
}
