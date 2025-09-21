-- AlterTable
ALTER TABLE "public"."concepts" ADD COLUMN     "language" TEXT,
ADD COLUMN     "mappings" JSONB,
ADD COLUMN     "transliteration" TEXT;
