import type { FormFieldSchema } from "./form-schema";

/**
 * Default form structure copied to every new UserProfile via the
 * `@default(...)` on `form_structure` in the Prisma schema.
 *
 * Keep this in sync with the inline JSON literal in `prisma/schema.prisma` —
 * use `DEFAULT_FORM_STRUCTURE_JSON` below if you need the serialized form
 * (for seeding scripts, fixtures, manual UPDATEs, etc.).
 */
export const DEFAULT_FORM_CONFIG: FormFieldSchema[] = [
  {
    label: "Nom",
    type: "text",
    required: true,
    placeholder: "Jean Dupont",
  },
  {
    label: "Email",
    type: "text",
    required: true,
    placeholder: "votre@email.com",
  },
  {
    label: "Objet",
    type: "select",
    required: true,
    options: [
      "Demande de stage / emploi",
      "Opportunité d'affaires",
      "Networking / Expertise",
      "Autre",
    ],
  },
  {
    label: "École",
    type: "text",
    placeholder: "ESSEC, HEC, Polytechnique...",
  },
  {
    label: "Expérience",
    type: "text",
    placeholder: "Analyst chez Goldman Sachs, 2 ans",
  },
  {
    label: "Motivation",
    type: "textarea",
    required: true,
    minLength: 200,
    placeholder:
      "Décrivez précisément votre demande et pourquoi un échange ferait sens.",
  },
];

export const DEFAULT_FORM_STRUCTURE_JSON = JSON.stringify(DEFAULT_FORM_CONFIG);
