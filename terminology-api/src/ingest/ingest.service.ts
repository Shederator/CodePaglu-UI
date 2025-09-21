import { Injectable, Logger } from '@nestjs/common';
import { Readable } from 'stream';
import csv from 'csv-parser';
import { DbService } from '../db/db.service';
import { IndexerService } from '../search/indexer.service';
import { transformNamasteRow } from './transformers/namaste';
import { transformIcd11Row } from './transformers/icd11';
import { AuditService } from '../audit/audit.service';
import { HapiService } from '../fhir/hapi.service';

export type IngestSystem = 'NAMASTE' | 'ICD11';

export type CanonicalMapping = {
  target: string;
  relationship: string;
  display: string;
};

export type CanonicalConcept = {
  code: string;
  display: string;
  synonyms: string[];
  language: string;
  transliteration: string | null;
  mappings: CanonicalMapping[];
  sourceRaw: Record<string, any>;
  _id?: string;
};

export interface IngestSummary {
  created: number;
  updated: number;
  errors: string[];
  indexed: number;
  indexErrors: string[];
  hapiCodeSystemUrl?: string | undefined;
  hapiCodeSystemId?: string | undefined;
  hapiConceptMapUrl?: string | undefined;
  hapiConceptMapId?: string | undefined;
}

@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);

  constructor(
    private readonly db: DbService,
    private readonly indexer: IndexerService,
    private readonly audit: AuditService,
    private readonly hapi: HapiService
  ) {}

  async ingestCsv(file: Express.Multer.File, system: IngestSystem, uploader?: string): Promise<IngestSummary> {
    if (!file) throw new Error('No file provided');
    if (!file.originalname?.toLowerCase().endsWith('.csv')) throw new Error('File must be a CSV file');
    if (file.size === 0) throw new Error('File is empty');
    if (file.size > 10 * 1024 * 1024) throw new Error('File too large. Maximum size is 10MB');

    let auditLogId: string | undefined;
    try {
      auditLogId = await this.audit.logAction('terminology_upload', {
        uploader: uploader || 'system',
        filename: file.originalname,
        fileSize: file.size,
        counts: { created: 0, updated: 0, errors: 0, indexed: 0 }
      });
    } catch {}

    const rows = await this.parseCsv(file);
    const mapped: CanonicalConcept[] = rows.map((row: any) => {
      if (system === 'NAMASTE') return transformNamasteRow(row);
      return transformIcd11Row(row);
    });

    // Filter invalid and deduplicate by code within this file to avoid ON CONFLICT multi-update
    const conceptsMap = new Map<string, CanonicalConcept>();
    for (const c of mapped) {
      const code = (c.code || '').trim();
      const display = (c.display || '').trim();
      if (!code || !display) continue;
      conceptsMap.set(code, c); // last wins
    }
    const concepts = Array.from(conceptsMap.values());

    const { created, updated } = await this.bulkUpsertConcepts(system, concepts);

    let indexed = 0;
    const indexErrors: string[] = [];
    try {
      // Build minimal Concept-like objects for indexing
      const docs = concepts.map((c) => ({
        system,
        code: c.code,
        display: c.display,
        synonyms: c.synonyms,
        language: c.language,
        transliteration: c.transliteration,
        mappings: c.mappings,
        sourceRaw: c.sourceRaw,
        createdAt: new Date(),
        updatedAt: new Date(),
      })) as any[];
      const res = await this.indexer.bulkIndexConcepts(docs as any);
      indexed = res.indexed;
      indexErrors.push(...res.errors);
    } catch (e: any) {
      indexErrors.push(e.message);
    }

    // Attempt to create/update CodeSystem (prefer for NAMASTE system only)
    let hapiCodeSystemUrl: string | undefined;
    let hapiCodeSystemId: string | undefined;
    let hapiConceptMapUrl: string | undefined;
    let hapiConceptMapId: string | undefined;
    try {
      if (system === 'NAMASTE' && concepts.length > 0) {
        const result = await this.hapi.createAndSaveCodeSystem(
          concepts.map((c) => ({ code: c.code, display: c.display })),
          auditLogId || 'unknown'
        );
        hapiCodeSystemUrl = result.url;
        hapiCodeSystemId = result.hapiId;
        hapiConceptMapUrl = result.conceptMapUrl;
        hapiConceptMapId = result.conceptMapId;
      }
    } catch (e: any) {
      // Non-fatal for E2E flow; continue
    }

    // Update audit log if created
    try {
      if (auditLogId) {
        await this.audit.updateAuditLog(auditLogId, ({
          counts: { created, updated, errors: 0, indexed },
          ...(hapiCodeSystemUrl ? { hapiCodeSystemUrl } : {}),
          ...(hapiCodeSystemId ? { hapiCodeSystemId } : {}),
          ...(hapiConceptMapUrl ? { hapiConceptMapUrl } : {}),
          ...(hapiConceptMapId ? { hapiConceptMapId } : {})
        } as any));
      }
    } catch {}

    return { created, updated, errors: [], indexed, indexErrors, hapiCodeSystemUrl, hapiCodeSystemId, hapiConceptMapUrl, hapiConceptMapId };
  }

  private async parseCsv(file: Express.Multer.File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const records: any[] = [];
      Readable.from(file.buffer)
        .pipe(csv())
        .on('data', (row) => records.push(row))
        .on('end', () => resolve(records))
        .on('error', (err) => reject(err));
    });
  }

  private async bulkUpsertConcepts(system: IngestSystem, concepts: CanonicalConcept[]): Promise<{ created: number; updated: number }> {
    if (concepts.length === 0) return { created: 0, updated: 0 };

    const columns = ['id', 'system', 'code', 'display', 'synonyms', 'language', 'transliteration', 'mappings', 'sourceRaw', 'updatedAt'];
    const BATCH_SIZE = 1000; // keep parameter count safe (< 10k per batch)

    let totalCreated = 0;
    let totalUpdated = 0;

    for (let start = 0; start < concepts.length; start += BATCH_SIZE) {
      const slice = concepts.slice(start, Math.min(start + BATCH_SIZE, concepts.length));

      const values: any[] = [];
      const chunks: string[] = [];
      let paramIndex = 1;

      for (const c of slice) {
        const id = c._id || `${system}:${c.code}`; // ensure unique id when table has no default
        chunks.push(`($${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}::jsonb, $${paramIndex++}, $${paramIndex++}, $${paramIndex++}::jsonb, $${paramIndex++}::jsonb, NOW())`);
        values.push(
          id,
          system,
          c.code,
          c.display,
          JSON.stringify(Array.isArray(c.synonyms) ? c.synonyms : []),
          c.language || null,
          c.transliteration || null,
          JSON.stringify(Array.isArray(c.mappings) ? c.mappings : []),
          JSON.stringify(c.sourceRaw || {})
        );
      }

      const sql = `
        INSERT INTO "public"."concepts" ("${columns[0]}", "${columns[1]}", "${columns[2]}", "${columns[3]}", "${columns[4]}", "${columns[5]}", "${columns[6]}", "${columns[7]}", "${columns[8]}", "${columns[9]}")
        VALUES ${chunks.join(', ')}
        ON CONFLICT ("system", "code") DO UPDATE
        SET "display" = EXCLUDED."display",
            "synonyms" = EXCLUDED."synonyms",
            "language" = EXCLUDED."language",
            "transliteration" = EXCLUDED."transliteration",
            "mappings" = EXCLUDED."mappings",
            "sourceRaw" = EXCLUDED."sourceRaw",
            "updatedAt" = NOW()
        RETURNING (xmax = 0) AS inserted;
      `;

      const result = await this.db.query(sql, values);
      const rows = result.rows as Array<{ inserted: boolean }>;
      const created = rows.filter(r => r.inserted).length;
      const updated = rows.length - created;
      totalCreated += created;
      totalUpdated += updated;

      this.logger.log(`Upserted batch ${start}-${start + slice.length - 1} for ${system}: created=${created}, updated=${updated}`);
    }

    this.logger.log(`Upserted ${concepts.length} concepts for system ${system}: created=${totalCreated}, updated=${totalUpdated}`);
    return { created: totalCreated, updated: totalUpdated };
  }
}


