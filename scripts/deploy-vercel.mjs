#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn, spawnSync } from "node:child_process";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BLUE = "\x1b[34m";
const DIM = "\x1b[2m";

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

loadDotEnvFile(".env.production.local");
loadDotEnvFile(".env");

const ENV_VARS = [
  "DATABASE_URL",
  "DATABASE_AUTH_TOKEN",
  "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY",
  "CLERK_SECRET_KEY",
  "NEXT_PUBLIC_CLERK_SIGN_IN_URL",
  "NEXT_PUBLIC_CLERK_SIGN_UP_URL",
  "NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL",
  "NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL",
];

const TARGETS = ["production", "preview", "development"];

function log(msg) {
  console.log(`${BOLD}${BLUE}▸${RESET} ${msg}`);
}

function ok(msg) {
  console.log(`  ${GREEN}✓${RESET} ${msg}`);
}

function warn(msg) {
  console.log(`  ${YELLOW}!${RESET} ${msg}`);
}

function fail(msg) {
  console.error(`  ${RED}✗${RESET} ${msg}`);
}

function runInherit(cmd, args, env = process.env) {
  return new Promise((resolveP) => {
    const child = spawn(cmd, args, { stdio: "inherit", env });
    child.on("exit", (code) => resolveP(code ?? 1));
  });
}

function runCapture(cmd, args, input) {
  const res = spawnSync(cmd, args, {
    encoding: "utf8",
    input,
    env: process.env,
  });
  return {
    code: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

console.log(`${BOLD}${BLUE}━━ deploy-vercel ━━${RESET}\n`);

const missing = ENV_VARS.filter((k) => !process.env[k]);
if (missing.length > 0) {
  fail(`Variables manquantes : ${missing.join(", ")}`);
  fail("Lance d'abord `npm run deploy-check` pour diagnostiquer.");
  process.exit(1);
}
ok(`${ENV_VARS.length} variables détectées localement`);

log("Vérification de l'authentification Vercel");
const whoami = runCapture("npx", ["--yes", "vercel@latest", "whoami"]);
if (whoami.code !== 0) {
  warn("Non connecté à Vercel — lancement de `vercel login` (suit les instructions dans ton terminal)");
  const loginCode = await runInherit("npx", ["--yes", "vercel@latest", "login"]);
  if (loginCode !== 0) {
    fail("Échec de la connexion Vercel");
    process.exit(1);
  }
} else {
  ok(`Connecté en tant que : ${whoami.stdout.trim()}`);
}

log("Liaison du projet Vercel (`vercel link`)");
console.log(`${DIM}   Si c'est la première fois : choisis ton scope, accepte le nom par défaut, et "no" pour override settings.${RESET}`);
const linkCode = await runInherit("npx", ["--yes", "vercel@latest", "link", "--yes"]);
if (linkCode !== 0) {
  warn("`vercel link --yes` a échoué — tentative en mode interactif");
  const linkInteractive = await runInherit("npx", ["--yes", "vercel@latest", "link"]);
  if (linkInteractive !== 0) {
    fail("Liaison du projet impossible");
    process.exit(1);
  }
}
ok("Projet lié");

log("Synchronisation des variables d'environnement vers Vercel");
for (const key of ENV_VARS) {
  const value = process.env[key];

  for (const target of TARGETS) {
    const removeRes = runCapture("npx", [
      "--yes",
      "vercel@latest",
      "env",
      "rm",
      key,
      target,
      "--yes",
    ]);
    void removeRes;

    const addRes = runCapture(
      "npx",
      ["--yes", "vercel@latest", "env", "add", key, target],
      value + "\n",
    );

    if (addRes.code === 0) {
      ok(`${key} → ${target}`);
    } else {
      const stderr = (addRes.stderr || addRes.stdout).split("\n").slice(0, 3).join(" | ");
      fail(`${key} → ${target} : ${stderr}`);
    }
  }
}

log("Déploiement en production (`vercel --prod`)");
const deployCode = await runInherit("npx", ["--yes", "vercel@latest", "deploy", "--prod", "--yes"]);
if (deployCode !== 0) {
  fail("Échec du déploiement");
  process.exit(1);
}

console.log(`\n${BOLD}${GREEN}✔ Déploiement terminé.${RESET}`);
console.log(
  `${DIM}Si c'est ta première URL Vercel, copie-la et remplis NEXT_PUBLIC_BASE_URL via :\n  npx vercel env add NEXT_PUBLIC_BASE_URL production${RESET}`,
);
