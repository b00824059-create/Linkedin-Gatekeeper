import { connection } from "next/server";
import { ensureUserProfile } from "@/lib/auth";
import { parseFormSchema } from "@/lib/form-schema";
import { Navbar } from "@/components/navbar";
import { SchemaEditor } from "./schema-editor";

export default async function FormSettingsPage() {
  await connection();
  const profile = await ensureUserProfile();

  const initialSchema = parseFormSchema(profile.formStructure);

  return (
    <main className="flex min-h-[100dvh] flex-col bg-background">
      <Navbar profileSlug={profile.profileSlug} profileName={profile.name} />

      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Personnaliser le formulaire
          </h1>
          <p className="text-sm text-muted-foreground">
            Profil :{" "}
            <span className="font-medium text-foreground">{profile.name}</span>{" "}
            · /u/{profile.profileSlug}
          </p>
          <p className="text-sm text-muted-foreground">
            Ajoutez, réorganisez ou supprimez les questions posées aux personnes
            qui vous écrivent. Les champs nom et email sont toujours présents.
          </p>
        </div>
        <SchemaEditor profileId={profile.id} initialSchema={initialSchema} />
      </div>
    </main>
  );
}
