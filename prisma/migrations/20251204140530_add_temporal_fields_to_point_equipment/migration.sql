-- AlterTable
ALTER TABLE "PointEquipment" ADD COLUMN "installationDate" DATETIME;
ALTER TABLE "PointEquipment" ADD COLUMN "removalDate" DATETIME;

-- CreateIndex
CREATE INDEX "PointEquipment_installationDate_idx" ON "PointEquipment"("installationDate");

-- CreateIndex
CREATE INDEX "PointEquipment_removalDate_idx" ON "PointEquipment"("removalDate");
