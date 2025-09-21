-- CreateTable
CREATE TABLE "public"."concept_map_candidates" (
    id TEXT NOT NULL,
    source_system TEXT NOT NULL,
    source_code TEXT NOT NULL,
    source_display TEXT NOT NULL,
    target_system TEXT NOT NULL,
    target_code TEXT,
    target_display TEXT,
    score DECIMAL(5,4) NOT NULL,
    method TEXT,
    status TEXT NOT NULL DEFAULT 'candidate',
    reviewer TEXT,
    reviewed_at TIMESTAMP(3),
    metadata JSONB,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concept_map_candidates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."concept_map_approved" (
    id TEXT NOT NULL,
    conceptmap_id TEXT,
    source_system TEXT NOT NULL,
    source_code TEXT NOT NULL,
    source_display TEXT NOT NULL,
    target_system TEXT NOT NULL,
    target_code TEXT NOT NULL,
    target_display TEXT NOT NULL,
    equivalence TEXT NOT NULL,
    provenance JSONB,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "concept_map_approved_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_cmc_source" ON "public"."concept_map_candidates"(source_system, source_code);

-- CreateIndex
CREATE INDEX "idx_cmc_status_score" ON "public"."concept_map_candidates"(status, score DESC);

-- CreateIndex
CREATE INDEX "idx_cma_source" ON "public"."concept_map_approved"(source_system, source_code);

-- Unique index to support upserts in candidate generation
CREATE UNIQUE INDEX "uq_cmc_source_target" ON "public"."concept_map_candidates"(source_system, source_code, target_system, target_code);
