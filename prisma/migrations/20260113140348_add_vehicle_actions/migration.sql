/*
  Warnings:

  - You are about to drop the column `installationDate` on the `PointEquipment` table. All the data in the column will be lost.
  - You are about to drop the column `removalDate` on the `PointEquipment` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Event_name_idx";

-- DropIndex
DROP INDEX "Event_startDate_idx";

-- DropIndex
DROP INDEX "Person_lastName_firstName_idx";

-- CreateTable
CREATE TABLE "VehiclePlacement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointId" INTEGER NOT NULL,
    "vehicleType" TEXT NOT NULL,
    "vehicleLength" REAL NOT NULL,
    "vehicleWidth" REAL NOT NULL,
    "rotation" REAL NOT NULL DEFAULT 0,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "geometryGeoJson" TEXT,
    "installationDateTime" DATETIME,
    "removalDateTime" DATETIME,
    "eventId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "VehiclePlacement_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "MapPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VehiclePlacement_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "UserPreferences" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" INTEGER NOT NULL DEFAULT 1,
    "mapTileType" TEXT NOT NULL DEFAULT 'SATELLITE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_EquipmentAction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointEquipmentId" INTEGER,
    "vehiclePlacementId" INTEGER,
    "teamId" INTEGER NOT NULL,
    "actionType" TEXT NOT NULL,
    "scheduledDateTime" DATETIME,
    "completedDateTime" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EquipmentAction_pointEquipmentId_fkey" FOREIGN KEY ("pointEquipmentId") REFERENCES "PointEquipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EquipmentAction_vehiclePlacementId_fkey" FOREIGN KEY ("vehiclePlacementId") REFERENCES "VehiclePlacement" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EquipmentAction_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_EquipmentAction" ("actionType", "completedDateTime", "createdAt", "id", "pointEquipmentId", "scheduledDateTime", "teamId", "updatedAt") SELECT "actionType", "completedDateTime", "createdAt", "id", "pointEquipmentId", "scheduledDateTime", "teamId", "updatedAt" FROM "EquipmentAction";
DROP TABLE "EquipmentAction";
ALTER TABLE "new_EquipmentAction" RENAME TO "EquipmentAction";
CREATE INDEX "EquipmentAction_pointEquipmentId_idx" ON "EquipmentAction"("pointEquipmentId");
CREATE INDEX "EquipmentAction_vehiclePlacementId_idx" ON "EquipmentAction"("vehiclePlacementId");
CREATE INDEX "EquipmentAction_teamId_idx" ON "EquipmentAction"("teamId");
CREATE INDEX "EquipmentAction_actionType_idx" ON "EquipmentAction"("actionType");
CREATE TABLE "new_EventMapPoint" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventId" INTEGER NOT NULL,
    "mapPointId" INTEGER NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EventMapPoint_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EventMapPoint_mapPointId_fkey" FOREIGN KEY ("mapPointId") REFERENCES "MapPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_EventMapPoint" ("createdAt", "description", "eventId", "id", "mapPointId", "updatedAt") SELECT "createdAt", "description", "eventId", "id", "mapPointId", "updatedAt" FROM "EventMapPoint";
DROP TABLE "EventMapPoint";
ALTER TABLE "new_EventMapPoint" RENAME TO "EventMapPoint";
CREATE INDEX "EventMapPoint_eventId_idx" ON "EventMapPoint"("eventId");
CREATE INDEX "EventMapPoint_mapPointId_idx" ON "EventMapPoint"("mapPointId");
CREATE UNIQUE INDEX "EventMapPoint_eventId_mapPointId_key" ON "EventMapPoint"("eventId", "mapPointId");
CREATE TABLE "new_PointEquipment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointId" INTEGER NOT NULL,
    "equipmentId" INTEGER NOT NULL,
    "lengthOptionId" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "geometryGeoJson" TEXT,
    "drawnLength" REAL,
    "installationDateTime" DATETIME,
    "removalDateTime" DATETIME,
    "eventId" INTEGER,
    CONSTRAINT "PointEquipment_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "MapPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PointEquipment_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PointEquipment_lengthOptionId_fkey" FOREIGN KEY ("lengthOptionId") REFERENCES "EquipmentLength" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PointEquipment_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_PointEquipment" ("drawnLength", "equipmentId", "eventId", "geometryGeoJson", "id", "installationDateTime", "lengthOptionId", "pointId", "quantity", "removalDateTime") SELECT "drawnLength", "equipmentId", "eventId", "geometryGeoJson", "id", "installationDateTime", "lengthOptionId", "pointId", "quantity", "removalDateTime" FROM "PointEquipment";
DROP TABLE "PointEquipment";
ALTER TABLE "new_PointEquipment" RENAME TO "PointEquipment";
CREATE INDEX "PointEquipment_pointId_idx" ON "PointEquipment"("pointId");
CREATE INDEX "PointEquipment_equipmentId_idx" ON "PointEquipment"("equipmentId");
CREATE INDEX "PointEquipment_eventId_idx" ON "PointEquipment"("eventId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "VehiclePlacement_pointId_idx" ON "VehiclePlacement"("pointId");

-- CreateIndex
CREATE INDEX "VehiclePlacement_eventId_idx" ON "VehiclePlacement"("eventId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreferences_userId_key" ON "UserPreferences"("userId");

-- CreateIndex
CREATE INDEX "PointPhoto_pointId_idx" ON "PointPhoto"("pointId");
