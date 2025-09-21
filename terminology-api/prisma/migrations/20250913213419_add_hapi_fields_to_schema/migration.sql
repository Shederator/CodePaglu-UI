/*
  Warnings:

  - You are about to drop the column `codeSystemId` on the `ingest_logs` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."ingest_logs" DROP COLUMN "codeSystemId";
