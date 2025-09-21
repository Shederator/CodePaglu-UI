import { Injectable, Logger } from '@nestjs/common';
import { DbService } from '../db/db.service';

export interface CandidateFilters {
  status?: string | undefined;
  minScore?: number | undefined;
  limit?: number | undefined;
  offset?: number | undefined;
  sourceSystem?: string | undefined;
}

@Injectable()
export class MappingsService {
  private readonly logger = new Logger(MappingsService.name);
  constructor(private readonly db: DbService) {}

  async listCandidates(filters: CandidateFilters) {
    const where: string[] = [];
    const params: any[] = [];

    if (filters.status) {
      params.push(filters.status);
      where.push(`status = $${params.length}`);
    }
    if (typeof filters.minScore === 'number') {
      params.push(filters.minScore);
      where.push(`score >= $${params.length}`);
    }
    if (filters.sourceSystem) {
      params.push(filters.sourceSystem);
      where.push(`source_system = $${params.length}`);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
    const offset = Math.max(filters.offset ?? 0, 0);

    // Count
    const countSql = `SELECT COUNT(*)::bigint AS total FROM concept_map_candidates ${whereSql}`;
    const countRes = await this.db.query(countSql, params);
    const total = Number(countRes.rows?.[0]?.total || 0);

    // Page
    const pageParams = params.slice();
    pageParams.push(limit, offset);
    const pageSql = `
      SELECT id, source_system, source_code, source_display,
             target_system, target_code, target_display,
             score, method, status, metadata, created_at, updated_at
      FROM concept_map_candidates
      ${whereSql}
      ORDER BY score DESC NULLS LAST, updated_at DESC
      LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}
    `;
    const pageRes = await this.db.query(pageSql, pageParams);

    return {
      total,
      limit,
      offset,
      results: pageRes.rows,
    };
  }

  async approveCandidate(candidateId: string, equivalence: string, reviewer: string) {
    const allowed = new Set(['equivalent', 'narrower', 'broader', 'relatedto']);
    if (!allowed.has(equivalence)) {
      throw new Error('Invalid equivalence');
    }
    await this.db.query('BEGIN');
    try {
      const candRes = await this.db.query(
        `SELECT * FROM concept_map_candidates WHERE id=$1 FOR UPDATE`,
        [candidateId]
      );
      if (!candRes.rows.length) throw new Error('Candidate not found');
      const before = candRes.rows[0];
      if (before.status !== 'candidate') throw new Error('Candidate is not in candidate status');
      if (!before.target_code) throw new Error('Candidate has no target_code to approve');

      // Insert approved mapping
      const insRes = await this.db.query(
        `INSERT INTO concept_map_approved
         (id, conceptmap_id, source_system, source_code, source_display, target_system, target_code, target_display, equivalence, provenance)
         VALUES (md5(random()::text || clock_timestamp()::text), NULL, $1,$2,$3,$4,$5,$6,$7, '{}'::jsonb)
         RETURNING *`,
        [
          before.source_system,
          before.source_code,
          before.source_display,
          before.target_system,
          before.target_code,
          before.target_display,
          equivalence,
        ]
      );
      const approved = insRes.rows[0];

      // Update candidate
      const updRes = await this.db.query(
        `UPDATE concept_map_candidates
         SET status='approved', reviewer=$2, reviewed_at=now()
         WHERE id=$1 RETURNING *`,
        [candidateId, reviewer]
      );
      const after = updRes.rows[0];

      // Audit
      await this.db.query(
        `INSERT INTO mapping_changes (id, mapping_table, mapping_id, before, after, changed_by)
         VALUES (md5(random()::text || clock_timestamp()::text), 'concept_map_candidates', $1, $2::jsonb, $3::jsonb, $4)`,
        [candidateId, JSON.stringify(before), JSON.stringify(after), reviewer]
      );

      await this.db.query('COMMIT');
      return approved;
    } catch (e) {
      await this.db.query('ROLLBACK');
      throw e;
    }
  }

  async rejectCandidate(candidateId: string, reviewer: string, reason?: string) {
    await this.db.query('BEGIN');
    try {
      const candRes = await this.db.query(
        `SELECT * FROM concept_map_candidates WHERE id=$1 FOR UPDATE`,
        [candidateId]
      );
      if (!candRes.rows.length) throw new Error('Candidate not found');
      const before = candRes.rows[0];
      if (before.status !== 'candidate') throw new Error('Candidate is not in candidate status');

      let updRes;
      try {
        updRes = await this.db.query(
          `UPDATE concept_map_candidates
           SET status = 'rejected',
               reviewer = $2,
               reviewed_at = now(),
               metadata = COALESCE(metadata, '{}'::jsonb)
                          || (CASE WHEN $3::text IS NULL
                                   THEN '{}'::jsonb
                                   ELSE jsonb_build_object('reject_reason', $3::text)
                              END)
           WHERE id = $1 RETURNING *`,
          [candidateId, reviewer, reason ?? null]
        );
      } catch (err) {
        this.logger.error(
          { sql: 'UPDATE concept_map_candidates (reject)', params: [candidateId, reviewer, reason || null], err },
          'RejectCandidate failed'
        );
        throw err;
      }
      const after = updRes.rows[0];

      await this.db.query(
        `INSERT INTO mapping_changes (id, mapping_table, mapping_id, before, after, changed_by)
         VALUES (md5(random()::text || clock_timestamp()::text), 'concept_map_candidates', $1, $2::jsonb, $3::jsonb, $4)`,
        [candidateId, JSON.stringify(before), JSON.stringify(after), reviewer]
      );

      await this.db.query('COMMIT');
      return after;
    } catch (e) {
      await this.db.query('ROLLBACK');
      throw e;
    }
  }
}


