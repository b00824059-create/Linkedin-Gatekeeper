-- CreateTable
CREATE TABLE "user_profiles" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "profile_slug" TEXT NOT NULL,
    "industry" TEXT,
    "job_title" TEXT,
    "company" TEXT,
    "bio" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_submissions" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "objet" TEXT NOT NULL DEFAULT 'autre',
    "ecole" TEXT,
    "experience" TEXT,
    "raison_demande" TEXT,
    "metadata" TEXT,
    "score_pertinence" INTEGER NOT NULL DEFAULT 0,
    "statut" TEXT NOT NULL DEFAULT 'en_attente',
    "user_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "submissions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_profiles" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_submissions" ("created_at", "ecole", "email", "experience", "id", "metadata", "nom", "objet", "raison_demande", "score_pertinence", "statut", "updated_at", "user_id") SELECT "created_at", "ecole", "email", "experience", "id", "metadata", "nom", "objet", "raison_demande", "score_pertinence", "statut", "updated_at", "user_id" FROM "submissions";
DROP TABLE "submissions";
ALTER TABLE "new_submissions" RENAME TO "submissions";
CREATE INDEX "submissions_user_id_idx" ON "submissions"("user_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_profile_slug_key" ON "user_profiles"("profile_slug");
