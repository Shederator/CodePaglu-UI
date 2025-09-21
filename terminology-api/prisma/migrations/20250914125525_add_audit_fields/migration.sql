-- AlterTable
ALTER TABLE "public"."ingest_logs" ADD COLUMN     "action" TEXT NOT NULL DEFAULT 'terminology_upload',
ADD COLUMN     "fileSize" INTEGER,
ADD COLUMN     "filename" TEXT,
ADD COLUMN     "uploader" TEXT;
