-- CreateTable
CREATE TABLE "Equipment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "width" REAL,
    "height" REAL,
    "depth" REAL,
    "hasOccultation" BOOLEAN DEFAULT false
);

-- CreateTable
CREATE TABLE "EquipmentLength" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "equipmentId" INTEGER NOT NULL,
    "lengthMeters" REAL NOT NULL,
    "label" TEXT,
    CONSTRAINT "EquipmentLength_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MapPoint" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "description" TEXT,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "PointEquipment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "pointId" INTEGER NOT NULL,
    "equipmentId" INTEGER NOT NULL,
    "lengthOptionId" INTEGER,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "PointEquipment_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "MapPoint" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PointEquipment_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "Equipment" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PointEquipment_lengthOptionId_fkey" FOREIGN KEY ("lengthOptionId") REFERENCES "EquipmentLength" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Equipment_slug_key" ON "Equipment"("slug");

-- CreateIndex
CREATE INDEX "EquipmentLength_equipmentId_idx" ON "EquipmentLength"("equipmentId");

-- CreateIndex
CREATE INDEX "PointEquipment_pointId_idx" ON "PointEquipment"("pointId");

-- CreateIndex
CREATE INDEX "PointEquipment_equipmentId_idx" ON "PointEquipment"("equipmentId");
