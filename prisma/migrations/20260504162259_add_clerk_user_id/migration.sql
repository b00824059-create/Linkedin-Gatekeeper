/*
  Warnings:

  - Added the required column `clerk_user_id` to the `user_profiles` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_user_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clerk_user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "profile_slug" TEXT NOT NULL,
    "industry" TEXT,
    "job_title" TEXT,
    "company" TEXT,
    "bio" TEXT,
    "form_structure" TEXT NOT NULL DEFAULT '[{"label":"Nom","type":"text","required":true,"placeholder":"Jean Dupont"},{"label":"Email","type":"text","required":true,"placeholder":"votre@email.com"},{"label":"Objet","type":"select","required":true,"options":["Demande de stage / emploi","Opportunité d''affaires","Networking / Expertise","Autre"]},{"label":"École","type":"text","placeholder":"ESSEC, HEC, Polytechnique..."},{"label":"Expérience","type":"text","placeholder":"Analyst chez Goldman Sachs, 2 ans"},{"label":"Motivation","type":"textarea","required":true,"minLength":200,"placeholder":"Décrivez précisément votre demande et pourquoi un échange ferait sens."}]',
    "scoring_rules" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
-- Backfill clerk_user_id for any pre-auth rows with a sentinel; real users
-- get their actual Clerk ID via ensureUserProfile() on first sign-in.
INSERT INTO "new_user_profiles" ("bio", "clerk_user_id", "company", "created_at", "form_structure", "id", "industry", "job_title", "name", "profile_slug", "scoring_rules", "updated_at") SELECT "bio", '__pre_auth_' || "id", "company", "created_at", "form_structure", "id", "industry", "job_title", "name", "profile_slug", "scoring_rules", "updated_at" FROM "user_profiles";
DROP TABLE "user_profiles";
ALTER TABLE "new_user_profiles" RENAME TO "user_profiles";
CREATE UNIQUE INDEX "user_profiles_clerk_user_id_key" ON "user_profiles"("clerk_user_id");
CREATE UNIQUE INDEX "user_profiles_profile_slug_key" ON "user_profiles"("profile_slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
