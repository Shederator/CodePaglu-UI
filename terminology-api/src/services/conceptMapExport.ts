import { Pool, PoolConfig } from 'pg';

type ExportMode = 'dry' | 'live';
type GroupByMode = 'versionedName' | 'batch';

export interface ExportApprovedMappingsOptions {
  mode: ExportMode;
  batchSize?: number;
  groupBy?: GroupByMode;
  createdAfter?: Date | string;
  createdBefore?: Date | string;
  publisher?: string;
  versionLabel?: string; // optional explicit version override
}

interface ApprovedMappingRow {
  id: string;
  conceptmap_id: string | null;
  source_system: string;
  source_code: string;
  source_display: string;
  target_system: string;
  target_code: string;
  target_display: string;
  equivalence: string;
  provenance: any | null;
  created_at: string;
}

interface FhirConceptMapTarget {
  code: string;
  display?: string;
  equivalence:
    | 'relatedto'
    | 'equivalent'
    | 'equal'
    | 'wider'
    | 'subsumes'
    | 'narrower'
    | 'specializes'
    | 'inexact'
    | 'unmatched'
    | 'disjoint';
}

interface FhirConceptMapElement {
  code: string;
  display?: string;
  target?: FhirConceptMapTarget[];
}

interface FhirConceptMap {
  resourceType: 'ConceptMap';
  url: string;
  version?: string;
  name: string;
  status: 'draft' | 'active' | 'retired' | 'unknown';
  date?: string;
  publisher?: string;
  group: Array<{
    source: string;
    target: string;
    element: FhirConceptMapElement[];
  }>;
}

interface ExportSummary {
  exportedCount: number;
  failures: Array<{ batchIndex: number; error: string }>;
  conceptMaps?: FhirConceptMap[]; // present in dry mode
}

function getPgPool(): Pool {
  const config: PoolConfig = {
    connectionString: process.env['DATABASE_URL'],
    max: 5,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  };
  return new Pool(config);
}

function toIsoString(input?: Date | string): string | undefined {
  if (!input) return undefined;
  if (input instanceof Date) return input.toISOString();
  const d = new Date(input);
  return isNaN(d.getTime()) ? undefined : d.toISOString();
}

