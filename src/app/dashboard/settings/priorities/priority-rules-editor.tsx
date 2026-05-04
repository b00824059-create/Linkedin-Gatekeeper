"use client";

import { useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/components/toaster";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  OPERATORS,
  OPERATOR_LABELS,
  PRIORITIES,
  PRIORITY_BADGE_CLASS,
  PRIORITY_LABELS,
  type PriorityRule,
  type Priority,
  type RuleOperator,
} from "@/lib/priority-rules";
import { saveScoringRules } from "./actions";

const SELECT_CLASS =
  "flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm";

export type AvailableField = {
  name: string;
  label: string;
  type: string;
  options: string[];
};

export function PriorityRulesEditor({
  profileId,
  initialRules,
  availableFields,
}: {
  profileId: string;
  initialRules: PriorityRule[];
  availableFields: AvailableField[];
}) {
  const toast = useToast();
  const [rules, setRules] = useState<PriorityRule[]>(initialRules);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(initialRules),
  );
  const [isPending, startTransition] = useTransition();

  const dirty = JSON.stringify(rules) !== savedSnapshot;
  const fieldsByName = useMemo(
    () => new Map(availableFields.map((f) => [f.name, f])),
    [availableFields],
  );

  function add() {
    if (availableFields.length === 0) return;
    setRules([
      ...rules,
      {
        field: availableFields[0].name,
        operator: "contains_any",
        values: [""],
        priority: "high",
      },
    ]);
  }

  function update(idx: number, patch: Partial<PriorityRule>) {
    setRules(rules.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function remove(idx: number) {
    setRules(rules.filter((_, i) => i !== idx));
  }

  function save() {
    const snapshot = JSON.stringify(rules);
    startTransition(async () => {
      try {
        const { ruleCount } = await saveScoringRules(profileId, rules);
        setSavedSnapshot(snapshot);
        toast.success(
          "Règles enregistrées",
          ruleCount === 0
            ? "Aucune règle active. Heuristique par défaut utilisée."
            : `${ruleCount} règle${ruleCount > 1 ? "s" : ""} active${ruleCount > 1 ? "s" : ""}.`,
        );
      } catch (e) {
        toast.error(
          "Échec de l'enregistrement",
          e instanceof Error ? e.message : "Une erreur est survenue.",
        );
      }
    });
  }

  const noFields = availableFields.length === 0;

  return (
    <div className="space-y-4">
      {noFields && (
        <p className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
          Aucun champ dans le formulaire. Ajoutez d&apos;abord des champs dans
          « Personnaliser le formulaire ».
        </p>
      )}

      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {rules.length === 0 ? (
            <motion.p
              key="empty"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-lg border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground"
            >
              Aucune règle configurée. Sans règle, le score est calculé par
              l&apos;heuristique par défaut (urgence, école top-tier, enjeu).
            </motion.p>
          ) : (
            rules.map((rule, idx) => (
              <motion.div
                key={idx}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <RuleCard
                  rule={rule}
                  fieldsByName={fieldsByName}
                  availableFields={availableFields}
                  onChange={(p) => update(idx, p)}
                  onDelete={() => remove(idx)}
                />
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0 sm:pt-2">
        <Button variant="outline" onClick={add} disabled={noFields}>
          <Plus className="h-4 w-4" />
          Ajouter une règle
        </Button>
        <Button onClick={save} disabled={isPending || !dirty}>
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? "Enregistrement…" : dirty ? "Enregistrer" : "Enregistré"}
        </Button>
      </div>
    </div>
  );
}

function RuleCard({
  rule,
  fieldsByName,
  availableFields,
  onChange,
  onDelete,
}: {
  rule: PriorityRule;
  fieldsByName: Map<string, AvailableField>;
  availableFields: AvailableField[];
  onChange: (patch: Partial<PriorityRule>) => void;
  onDelete: () => void;
}) {
  const fieldDef = fieldsByName.get(rule.field);
  const isSelectField = fieldDef?.type === "select";
  const opLabel = OPERATOR_LABELS[rule.operator];
  const priorityLabel = PRIORITY_LABELS[rule.priority];

  return (
    <Card>
      <CardContent className="space-y-4 pt-4">
        <p className="text-xs text-muted-foreground">
          Si{" "}
          <span className="font-medium text-foreground">
            {fieldDef?.label ?? rule.field}
          </span>{" "}
          {opLabel}{" "}
          <span className="font-medium text-foreground">
            {rule.values.filter(Boolean).join(" / ") || "…"}
          </span>{" "}
          → priorité{" "}
          <span
            className={cn(
              "rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              PRIORITY_BADGE_CLASS[rule.priority],
            )}
          >
            {priorityLabel}
          </span>
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Champ</Label>
            <select
              value={rule.field}
              onChange={(e) => onChange({ field: e.target.value })}
              className={SELECT_CLASS}
            >
              {availableFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Opérateur</Label>
            <select
              value={rule.operator}
              onChange={(e) =>
                onChange({ operator: e.target.value as RuleOperator })
              }
              className={SELECT_CLASS}
            >
              {OPERATORS.map((op) => (
                <option key={op} value={op}>
                  {OPERATOR_LABELS[op]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Priorité</Label>
            <select
              value={rule.priority}
              onChange={(e) =>
                onChange({ priority: e.target.value as Priority })
              }
              className={SELECT_CLASS}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>
            Valeurs déclencheuses (une par ligne — n&apos;importe laquelle suffit)
          </Label>
          {isSelectField ? (
            <SelectFieldValueChips
              options={fieldDef?.options ?? []}
              selected={rule.values}
              onChange={(values) => onChange({ values })}
            />
          ) : (
            <Textarea
              value={rule.values.join("\n")}
              onChange={(e) =>
                onChange({
                  values: e.target.value
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              rows={3}
              placeholder={"HEC\nPolytechnique\nESSEC"}
            />
          )}
        </div>

        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={onDelete}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            Supprimer la règle
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SelectFieldValueChips({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  if (options.length === 0) {
    return (
      <Input
        value={selected.join(", ")}
        onChange={(e) =>
          onChange(
            e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        placeholder="Valeurs séparées par des virgules"
      />
    );
  }
  const sel = new Set(selected);
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = sel.has(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => {
              const next = new Set(sel);
              if (active) next.delete(opt);
              else next.add(opt);
              onChange(Array.from(next));
            }}
            className={cn(
              "rounded-full border px-3 py-1 text-xs transition-colors",
              active
                ? "border-foreground bg-foreground text-background"
                : "border-input bg-background text-muted-foreground hover:border-foreground/50 hover:text-foreground",
            )}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}
