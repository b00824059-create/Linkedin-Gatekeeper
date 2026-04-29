import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold tracking-tight">
        LinkedIn Gatekeeper
      </h1>
      <p className="max-w-md text-center text-muted-foreground">
        Filtrez intelligemment vos demandes de connexion LinkedIn. Partagez
        votre lien, recevez des candidatures qualifiées.
      </p>
      <div className="flex gap-4">
        <Link href="/dashboard" className={buttonVariants()}>
          Dashboard
        </Link>
        <Link
          href="/form/demo"
          className={buttonVariants({ variant: "outline" })}
        >
          Voir le formulaire
        </Link>
      </div>
    </main>
  );
}
