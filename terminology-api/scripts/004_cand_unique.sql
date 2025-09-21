-- Ensure uniqueness treating NULL target_code as empty string
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'uq_cmc_source_target_coalesce'
  ) THEN
    CREATE UNIQUE INDEX uq_cmc_source_target_coalesce
      ON concept_map_candidates (source_system, source_code, target_system, COALESCE(target_code, ''));
  END IF;
END $$;
