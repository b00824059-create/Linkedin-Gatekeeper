import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SignUp } from "@clerk/nextjs";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen flex-col bg-muted/30">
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
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <h1 className="font-[family-name:var(--font-display)] text-3xl font-medium tracking-tight">
              Créer un compte
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Filtrez vos demandes en quelques minutes.
            </p>
          </div>
          <div className="flex justify-center">
            <SignUp
              appearance={{
                elements: {
                  rootBox: "w-full",
                  card: "shadow-xs border bg-card rounded-lg",
                  headerTitle: "hidden",
                  headerSubtitle: "hidden",
                  footer: "hidden",
                },
                variables: {
                  colorPrimary: "oklch(0.205 0 0)",
                  borderRadius: "0.5rem",
                },
              }}
            />
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Déjà inscrit ?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Connectez-vous
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
