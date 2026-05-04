#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const RESET = "\x1b[0m";
const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const BOLD = "\x1b[1m";

const REQUIRED = [
  {
    name: "DATABASE_URL",
    group: "Database",
    validate: (v) => {
      if (v.startsWith("file:")) {
        return {
          ok: false,
          warn: "Local SQLite (file:...) ne fonctionnera pas sur Vercel (filesystem en lecture seule). Utilise une URL libsql:// distante (Turso).",
        };
      }
      if (!/^(libsql:\/\/|https?:\/\/|postgres(ql)?:\/\/|mysql:\/\/)/.test(v)) {
        return {
          ok: false,
          warn: "Format inattendu — attendu libsql://… (Turso) ou un autre schéma de connexion supporté.",
        };
      }
      return { ok: true };
    },
  },
  {
    name: "DATABASE_AUTH_TOKEN",
    group: "Database",
    validate: (v) =>
      v.length >= 10
        ? { ok: true }
        : { ok: false, warn: "Le token semble trop court — vérifie la valeur copiée depuis Turso." },
  },
  {
    name: "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
    group: "Clerk",
    validate: (v) =>
      v.startsWith("pk_")
        ? { ok: true }
        : { ok: false, warn: "Doit commencer par 'pk_' (pk_test_… ou pk_live_…)." },
  },
  {
    name: "CLERK_SECRET_KEY",
    group: "Clerk",
    validate: (v) =>
      v.startsWith("sk_")
        ? { ok: true }
        : { ok: false, warn: "Doit commencer par 'sk_' (sk_test_… ou sk_live_…)." },
  },
  {
    name: "NEXT_PUBLIC_CLERK_SIGN_IN_URL",
    group: "Clerk URLs",
    validate: (v) =>
      v.startsWith("/")
        ? { ok: true }
        : { ok: false, warn: "Doit être un chemin relatif commençant par '/'." },
  },
  {
    name: "NEXT_PUBLIC_CLERK_SIGN_UP_URL",
    group: "Clerk URLs",
    validate: (v) =>
      v.startsWith("/")
        ? { ok: true }
        : { ok: false, warn: "Doit être un chemin relatif commençant par '/'." },
  },
  {
    name: "NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL",
    group: "Clerk URLs",
    validate: (v) =>
      v.startsWith("/")
        ? { ok: true }
        : { ok: false, warn: "Doit être un chemin relatif commençant par '/'." },
  },
  {
    name: "NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL",
    group: "Clerk URLs",
    validate: (v) =>
      v.startsWith("/")
        ? { ok: true }
        : { ok: false, warn: "Doit être un chemin relatif commençant par '/'." },
  },
];

function loadDotEnvFile(file) {
  const path = resolve(process.cwd(), file);
  if (!existsSync(path)) return false;
  const content = readFileSync(path, "utf8");
  for (const raw of content.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
  return true;
}

const sources = [];
if (!process.env.VERCEL) {
  if (loadDotEnvFile(".env.production.local")) sources.push(".env.production.local");
  if (loadDotEnvFile(".env")) sources.push(".env");
}

const missing = [];
const invalid = [];
const ok = [];

for (const v of REQUIRED) {
  const value = process.env[v.name];
  if (!value || value.trim() === "") {
    missing.push(v);
    continue;
  }
  const result = v.validate ? v.validate(value) : { ok: true };
  if (!result.ok) {
    invalid.push({ ...v, warn: result.warn });
  } else {
    ok.push(v);
  }
}

console.log(`${BOLD}${BLUE}━━ deploy-check ━━${RESET}`);
console.log(
  `${BOLD}Source${RESET} : ${process.env.VERCEL ? "Vercel runtime" : sources.join(" + ") || "(aucun .env trouvé)"}\n`,
);

if (ok.length > 0) {
  console.log(`${GREEN}${BOLD}✔ Présentes (${ok.length})${RESET}`);
  for (const v of ok) console.log(`  ${GREEN}✓${RESET} ${v.name}  ${BLUE}[${v.group}]${RESET}`);
  console.log("");
}

if (invalid.length > 0) {
  console.log(`${YELLOW}${BOLD}⚠ Suspectes (${invalid.length})${RESET}`);
  for (const v of invalid) {
    console.log(`  ${YELLOW}!${RESET} ${v.name}  ${BLUE}[${v.group}]${RESET}`);
    console.log(`     ${v.warn}`);
  }
  console.log("");
}

if (missing.length > 0) {
  console.log(`${RED}${BOLD}✖ Manquantes (${missing.length})${RESET}`);
  for (const v of missing) {
    console.log(`  ${RED}✗${RESET} ${v.name}  ${BLUE}[${v.group}]${RESET}`);
  }
  console.log("");
}

if (missing.length > 0 || invalid.length > 0) {
  console.log(
    `${RED}${BOLD}Échec.${RESET} Corrige les variables ci-dessus avant de déployer sur Vercel.`,
  );
  process.exit(1);
}

console.log(`${GREEN}${BOLD}OK — toutes les variables requises sont définies.${RESET}`);
process.exit(0);
