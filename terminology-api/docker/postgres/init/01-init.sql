-- Initialize terminology database
-- This file will be executed when the PostgreSQL container starts for the first time

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create any initial tables or data here
-- The HAPI FHIR server will create its own tables via JPA