function formatVersionLabel(explicit?: string): string {
  if (explicit) return explicit;
  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function buildConceptMapPayload(
  rows: ApprovedMappingRow[],
  opts: Required<Pick<ExportApprovedMappingsOptions, 'publisher' | 'groupBy'>> & {
    version: string;
    batchIndex: number;
  }
): FhirConceptMap {
  const publicBase = (process.env['PUBLIC_BASE_URL'] || 'http://localhost:8080/fhir').replace(/\/$/, '');
  const sourceSystemCanonical = `${publicBase}/CodeSystem/NAMASTE`;
  const targetSystemCanonical = 'http://id.who.int/icd/release/11/mms';

  const version = opts.version;
  const nameBase = `NAMASTE_to_ICD11_${version}`;
  const name = opts.groupBy === 'batch' ? `${nameBase}_b${opts.batchIndex + 1}` : nameBase;
  const url = `${publicBase}/ConceptMap/${name}`;

  // Group rows by source (code+display) and aggregate targets
  const bySourceKey = new Map<string, FhirConceptMapElement>();
  for (const r of rows) {
    const key = `${r.source_code}\u0001${r.source_display}`;
    let el = bySourceKey.get(key);
    if (!el) {
      el = { code: r.source_code, display: r.source_display, target: [] };
      bySourceKey.set(key, el);
    }
    (el.target as FhirConceptMapTarget[]).push({
      code: r.target_code,
      display: r.target_display,
      equivalence: (r.equivalence as any) || 'relatedto',
    });
  }

  const elements = Array.from(bySourceKey.values());

  const cm: FhirConceptMap = {
    resourceType: 'ConceptMap',
    url,
    version,
    name,
    status: 'active',
    date: new Date().toISOString(),
    publisher: opts.publisher,
    group: [
      {
        source: sourceSystemCanonical,
        target: targetSystemCanonical,
        element: elements,
      },
    ],
  };
  return cm;
}

async function postToHapi(resourceType: string, body: any): Promise<{ id: string; raw: any }>
{
  const base = (process.env['HAPI_FHIR_URL'] || 'http://localhost:8080/fhir').replace(/\/$/, '');
  const resp = await fetch(`${base}/${resourceType}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/fhir+json',
      'Accept': 'application/fhir+json',
    },
    body: JSON.stringify(body),
  });
  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(`HAPI POST ${resourceType} failed: ${resp.status} ${resp.statusText} - ${text}`);
  }
  const json = text ? JSON.parse(text) : {};
  if (!json?.id) {
    throw new Error(`HAPI POST ${resourceType} returned no id: ${text}`);
  }
  return { id: json.id, raw: json };
}

async function findConceptMapIdByUrl(url: string): Promise<string | null> {
  const base = (process.env['HAPI_FHIR_URL'] || 'http://localhost:8080/fhir').replace(/\/$/, '');
  const searchUrl = `${base}/ConceptMap?url=${encodeURIComponent(url)}`;
  const resp = await fetch(searchUrl, { headers: { 'Accept': 'application/fhir+json' } });
  if (!resp.ok) return null;
  const bundle = (await resp.json()) as any;
  const id = bundle?.entry?.[0]?.resource?.id;
  return id || null;
}

function buildProvenance(conceptMapId: string, publisher: string) {
  return {
    resourceType: 'Provenance',
    recorded: new Date().toISOString(),
    target: [{ reference: `ConceptMap/${conceptMapId}` }],
    agent: [
      {
        type: {
          coding: [
            {
              system: 'http://terminology.hl7.org/CodeSystem/provenance-participant-type',
              code: 'author',
            },
          ],
        },
        who: { display: publisher },
      },
    ],
    activity: {
      coding: [
        { system: 'https://yourdomain/fhir/CodeSystem/export-activity', code: 'map-export', display: 'Map Export' },
      ],
    },
    reason: [
      {
        coding: [
          { system: 'https://yourdomain/fhir/CodeSystem/export-activity', code: 'map-export', display: 'Map Export' },
        ],
        text: 'Automated export of approved mappings to HAPI FHIR'
      }
    ],
  };
}

export async function exportApprovedMappings(options: ExportApprovedMappingsOptions): Promise<ExportSummary> {
  const mode: ExportMode = options.mode;
  const batchSize = Math.max(1, Math.min(options.batchSize ?? 500, 5000));
  const groupBy: GroupByMode = options.groupBy ?? 'versionedName';
  const publisher = options.publisher ?? 'NAMASTE Program';
  const version = formatVersionLabel(options.versionLabel);
  const createdAfterIso = toIsoString(options.createdAfter);
  const createdBeforeIso = toIsoString(options.createdBefore);

  const pool = getPgPool();
  try {
    // Build WHERE clause
    const where: string[] = [];
    const params: any[] = [];
    if (createdAfterIso) {
      params.push(createdAfterIso);
      where.push(`created_at >= $${params.length}`);
    }
    if (createdBeforeIso) {
      params.push(createdBeforeIso);
      where.push(`created_at <= $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const selectSql = `
      SELECT id, conceptmap_id, source_system, source_code, source_display,
             target_system, target_code, target_display, equivalence, provenance, created_at
      FROM concept_map_approved
      ${whereSql}
      ORDER BY created_at ASC, id ASC`;

    const res = await pool.query<ApprovedMappingRow>(selectSql, params);
    const rows = res.rows || [];

    if (!rows.length) {
      const base = { exportedCount: 0, failures: [] as Array<{ batchIndex: number; error: string }> };
      return mode === 'dry' ? { ...base, conceptMaps: [] } : base;
    }

    const batches = chunkArray(rows, batchSize);
    const failures: Array<{ batchIndex: number; error: string }> = [];
    const dryPayloads: FhirConceptMap[] = [];
    let exportedCount = 0;

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]!;
      const conceptMap = buildConceptMapPayload(batch, { publisher, groupBy, version, batchIndex: i });

      if (mode === 'dry') {
        dryPayloads.push(conceptMap);
        continue;
      }

      // live mode: POST ConceptMap (or reuse existing), update DB, create Provenance
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        let conceptMapId: string | null = null;
        try {
          const cmResp = await postToHapi('ConceptMap', conceptMap);
          conceptMapId = cmResp.id;
        } catch (err: any) {
          const msg = String(err?.message || '');
          if (msg.includes('422')) {
            // Already exists – find by URL
            conceptMapId = await findConceptMapIdByUrl(conceptMap.url);
            if (!conceptMapId) throw err;
          } else {
            throw err;
          }
        }

        const ids = batch.map(b => b.id);
        // Update approved rows with conceptmap_id and url
        await client.query(
          `UPDATE concept_map_approved
           SET conceptmap_id = $1,
               provenance = COALESCE(provenance, '{}'::jsonb) || jsonb_build_object('hapi_conceptmap_url', $2::text)
           WHERE id = ANY($3::text[])`,
          [conceptMapId, conceptMap.url, ids]
        );

        // Create provenance and save reference
        const prov = buildProvenance(conceptMapId!, publisher);
        const provResp = await postToHapi('Provenance', prov);
        await client.query(
          `UPDATE concept_map_approved
           SET provenance = COALESCE(provenance, '{}'::jsonb) || jsonb_build_object('hapi_provenance_id', $1::text)
           WHERE id = ANY($2::text[])`,
          [provResp.id, ids]
        );

        await client.query('COMMIT');
        exportedCount += batch.length;
      } catch (err: any) {
        await client.query('ROLLBACK');
        failures.push({ batchIndex: i, error: String(err?.message || err) });
      } finally {
        client.release();
      }
    }

    const summary: ExportSummary = { exportedCount, failures };
    if (mode === 'dry') summary.conceptMaps = dryPayloads;
    return summary;
  } finally {
    await pool.end();
  }
}


