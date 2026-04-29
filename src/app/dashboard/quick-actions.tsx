"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  CheckCircle2,
  Forward,
  Loader2,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type QuickActionsSubmission = {
  id: string;
  nom: string;
  email: string;
  objet: string;
  ecole: string | null;
  experience: string | null;
  raisonDemande: string | null;
  statut: string;
};

type ActionId = "accepte" | "transfere" | "refuse";

type Toast = { kind: "ok" | "err"; message: string };

const CALENDLY_URL =
  process.env.NEXT_PUBLIC_CALENDLY_URL ?? "https://calendly.com/votre-lien";

const OBJET_LABELS: Record<string, string> = {
  stage: "Stage / Emploi",
  affaires: "Opportunité d'affaires",
  networking: "Networking",
  autre: "Autre",
};

function firstName(nom: string) {
  return nom.split(/\s+/)[0] ?? nom;
}

function refusalMessage(nom: string) {
  return `Bonjour ${firstName(nom)},

Merci pour votre message et pour l'intérêt que vous portez à mon profil. Après réflexion, je ne suis pas en mesure de donner suite favorablement à votre demande pour le moment.

Je vous souhaite une pleine réussite dans vos projets.

Bien cordialement.`;
}

function calendlyMessage(nom: string) {
  return `Bonjour ${firstName(nom)},

Merci pour votre message — votre demande m'intéresse. Pour échanger dans de bonnes conditions, je vous propose de réserver directement un créneau via mon agenda :

${CALENDLY_URL}

À très vite.`;
}

function buildForwardMailto(s: QuickActionsSubmission) {
  const subject = `Demande à transférer — ${s.nom} (${OBJET_LABELS[s.objet] ?? s.objet})`;
  const lines = [
    "Bonjour,",
    "",
    "Je te transfère cette demande qui te concerne plus directement :",
    "",
    `Nom : ${s.nom}`,
    `Email : ${s.email}`,
    `Objet : ${OBJET_LABELS[s.objet] ?? s.objet}`,
  ];
  if (s.ecole) lines.push(`École : ${s.ecole}`);
  if (s.experience) lines.push(`Spécialisation : ${s.experience}`);
  if (s.raisonDemande) lines.push("", "Message :", s.raisonDemande);
  lines.push("", "Merci !");
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
}

async function copyToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function QuickActions({
  submission,
  folder,
}: {
  submission: QuickActionsSubmission;
  folder: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<ActionId | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [, startTransition] = useTransition();

  function flash(t: Toast) {
    setToast(t);
    setTimeout(() => setToast(null), 2800);
  }

  async function handleAction(action: ActionId) {
    if (pending) return;
    setPending(action);

    let sideEffectOk = true;
    let sideEffectMsg = "";

    if (action === "refuse") {
      sideEffectOk = await copyToClipboard(refusalMessage(submission.nom));
      sideEffectMsg = sideEffectOk
        ? "Message de refus copié dans le presse-papier."
        : "Impossible de copier le message (clipboard refusé).";
    } else if (action === "accepte") {
      sideEffectOk = await copyToClipboard(calendlyMessage(submission.nom));
      sideEffectMsg = sideEffectOk
        ? "Message + lien Calendly copiés dans le presse-papier."
        : "Impossible de copier le lien (clipboard refusé).";
    } else {
      window.location.href = buildForwardMailto(submission);
      sideEffectMsg = "Brouillon de mail ouvert dans votre client.";
    }

    const res = await fetch(`/api/submissions/${submission.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ statut: action }),
    });

    setPending(null);

    if (!res.ok) {
      flash({ kind: "err", message: "La mise à jour du statut a échoué." });
      return;
    }

    flash({
      kind: sideEffectOk ? "ok" : "err",
      message: `${sideEffectMsg} Statut mis à jour.`,
    });

    startTransition(() => {
      router.replace(`/dashboard?folder=${folder}`);
      router.refresh();
    });
  }

  const alreadyHandled = submission.statut !== "en_attente";

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4 shadow-xs">
      <header className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Actions rapides</h3>
        {alreadyHandled && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Déjà traitée
          </span>
        )}
      </header>

      <div className="grid gap-2 sm:grid-cols-3">
        <ActionButton
          variant="default"
          icon={<CalendarCheck />}
          label="Accepter — Calendly"
          hint="Copie un message + lien"
          loading={pending === "accepte"}
          disabled={pending !== null}
          onClick={() => handleAction("accepte")}
        />
        <ActionButton
          variant="outline"
          icon={<Forward />}
          label="Transférer"
          hint="Mail à un collaborateur"
          loading={pending === "transfere"}
          disabled={pending !== null}
          onClick={() => handleAction("transfere")}
        />
        <ActionButton
          variant="destructive"
          icon={<XCircle />}
          label="Refuser poliment"
          hint="Copie un message type"
          loading={pending === "refuse"}
          disabled={pending !== null}
          onClick={() => handleAction("refuse")}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Chaque action met à jour le statut et retire la demande de la liste à
        traiter.
      </p>

      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.message}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className={cn(
              "fixed bottom-6 right-6 z-50 max-w-sm rounded-md border px-3 py-2 text-sm shadow-md",
              toast.kind === "ok"
                ? "border-green-200 bg-green-50 text-green-900"
                : "border-red-200 bg-red-50 text-red-900",
            )}
          >
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function ActionButton({
  variant,
  icon,
  label,
  hint,
  loading,
  disabled,
  onClick,
}: {
  variant: "default" | "outline" | "destructive";
  icon: React.ReactNode;
  label: string;
  hint: string;
  loading: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="lg"
      disabled={disabled}
      onClick={onClick}
      className="h-auto flex-col items-start gap-1 px-3 py-2.5 text-left"
    >
      <span className="flex w-full items-center gap-1.5 text-sm font-medium">
        {loading ? <Loader2 className="animate-spin" /> : icon}
        {label}
      </span>
      <span className="text-xs font-normal opacity-80">{hint}</span>
    </Button>
  );
}
