-- Database Reset Script
-- This script drops all tables and data from the terminology database
-- WARNING: This will permanently delete ALL data!

-- Drop all tables in the correct order to handle foreign key constraints
DROP TABLE IF EXISTS "concept_map_candidates" CASCADE;
DROP TABLE IF EXISTS "concept_map_approved" CASCADE;
DROP TABLE IF EXISTS "ingest_logs" CASCADE;
DROP TABLE IF EXISTS "concepts" CASCADE;

-- Drop Prisma migration tracking table
DROP TABLE IF EXISTS "_prisma_migrations" CASCADE;

-- Drop any sequences that might exist
DROP SEQUENCE IF EXISTS concept_map_candidates_id_seq CASCADE;
DROP SEQUENCE IF EXISTS concept_map_approved_id_seq CASCADE;
DROP SEQUENCE IF EXISTS ingest_logs_id_seq CASCADE;
DROP SEQUENCE IF EXISTS concepts_id_seq CASCADE;

-- Drop any custom types or functions if they exist
DROP TYPE IF EXISTS concept_status CASCADE;
DROP TYPE IF EXISTS mapping_status CASCADE;

-- Show remaining tables (should be empty)
SELECT tablename FROM pg_tables WHERE schemaname = 'public';

-- Show database size after cleanup
SELECT pg_size_pretty(pg_database_size(current_database())) as database_size;

VACUUM FULL;

-- Confirmation message
SELECT 'Database reset completed successfully!' as status;
