import { SubmissionForm } from "./submission-form";

export default async function FormPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight">
            Demande de connexion
          </h1>
          <p className="mt-2 text-muted-foreground">
            Remplissez ce formulaire pour envoyer votre demande de connexion
            LinkedIn.
          </p>
        </div>
        <SubmissionForm userId={userId} />
      </div>
    </main>
  );
}
