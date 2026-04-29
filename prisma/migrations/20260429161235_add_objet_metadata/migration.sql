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
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_submissions" ("created_at", "ecole", "email", "experience", "id", "nom", "raison_demande", "score_pertinence", "statut", "updated_at", "user_id") SELECT "created_at", "ecole", "email", "experience", "id", "nom", "raison_demande", "score_pertinence", "statut", "updated_at", "user_id" FROM "submissions";
DROP TABLE "submissions";
ALTER TABLE "new_submissions" RENAME TO "submissions";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
