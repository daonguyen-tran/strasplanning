-- CreateTable
CREATE TABLE "PointPhoto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointId" INTEGER NOT NULL,
    "uri" TEXT NOT NULL,
    "base64" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PointPhoto_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "MapPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MapPoint" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "description" TEXT,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "group" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "completed" BOOLEAN NOT NULL DEFAULT false
);
INSERT INTO "new_MapPoint" ("description", "id", "lat", "lng") SELECT "description", "id", "lat", "lng" FROM "MapPoint";
DROP TABLE "MapPoint";
ALTER TABLE "new_MapPoint" RENAME TO "MapPoint";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
