/*
  Warnings:

  - You are about to drop the column `hapiId` on the `ingest_logs` table. All the data in the column will be lost.
  - You are about to drop the column `hapiUrl` on the `ingest_logs` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."ingest_logs" DROP COLUMN "hapiId",
DROP COLUMN "hapiUrl",
ADD COLUMN     "codeSystemUrl" TEXT,
ADD COLUMN     "hapiResponse" JSONB;
