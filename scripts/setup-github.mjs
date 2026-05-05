#!/usr/bin/env node
import { existsSync } from "node:fs";
import { resolve, join } from "node:path";
import { homedir } from "node:os";
import { spawn, spawnSync } from "node:child_process";

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const RED = "\x1b[31m";
const BLUE = "\x1b[34m";
const DIM = "\x1b[2m";

const REPO_NAME = "linkedin-gatekeeper";
const REPO_DESCRIPTION = "Inbox-style LinkedIn Gatekeeper — filter & score incoming professional requests";

const GH_PATH = (() => {
  const local = join(homedir(), ".local/bin/gh");
  if (existsSync(local)) return local;
  return "gh";
})();

function log(msg) { console.log(`${BOLD}${BLUE}▸${RESET} ${msg}`); }
function ok(msg) { console.log(`  ${GREEN}✓${RESET} ${msg}`); }
function warn(msg) { console.log(`  ${YELLOW}!${RESET} ${msg}`); }
function fail(msg) { console.error(`  ${RED}✗${RESET} ${msg}`); }
function dim(msg) { console.log(`${DIM}  ${msg}${RESET}`); }

function runInherit(cmd, args) {
  return new Promise((resolveP) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("exit", (code) => resolveP(code ?? 1));
  });
}

function runCapture(cmd, args, input) {
  const res = spawnSync(cmd, args, { encoding: "utf8", input });
  return {
    code: res.status ?? 1,
    stdout: res.stdout ?? "",
    stderr: res.stderr ?? "",
  };
}

console.log(`${BOLD}${BLUE}━━ setup-github ━━${RESET}\n`);

log("Vérification de l'authentification GitHub");
const authStatus = runCapture(GH_PATH, ["auth", "status"]);
if (authStatus.code !== 0) {
  warn("Pas connecté à GitHub — lancement de `gh auth login`");
  dim("Choisis : GitHub.com → HTTPS → Login with a web browser");
  dim("Tu auras un code à coller dans https://github.com/login/device");
  console.log("");
  const loginCode = await runInherit(GH_PATH, [
    "auth", "login",
    "--hostname", "github.com",
    "--git-protocol", "https",
    "--web",
  ]);
  if (loginCode !== 0) {
    fail("Échec de la connexion GitHub");
    process.exit(1);
  }
}
const authAfter = runCapture(GH_PATH, ["auth", "status"]);
const userMatch = authAfter.stderr.match(/Logged in to github\.com (?:account |as )([\w-]+)/);
const username = userMatch ? userMatch[1] : "(inconnu)";
ok(`Connecté à GitHub : ${username}`);

log("Vérification du remote git");
const remoteRes = runCapture("git", ["remote", "get-url", "origin"]);
let repoUrl;

if (remoteRes.code === 0) {
  repoUrl = remoteRes.stdout.trim();
  ok(`Remote existant : ${repoUrl}`);
} else {
  log(`Création du repo GitHub : ${REPO_NAME}`);
  const createRes = runCapture(GH_PATH, [
    "repo", "create", REPO_NAME,
    "--private",
    "--source", ".",
    "--remote", "origin",
    "--description", REPO_DESCRIPTION,
    "--push",
  ]);

  if (createRes.code !== 0) {
    const errText = (createRes.stderr || createRes.stdout).trim();
    if (errText.includes("already exists")) {
      warn("Le repo existe déjà — récupération de l'URL");
      const viewRes = runCapture(GH_PATH, ["repo", "view", REPO_NAME, "--json", "url", "-q", ".url"]);
      if (viewRes.code === 0) {
        repoUrl = viewRes.stdout.trim() + ".git";
        runCapture("git", ["remote", "add", "origin", repoUrl]);
        ok(`Remote ajouté : ${repoUrl}`);
        log("Push initial");
        const pushRes = await runInherit("git", ["push", "-u", "origin", "main"]);
        if (pushRes !== 0) {
          fail("Échec du push");
          process.exit(1);
        }
      } else {
        fail("Impossible de récupérer l'URL du repo existant");
        process.exit(1);
      }
    } else {
      fail(`Création du repo échouée : ${errText}`);
      process.exit(1);
    }
  } else {
    const urlRes = runCapture(GH_PATH, ["repo", "view", REPO_NAME, "--json", "url", "-q", ".url"]);
    repoUrl = (urlRes.stdout.trim() || `https://github.com/${username}/${REPO_NAME}`) + ".git";
    ok(`Repo créé et code poussé : ${repoUrl.replace(/\.git$/, "")}`);
  }
}

log("Liaison du projet Vercel au repo GitHub");
const vercelProjectFile = resolve(process.cwd(), ".vercel/project.json");
if (!existsSync(vercelProjectFile)) {
  warn("Le projet Vercel n'est pas encore lié localement");
  dim("Lance d'abord : npm run deploy-vercel");
  dim("Puis relance ce script pour finaliser la connexion GitHub.");
  process.exit(0);
}

const httpsUrl = repoUrl.replace(/\.git$/, "");
const connectRes = await runInherit("npx", [
  "--yes", "vercel@latest",
  "git", "connect", httpsUrl,
  "--yes",
]);

if (connectRes !== 0) {
  warn("La connexion automatique a échoué — fais-le via le dashboard :");
  dim("https://vercel.com/dashboard → ton projet → Settings → Git → Connect Git Repository");
  process.exit(1);
}

console.log("");
console.log(`${BOLD}${GREEN}✔ Repo GitHub créé et lié à Vercel.${RESET}`);
console.log("");
console.log(`${BOLD}URL du repo :${RESET} ${httpsUrl}`);
console.log("");
console.log(`${BOLD}Pour ton associé :${RESET}`);
dim(`1. Invite-le sur le repo : ${httpsUrl}/settings/access`);
dim("2. Il clone : git clone " + httpsUrl);
dim("3. Toute push sur 'main' déclenche un redéploiement Vercel automatique.");
