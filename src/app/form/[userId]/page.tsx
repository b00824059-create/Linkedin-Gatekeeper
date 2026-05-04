import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SubmissionForm } from "@/components/submission-form";

export default async function FormPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  return (
    <main className="flex min-h-screen flex-col bg-muted">
      <div className="px-4 pt-4 sm:px-6">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "text-muted-foreground hover:text-foreground",
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Accueil
        </Link>
      </div>
      <div className="flex flex-1 items-center justify-center p-4">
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
      </div>
    </main>
  );
}
