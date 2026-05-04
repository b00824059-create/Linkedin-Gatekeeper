import { z, type ZodType } from "zod";
import {
  fieldName,
  uniqueFieldNames,
  type FormFieldSchema,
} from "./form-schema";

export type FormValues = Record<string, string | number | undefined>;

export type FieldErrors = Record<string, string>;

/**
 * Build a Zod object schema that mirrors a dynamic FormFieldSchema[].
 * The form data is expected to be normalized first: empty strings should
 * be replaced with `undefined` so optional fields can be skipped cleanly.
 */
export function buildZodSchema(fields: FormFieldSchema[]) {
  const shape: Record<string, ZodType> = {};
  const names = uniqueFieldNames(fields);

  for (const f of fields) {
    const name = names.get(f) ?? fieldName(f.label);
    shape[name] = buildField(f, name);
  }

  return z.object(shape);
}

function buildField(f: FormFieldSchema, name: string): ZodType {
  const required = f.required ?? false;
  let base: ZodType;

  if (f.type === "select") {
    const options = f.options ?? [];
    base =
      options.length > 0
        ? z.enum(options as [string, ...string[]], {
            message: "Sélectionnez une option valide",
          })
        : z.string();
  } else if (f.type === "number") {
    let n = z.coerce.number({ message: "Nombre invalide" });
    if (f.min !== undefined) n = n.min(f.min, `Doit être ≥ ${f.min}`);
    if (f.max !== undefined) n = n.max(f.max, `Doit être ≤ ${f.max}`);
    base = n;
  } else if (f.type === "url") {
    base = z.string().url("URL invalide");
  } else if (name === "email") {
    base = z.string().email("Email invalide");
  } else if (f.type === "textarea" && f.minLength) {
    base = z
      .string()
      .min(f.minLength, `Minimum ${f.minLength} caractères`);
  } else {
    base = z.string().min(1, "Champ requis");
  }

  return required ? base : base.optional();
}

/**
 * Normalize raw FormData entries to a plain object, dropping empty strings
 * so that the dynamic Zod schema can let optional fields pass.
 */
export function formDataToValues(fd: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string" && v.trim().length > 0) out[k] = v;
  }
  return out;
}

/**
 * Convert a ZodError to a flat `{ fieldName: message }` map suitable for UI.
 */
export function zodErrorToFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const path = issue.path[0];
    if (typeof path === "string" && !errors[path]) {
      errors[path] = issue.message;
    }
  }
  return errors;
}
