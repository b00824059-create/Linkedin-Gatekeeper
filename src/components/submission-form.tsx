"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Briefcase,
  Check,
  GraduationCap,
  MessageCircle,
  Users,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Objet = "stage" | "affaires" | "networking" | "autre";

const objetOptions = [
  {
    value: "stage" as const,
    label: "Demande de stage / emploi",
    description: "Étudiant ou jeune diplômé à la recherche d'une opportunité.",
    Icon: GraduationCap,
  },
  {
    value: "affaires" as const,
    label: "Opportunité d'affaires",
    description: "Partenariat, projet commercial, mandat à fort enjeu.",
    Icon: Briefcase,
  },
  {
    value: "networking" as const,
    label: "Networking / Expertise",
    description: "Échange ciblé sur un domaine d'expertise.",
    Icon: Users,
  },
  {
    value: "autre" as const,
    label: "Autre",
    description: "Une demande qui ne rentre dans aucune des autres catégories.",
    Icon: MessageCircle,
  },
];

const stepVariants = {
  enter: { opacity: 0, x: 24 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -24 },
};

const stepTransition = { duration: 0.28, ease: [0.22, 0.61, 0.36, 1] as const };

export function SubmissionForm({ userId }: { userId: string }) {
  const [step, setStep] = useState<"choose" | "details" | "done">("choose");
  const [objet, setObjet] = useState<Objet | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function pickObjet(value: Objet) {
    setObjet(value);
    setError(null);
    setStep("details");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!objet) return;
    setLoading(true);
    setError(null);

    const fd = new FormData(e.currentTarget);
    const get = (k: string) => {
      const v = fd.get(k);
      return typeof v === "string" && v.length > 0 ? v : undefined;
    };

    const details: Record<string, string | undefined> = {};
    if (objet === "stage") {
      details.ecole = get("ecole");
      details.anneeDiplome = get("anneeDiplome");
      details.specialisation = get("specialisation");
      details.cvUrl = get("cvUrl");
    } else if (objet === "affaires") {
      details.entreprise = get("entreprise");
      details.tailleEnjeu = get("tailleEnjeu");
      details.urgence = get("urgence");
    } else if (objet === "networking") {
      details.linkedinUrl = get("linkedinUrl");
      details.raisonDemande = get("raisonDemande");
    } else {
      details.raisonDemande = get("raisonDemande");
    }

    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom: get("nom"),
        email: get("email"),
        objet,
        userId,
        details,
      }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "Une erreur est survenue. Réessayez.");
      setLoading(false);
      return;
    }
    setLoading(false);
    setStep("done");
  }

  const activeOption = objetOptions.find((o) => o.value === objet);

  return (
    <AnimatePresence mode="wait">
      {step === "choose" && (
        <motion.div
          key="choose"
          variants={stepVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={stepTransition}
        >
          <Card>
            <CardHeader>
              <CardTitle>De quoi s&apos;agit-il ?</CardTitle>
              <CardDescription>
                Choisissez l&apos;objet de votre demande pour continuer.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {objetOptions.map((opt, i) => (
                <motion.button
                  key={opt.value}
                  type="button"
                  onClick={() => pickObjet(opt.value)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i, duration: 0.25 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className={cn(
                    "group flex flex-col items-start gap-2 rounded-lg border bg-card p-4 text-left transition-colors",
                    "hover:border-foreground/40 hover:bg-accent/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  )}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <opt.Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-medium leading-none">{opt.label}</div>
                    <p className="text-sm text-muted-foreground">
                      {opt.description}
                    </p>
                  </div>
                </motion.button>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {step === "details" && objet && activeOption && (
        <motion.div
          key="details"
          variants={stepVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={stepTransition}
        >
          <Card>
            <form onSubmit={handleSubmit}>
              <CardHeader>
                <button
                  type="button"
                  onClick={() => setStep("choose")}
                  className="-ml-1 flex w-fit items-center gap-1 rounded-md px-1 py-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Changer d&apos;objet
                </button>
                <CardTitle className="mt-2 flex items-center gap-2">
                  <activeOption.Icon className="h-5 w-5 text-primary" />
                  {activeOption.label}
                </CardTitle>
                <CardDescription>
                  Donnez quelques détails pour qualifier votre demande.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Field
                  id="nom"
                  label="Nom complet"
                  placeholder="Jean Dupont"
                  autoComplete="name"
                  required
                />
                <Field
                  id="email"
                  label="Email professionnel"
                  type="email"
                  placeholder="jean@entreprise.com"
                  autoComplete="email"
                  required
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={objet}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4"
                  >
                    {objet === "stage" && <StageFields />}
                    {objet === "affaires" && <AffairesFields />}
                    {objet === "networking" && <NetworkingFields />}
                    {objet === "autre" && <AutreFields />}
                  </motion.div>
                </AnimatePresence>

                {error && (
                  <p className="text-sm text-destructive">{error}</p>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? "Envoi en cours..." : "Envoyer ma demande"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </motion.div>
      )}

      {step === "done" && (
        <motion.div
          key="done"
          variants={stepVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={stepTransition}
        >
          <Card>
            <CardHeader className="justify-items-center text-center">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 18 }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700"
              >
                <Check className="h-6 w-6" />
              </motion.div>
              <CardTitle className="mt-3">Merci !</CardTitle>
              <CardDescription>
                Votre demande a bien été envoyée. Vous recevrez une réponse
                prochainement.
              </CardDescription>
            </CardHeader>
            <CardFooter>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full",
                )}
              >
                <ArrowLeft className="h-4 w-4" />
                Retour à l&apos;accueil
              </Link>
            </CardFooter>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({
  id,
  label,
  ...props
}: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} {...props} />
    </div>
  );
}

function StageFields() {
  const currentYear = new Date().getFullYear();
  return (
    <>
      <Field
        id="ecole"
        label="École / Université"
        placeholder="ESSEC, HEC, Polytechnique..."
        required
      />
      <Field
        id="anneeDiplome"
        label="Année de diplôme"
        type="number"
        min={currentYear - 5}
        max={currentYear + 6}
        placeholder={`${currentYear + 1}`}
        required
      />
      <Field
        id="specialisation"
        label="Spécialisation"
        placeholder="Finance d'entreprise, Data Science..."
        required
      />
      <Field
        id="cvUrl"
        label="Lien vers votre CV"
        type="url"
        placeholder="https://drive.google.com/..."
        required
      />
    </>
  );
}

function AffairesFields() {
  return (
    <>
      <Field
        id="entreprise"
        label="Entreprise"
        placeholder="Acme SAS"
        autoComplete="organization"
        required
      />
      <Field
        id="tailleEnjeu"
        label="Taille de l'enjeu (€)"
        type="number"
        min={0}
        step={1000}
        placeholder="50000"
        required
      />
      <div className="space-y-2">
        <Label htmlFor="urgence">Urgence</Label>
        <select
          id="urgence"
          name="urgence"
          required
          defaultValue=""
          className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
        >
          <option value="" disabled>
            Sélectionnez un niveau
          </option>
          <option value="faible">Faible — pas de date limite</option>
          <option value="moyenne">Moyenne — sous quelques semaines</option>
          <option value="elevee">Élevée — dans les jours qui viennent</option>
        </select>
      </div>
    </>
  );
}

function NetworkingFields() {
  return (
    <>
      <Field
        id="linkedinUrl"
        label="Votre profil LinkedIn"
        type="url"
        placeholder="https://www.linkedin.com/in/..."
        required
      />
      <div className="space-y-2">
        <Label htmlFor="raisonDemande">Raison précise de l&apos;échange</Label>
        <Textarea
          id="raisonDemande"
          name="raisonDemande"
          placeholder="Sur quoi souhaitez-vous échanger précisément ? Quel est l'angle ?"
          rows={4}
          required
        />
      </div>
    </>
  );
}

function AutreFields() {
  return (
    <div className="space-y-2">
      <Label htmlFor="raisonDemande">Votre message</Label>
      <Textarea
        id="raisonDemande"
        name="raisonDemande"
        placeholder="Décrivez votre demande..."
        rows={4}
        required
      />
    </div>
  );
}
