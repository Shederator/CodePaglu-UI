CREATE TABLE IF NOT EXISTS mapping_changes (
  id TEXT PRIMARY KEY,            -- cuid
  mapping_table TEXT NOT NULL,    -- 'concept_map_candidates' or 'concept_map_approved'
  mapping_id TEXT NOT NULL,       -- candidate or approved id
  before JSONB,
  after JSONB,
  changed_by TEXT,
  changed_at TIMESTAMP DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_mapping_changes_mapping ON mapping_changes(mapping_table, mapping_id);
