-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MapPoint" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "mobileId" TEXT,
    "description" TEXT,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "group" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_MapPoint" ("completed", "description", "group", "id", "lat", "lng", "order") SELECT "completed", "description", "group", "id", "lat", "lng", "order" FROM "MapPoint";
DROP TABLE "MapPoint";
ALTER TABLE "new_MapPoint" RENAME TO "MapPoint";
CREATE UNIQUE INDEX "MapPoint_mobileId_key" ON "MapPoint"("mobileId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
