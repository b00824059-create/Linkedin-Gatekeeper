/*
  Warnings:

  - You are about to drop the column `form_schema` on the `user_profiles` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_user_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "profile_slug" TEXT NOT NULL,
    "industry" TEXT,
    "job_title" TEXT,
    "company" TEXT,
    "bio" TEXT,
    "form_structure" TEXT NOT NULL DEFAULT '[{"label":"Nom","type":"text","required":true,"placeholder":"Jean Dupont"},{"label":"Email","type":"text","required":true,"placeholder":"votre@email.com"},{"label":"Objet","type":"select","required":true,"options":["Demande de stage / emploi","Opportunité d''affaires","Networking / Expertise","Autre"]},{"label":"École","type":"text","placeholder":"ESSEC, HEC, Polytechnique..."},{"label":"Expérience","type":"text","placeholder":"Analyst chez Goldman Sachs, 2 ans"},{"label":"Motivation","type":"textarea","required":true,"minLength":200,"placeholder":"Décrivez précisément votre demande et pourquoi un échange ferait sens."}]',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_user_profiles" ("bio", "company", "created_at", "id", "industry", "job_title", "name", "profile_slug", "updated_at") SELECT "bio", "company", "created_at", "id", "industry", "job_title", "name", "profile_slug", "updated_at" FROM "user_profiles";
DROP TABLE "user_profiles";
ALTER TABLE "new_user_profiles" RENAME TO "user_profiles";
CREATE UNIQUE INDEX "user_profiles_profile_slug_key" ON "user_profiles"("profile_slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
