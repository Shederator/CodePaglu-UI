/*
  Warnings:

  - You are about to drop the column `codeSystemUrl` on the `ingest_logs` table. All the data in the column will be lost.
  - You are about to drop the column `hapiResponse` on the `ingest_logs` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."ingest_logs" DROP COLUMN "codeSystemUrl",
DROP COLUMN "hapiResponse",
ADD COLUMN     "hapiCodeSystemId" TEXT,
ADD COLUMN     "hapiCodeSystemUrl" TEXT;
