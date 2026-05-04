"use client";

import { useMemo, useState, useTransition } from "react";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useToast } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FIELD_TYPES,
  FIELD_TYPE_LABELS,
  fieldName,
  uniqueFieldNames,
  type FormFieldSchema,
  type FormFieldType,
} from "@/lib/form-schema";
import { saveFormSchema } from "./actions";

const SELECT_CLASS =
  "flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export function SchemaEditor({
  profileId,
  initialSchema,
}: {
  profileId: string;
  initialSchema: FormFieldSchema[];
}) {
  const toast = useToast();
  const [fields, setFields] = useState<FormFieldSchema[]>(initialSchema);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initialSchema),
  );
  const [isPending, startTransition] = useTransition();

  const dirty = JSON.stringify(fields) !== savedSnapshot;
  const namesByField = useMemo(() => uniqueFieldNames(fields), [fields]);

  function add(type: FormFieldType = "text") {
    setFields([
      ...fields,
      {
        label: "Nouveau champ",
        type,
        ...(type === "select" ? { options: ["Option 1", "Option 2"] } : {}),
      },
    ]);
  }
  function update(idx: number, patch: Partial<FormFieldSchema>) {
    setFields(
      fields.map((f, i) =>
        i === idx ? ({ ...f, ...patch } as FormFieldSchema) : f,
      ),
    );
  }
  function remove(idx: number) {
    setFields(fields.filter((_, i) => i !== idx));
  }
  function move(idx: number, dir: -1 | 1) {
    const j = idx + dir;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[idx], next[j]] = [next[j], next[idx]];
    setFields(next);
  }

  function save() {
    const snapshot = JSON.stringify(fields);
    startTransition(async () => {
      try {
        const { fieldCount } = await saveFormSchema(profileId, fields);
        setSavedSnapshot(snapshot);
        toast.success(
          "Formulaire enregistré",
          fieldCount === 0
            ? "Schéma vidé. Le formulaire par défaut sera utilisé."
            : `${fieldCount} champ${fieldCount > 1 ? "s" : ""} actif${fieldCount > 1 ? "s" : ""}.`,
        );
      } catch (e) {
        toast.error(
          "Échec de l'enregistrement",
          e instanceof Error ? e.message : "Une erreur est survenue.",
        );
      }
    });
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {fields.length === 0 ? (
            <motion.p
              key="empty"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground"
            >
              Aucun champ personnalisé. Le formulaire par défaut (sélection
              d&apos;objet) sera affiché aux visiteurs.
            </motion.p>
          ) : (
            fields.map((field, idx) => (
              <motion.div
                key={`${field.label}-${idx}`}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <FieldEditor
                  field={field}
                  fieldId={namesByField.get(field) ?? fieldName(field.label)}
                  onChange={(patch) => update(idx, patch)}
                  onDelete={() => remove(idx)}
                  onMoveUp={idx > 0 ? () => move(idx, -1) : undefined}
                  onMoveDown={
                    idx < fields.length - 1 ? () => move(idx, 1) : undefined
                  }
                />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:pt-2">
        <Button variant="outline" onClick={() => add()}>
          <Plus className="h-4 w-4" />
          Ajouter un champ
        </Button>
        <Button onClick={save} disabled={isPending || !dirty}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Enregistrement…" : dirty ? "Enregistrer" : "Enregistré"}
        </Button>
      </div>
    </div>
  );
}

function FieldEditor({
  field,
  fieldId,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  field: FormFieldSchema;
  fieldId: string;
  onChange: (patch: Partial<FormFieldSchema>) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 space-y-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Libellé
            </CardTitle>
            <Input
              value={field.label}
              onChange={(e) => onChange({ label: e.target.value })}
              placeholder="Votre école"
            />
            <CardDescription className="font-mono text-[11px]">
              clé : {fieldId}
            </CardDescription>
          </div>
          <div className="flex flex-col gap-1">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onMoveUp}
              disabled={!onMoveUp}
              aria-label="Monter"
            >
              <ChevronUp className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onMoveDown}
              disabled={!onMoveDown}
              aria-label="Descendre"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onDelete}
            aria-label="Supprimer le champ"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Type</Label>
            <select
              value={field.type}
              onChange={(e) => {
                const type = e.target.value as FormFieldType;
                const patch: Partial<FormFieldSchema> = { type };
                if (type !== "select") patch.options = undefined;
                if (type !== "textarea") patch.minLength = undefined;
                if (type !== "number") {
                  patch.min = undefined;
                  patch.max = undefined;
                }
                if (type === "select" && !field.options) {
                  patch.options = ["Option 1", "Option 2"];
                }
                onChange(patch);
              }}
              className={SELECT_CLASS}
            >
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {FIELD_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Placeholder</Label>
            <Input
              value={field.placeholder ?? ""}
              onChange={(e) =>
                onChange({ placeholder: e.target.value || undefined })
              }
              placeholder="Texte d'aide affiché dans le champ"
            />
          </div>
        </div>

        {field.type === "select" && (
          <div className="space-y-2">
            <Label>Options (une par ligne)</Label>
            <Textarea
              value={(field.options ?? []).join("\n")}
              onChange={(e) =>
                onChange({
                  options: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              rows={4}
              placeholder={"ESSEC\nHEC\nPolytechnique"}
            />
          </div>
        )}

        {field.type === "textarea" && (
          <div className="space-y-2">
            <Label>Longueur minimum (caractères)</Label>
            <Input
              type="number"
              min={0}
              value={field.minLength ?? ""}
              onChange={(e) =>
                onChange({
                  minLength: e.target.value
                    ? Math.max(0, Number(e.target.value))
                    : undefined,
                })
              }
              placeholder="ex. 200"
            />
          </div>
        )}

        {field.type === "number" && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Minimum</Label>
              <Input
                type="number"
                value={field.min ?? ""}
                onChange={(e) =>
                  onChange({
                    min: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Maximum</Label>
              <Input
                type="number"
                value={field.max ?? ""}
                onChange={(e) =>
                  onChange({
                    max: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </div>
          </div>
        )}

        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={field.required ?? false}
            onChange={(e) => onChange({ required: e.target.checked })}
            className="h-4 w-4 rounded border-input accent-primary"
          />
          Champ requis
        </label>
      </CardContent>
    </Card>
  );
}
