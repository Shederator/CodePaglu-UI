-- AlterTable
ALTER TABLE "public"."ingest_logs" ADD COLUMN     "codeSystemId" TEXT,
ADD COLUMN     "hapiId" TEXT,
ADD COLUMN     "hapiUrl" TEXT;
