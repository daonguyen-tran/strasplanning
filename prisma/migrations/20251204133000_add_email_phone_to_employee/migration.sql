/* AlterTable */
ALTER TABLE "Employee" ADD COLUMN "email" TEXT;
ALTER TABLE "Employee" ADD COLUMN "phone" TEXT;

/* CreateIndex */
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");
