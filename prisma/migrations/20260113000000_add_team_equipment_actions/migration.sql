-- Drop EventPerson table (replaced by EventTeam)
DROP TABLE IF EXISTS "EventPerson";

-- Drop implicit _EventTeams table if exists
DROP TABLE IF EXISTS "_EventTeams";

-- Add email and phone to Person
ALTER TABLE "Person" ADD COLUMN "email" TEXT;
ALTER TABLE "Person" ADD COLUMN "phone" TEXT;

-- Add role to User
ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'USER';

-- Add eventId to PointEquipment
ALTER TABLE "PointEquipment" ADD COLUMN "eventId" INTEGER;
ALTER TABLE "PointEquipment" ADD COLUMN "geometryGeoJson" TEXT;
ALTER TABLE "PointEquipment" ADD COLUMN "drawnLength" REAL;

-- CreateTable EventTeam (explicit relation table)
CREATE TABLE "EventTeam" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventId" INTEGER NOT NULL,
    "teamId" INTEGER NOT NULL,
    "addedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EventTeam_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EventTeam_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable EquipmentAction
CREATE TABLE "EquipmentAction" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointEquipmentId" INTEGER NOT NULL,
    "teamId" INTEGER NOT NULL,
    "actionType" TEXT NOT NULL,
    "scheduledDateTime" DATETIME,
    "completedDateTime" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EquipmentAction_pointEquipmentId_fkey" FOREIGN KEY ("pointEquipmentId") REFERENCES "PointEquipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "EquipmentAction_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex for Person email (unique)
CREATE UNIQUE INDEX "Person_email_key" ON "Person"("email");

-- CreateIndex for PointEquipment eventId
CREATE INDEX "PointEquipment_eventId_idx" ON "PointEquipment"("eventId");

-- CreateIndex for EventTeam
CREATE UNIQUE INDEX "EventTeam_eventId_teamId_key" ON "EventTeam"("eventId", "teamId");
CREATE INDEX "EventTeam_eventId_idx" ON "EventTeam"("eventId");
CREATE INDEX "EventTeam_teamId_idx" ON "EventTeam"("teamId");

-- CreateIndex for EquipmentAction
CREATE INDEX "EquipmentAction_pointEquipmentId_idx" ON "EquipmentAction"("pointEquipmentId");
CREATE INDEX "EquipmentAction_teamId_idx" ON "EquipmentAction"("teamId");
CREATE INDEX "EquipmentAction_actionType_idx" ON "EquipmentAction"("actionType");

-- Add updatedAt to EventMapPoint
ALTER TABLE "EventMapPoint" ADD COLUMN "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Add icon to AttentionPoint
ALTER TABLE "AttentionPoint" ADD COLUMN "icon" TEXT NOT NULL DEFAULT 'AlertTriangle';
