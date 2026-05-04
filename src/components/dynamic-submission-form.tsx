"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/toaster";
import { cn } from "@/lib/utils";
import {
  uniqueFieldNames,
  type FormFieldSchema,
} from "@/lib/form-schema";
import {
  buildZodSchema,
  formDataToValues,
  zodErrorToFieldErrors,
  type FieldErrors,
} from "@/lib/form-validation";

export function DynamicSubmissionForm({
  userId,
  schema,
}: {
  userId: string;
  schema: FormFieldSchema[];
}) {
  const fieldNames = useMemo(() => uniqueFieldNames(schema), [schema]);
  const zodSchema = useMemo(() => buildZodSchema(schema), [schema]);
  const toast = useToast();

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerError(null);
    setErrors({});

    const fd = new FormData(e.currentTarget);
    const values = formDataToValues(fd);
    const result = zodSchema.safeParse(values);

    if (!result.success) {
      setErrors(zodErrorToFieldErrors(result.error));
      toast.error(
        "Champs incomplets",
        "Vérifiez les champs marqués en rouge.",
      );
      return;
    }

    setLoading(true);

    const data = result.data as Record<string, unknown>;
    const nom = data.nom != null ? String(data.nom) : "";
    const email = data.email != null ? String(data.email) : "";

    const details: Record<string, string | undefined> = {};
    for (const f of schema) {
      const name = fieldNames.get(f);
      if (!name || name === "nom" || name === "email") continue;
      const v = data[name];
      if (v != null) details[name] = String(v);
    }

    const res = await fetch("/api/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nom,
        email,
        objet: "autre",
        userId,
        details,
      }),
    });

    if (!res.ok) {
      const d = await res.json().catch(() => null);
      const msg = d?.error ?? "Une erreur est survenue. Réessayez.";
      setServerError(msg);
      toast.error("Envoi impossible", msg);
      setLoading(false);
      return;
    }
    setLoading(false);
    setSubmitted(true);
    toast.success(
      "Demande envoyée",
      "Votre message a bien été reçu. Merci !",
    );
  }

  if (submitted) return <SuccessPanel />;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-xl border border-border/60 bg-card p-5 shadow-sm sm:space-y-8 sm:p-10"
    >
      {schema.map((f, idx) => {
        const name = fieldNames.get(f) ?? `field_${idx}`;
        return (
          <DynamicField
            key={`${name}-${idx}`}
            field={f}
            name={name}
            error={errors[name]}
          />
        );
      })}

      {serverError && (
        <p className="text-sm text-destructive" role="alert">
          {serverError}
        </p>
      )}

      <div className="pt-1 sm:pt-2">
        <button
          type="submit"
          disabled={loading}
          aria-busy={loading || undefined}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-foreground px-6 text-[11px] font-medium uppercase tracking-[0.22em] text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20 disabled:cursor-not-allowed disabled:opacity-60 sm:h-11"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {loading ? "Envoi en cours…" : "Soumettre la demande"}
        </button>
      </div>
    </form>
  );
}

function SuccessPanel() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col items-center rounded-xl border border-border/60 bg-card p-8 text-center shadow-sm sm:p-10"
    >
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 18 }}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background"
      >
        <Check className="h-5 w-5" strokeWidth={2.5} />
      </motion.div>
      <h3 className="mt-6 font-[family-name:var(--font-display,inherit)] text-3xl tracking-tight">
        Merci.
      </h3>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Votre demande a bien été enregistrée. Vous recevrez une réponse
        personnelle dans les jours qui viennent.
      </p>
      <Link
        href="/"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "mt-8",
        )}
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à l&apos;accueil
      </Link>
    </motion.div>
  );
}

function FieldLabel({
  htmlFor,
  required,
  children,
}: {
  htmlFor: string;
  required: boolean;
  children: React.ReactNode;
}) {
  return (
    <Label
      htmlFor={htmlFor}
      className="block text-[10px] font-medium uppercase tracking-[0.22em] text-muted-foreground"
    >
      <span>{children}</span>
      {!required && (
        <span className="ml-2 normal-case tracking-normal text-[11px] italic text-muted-foreground/70">
          facultatif
        </span>
      )}
    </Label>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs italic text-destructive" role="alert">
      {message}
    </p>
  );
}

// h-12 + text-base on mobile keeps iOS Safari from zooming on focus (≥16px font).
const REFINED_INPUT_CLASS =
  "h-12 rounded-md border border-input/80 bg-background px-3 text-base shadow-none transition-colors focus-visible:border-foreground focus-visible:ring-0 aria-[invalid=true]:border-destructive sm:h-11 sm:text-sm";

const REFINED_SELECT_CLASS =
  "flex h-12 w-full rounded-md border border-input/80 bg-background px-3 text-base transition-colors outline-none focus-visible:border-foreground aria-[invalid=true]:border-destructive sm:h-11 sm:text-sm";

const REFINED_TEXTAREA_CLASS =
  "min-h-[7rem] rounded-md border-input/80 bg-background px-3 py-2.5 text-base shadow-none transition-colors focus-visible:border-foreground focus-visible:ring-0 aria-[invalid=true]:border-destructive sm:text-sm";

function DynamicField({
  field,
  name,
  error,
}: {
  field: FormFieldSchema;
  name: string;
  error?: string;
}) {
  const required = field.required ?? false;
  const labelChildren = field.label;
  const invalid = Boolean(error);

  if (field.type === "select") {
    const options = field.options ?? [];
    return (
      <div className="space-y-2">
        <FieldLabel htmlFor={name} required={required}>
          {labelChildren}
        </FieldLabel>
        <select
          id={name}
          name={name}
          aria-invalid={invalid || undefined}
          defaultValue=""
          className={REFINED_SELECT_CLASS}
        >
          <option value="" disabled>
            {field.placeholder ?? "Sélectionnez une option"}
          </option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        <FieldError message={error} />
      </div>
    );
  }

  if (field.type === "textarea") {
    return (
      <div className="space-y-2">
        <FieldLabel htmlFor={name} required={required}>
          {labelChildren}
        </FieldLabel>
        <Textarea
          id={name}
          name={name}
          aria-invalid={invalid || undefined}
          placeholder={field.placeholder}
          rows={5}
          className={cn(REFINED_TEXTAREA_CLASS)}
        />
        {field.minLength ? (
          <p className="text-[11px] tracking-wide text-muted-foreground">
            Minimum {field.minLength} caractères.
          </p>
        ) : null}
        <FieldError message={error} />
      </div>
    );
  }

  const inputType =
    field.type === "url"
      ? "url"
      : field.type === "number"
        ? "number"
        : name === "email"
          ? "email"
          : "text";

  const autoComplete =
    name === "email"
      ? "email"
      : name === "nom"
        ? "name"
        : undefined;

  const inputMode =
    field.type === "number"
      ? "numeric"
      : field.type === "url"
        ? "url"
        : name === "email"
          ? "email"
          : undefined;

  return (
    <div className="space-y-2">
      <FieldLabel htmlFor={name} required={required}>
        {labelChildren}
      </FieldLabel>
      <Input
        id={name}
        name={name}
        type={inputType}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={invalid || undefined}
        placeholder={field.placeholder}
        min={field.type === "number" ? field.min : undefined}
        max={field.type === "number" ? field.max : undefined}
        className={REFINED_INPUT_CLASS}
      />
      <FieldError message={error} />
    </div>
  );
}
