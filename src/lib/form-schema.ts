export type FormFieldType = "text" | "textarea" | "select" | "number" | "url";

export const FIELD_TYPES: FormFieldType[] = [
  "text",
  "textarea",
  "select",
  "number",
  "url",
];

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
  text: "Texte court",
  textarea: "Texte long",
  select: "Liste déroulante",
  number: "Nombre",
  url: "URL",
};

export type FormFieldSchema = {
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  options?: string[];
  minLength?: number;
  min?: number;
  max?: number;
};

export function parseFormSchema(
  json: string | null | undefined,
): FormFieldSchema[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    if (!Array.isArray(arr)) return [];
    return arr
      .map(sanitizeField)
      .filter((f): f is FormFieldSchema => f !== null);
  } catch {
    return [];
  }
}

function sanitizeField(raw: unknown): FormFieldSchema | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  if (typeof r.label !== "string" || r.label.trim().length === 0) return null;
  if (typeof r.type !== "string") return null;
  if (!FIELD_TYPES.includes(r.type as FormFieldType)) return null;

  const f: FormFieldSchema = {
    label: r.label.trim(),
    type: r.type as FormFieldType,
  };
  if (typeof r.required === "boolean") f.required = r.required;
  if (typeof r.placeholder === "string" && r.placeholder.length > 0) {
    f.placeholder = r.placeholder;
  }
  if (Array.isArray(r.options)) {
    const options = r.options
      .filter((o): o is string => typeof o === "string" && o.length > 0)
      .map((o) => o.trim());
    if (options.length > 0) f.options = options;
  }
  if (typeof r.minLength === "number" && r.minLength > 0) {
    f.minLength = Math.floor(r.minLength);
  }
  if (typeof r.min === "number") f.min = r.min;
  if (typeof r.max === "number") f.max = r.max;
  return f;
}

export function fieldName(label: string): string {
  const slug = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return slug.length > 0 ? slug : "field";
}

export function uniqueFieldNames(
  fields: FormFieldSchema[],
): Map<FormFieldSchema, string> {
  const out = new Map<FormFieldSchema, string>();
  const taken = new Set<string>(["nom", "email", "objet", "userId"]);
  for (const f of fields) {
    const base = fieldName(f.label);
    let name = base;
    let n = 2;
    while (taken.has(name)) {
      name = `${base}_${n++}`;
    }
    taken.add(name);
    out.set(f, name);
  }
  return out;
}
