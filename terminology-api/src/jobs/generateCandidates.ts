/*
 Idempotent bulk candidate generator
 Usage: npx ts-node src/jobs/generateCandidates.ts --batchSize=500 --from=0 --to=9999 --dry-run
 After build: node dist/jobs/generateCandidates.js --dry-run
*/

import { DbService } from '../db/db.service';
import { getEsClient } from '../search/es.client';
import { spawn } from 'child_process';

type ConceptRow = { id: string; code: string; display: string; synonyms?: any; transliteration?: string | null };

// Relax thresholds to improve recall
const EXACT_THRESHOLD = 0.85;
const CANDIDATE_THRESHOLD = 0.6;
const MAX_CANDIDATES_PER_SOURCE = Number(process.env['MAX_CANDIDATES_PER_SOURCE'] || 20);
const MAX_TOKEN_DF = Number(process.env['MAX_TOKEN_DF'] || 2000); // skip overly common tokens
const MAX_CANDIDATE_POOL = Number(process.env['MAX_CANDIDATE_POOL'] || 1500); // cap union size per source
const USE_ES = String(process.env['USE_ES'] ?? 'true') === 'true';
const ES_TOP_K = Number(process.env['ES_TOP_K'] || 40);

// Lightweight normalization that preserves domain words (no stopword removal)
function stripDiacritics(input: string): string {
  return (input || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function removePunctuationKeepHyphenSlash(input: string): string {
  let out = (input || '').replace(/[^a-z0-9\-\/\s]/g, ' ');
  out = out.replace(/\s*-\s*/g, '-').replace(/\s*\/\s*/g, '/');
  return out;
}

function normalizeLoose(input: string): string {
  if (!input) return '';
  let s = input.toLowerCase();
  s = stripDiacritics(s);
  s = removePunctuationKeepHyphenSlash(s);
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

function tokenizeLoose(input: string): string[] {
  const s = normalizeLoose(input);
  return s ? s.split(' ').filter(Boolean) : [];
}

function fingerprintLoose(input: string): string {
  const toks = Array.from(new Set(tokenizeLoose(input)));
  toks.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return toks.join(' ');
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;
  const prev: number[] = new Array(lb + 1).fill(0);
  const curr: number[] = new Array(lb + 1).fill(0);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      const ins = (curr[j - 1] ?? Number.POSITIVE_INFINITY) + 1;
      const del = (prev[j] ?? Number.POSITIVE_INFINITY) + 1;
      const sub = (prev[j - 1] ?? Number.POSITIVE_INFINITY) + cost;
      curr[j] = Math.min(ins, del, sub);
    }
    for (let j = 0; j <= lb; j++) prev[j] = curr[j] as number;
  }
  return prev[lb] as number;
}

function scoreLoose(a: string, b: string): number {
  const na = normalizeLoose(a || '');
  const nb = normalizeLoose(b || '');
  if (!na && !nb) return 1;
  if (na === nb) return 1;
  const ta = tokenizeLoose(na);
  const tb = tokenizeLoose(nb);
  const setB = new Set(tb);
  let intersect = 0;
  for (const t of ta) if (setB.has(t)) intersect++;
  const denom = Math.max(Math.min(ta.length, tb.length), 1);
  const tokenOverlap = intersect / denom;
  const fa = fingerprintLoose(na);
  const fb = fingerprintLoose(nb);
  const maxLen = Math.max(fa.length, fb.length, 1);
  const dist = levenshtein(fa, fb);
  const normLev = dist / maxLen;
  const score = 0.5 * tokenOverlap + 0.5 * (1 - normLev);
  return Math.max(0, Math.min(1, Number(score.toFixed(6))));
}

function buildTextVariants(row: ConceptRow): string[] {
  const set = new Set<string>();
  const push = (v?: string | null) => {
    const s = (v ?? '').toString().trim();
    if (s) set.add(s);
  };
  push(row.display || row.code);
  if (row.transliteration) push(row.transliteration);
  if (Array.isArray(row.synonyms)) for (const s of row.synonyms) push(String(s || ''));
  return Array.from(set);
}

function buildTokenSetFromTexts(texts: string[]): Set<string> {
  const out = new Set<string>();
  for (const t of texts) {
    for (const tok of tokenizeLoose(t)) out.add(tok);
  }
  return out;
}

type CandidateInsert = {
  sourceSystem: string;
  sourceCode: string;
  sourceDisplay: string;
  targetSystem: string;
  targetCode: string;
  targetDisplay: string;
  score: number;
  method: string;
  metadata: any;
};

async function bulkUpsertCandidates(db: DbService, rows: CandidateInsert[]): Promise<number> {
  if (!rows.length) return 0;
  const CHUNK = 500; // keep param count safe
  let affected = 0;
  for (let start = 0; start < rows.length; start += CHUNK) {
    const slice = rows.slice(start, Math.min(start + CHUNK, rows.length));
    const values: any[] = [];
    const placeholders: string[] = [];
    let p = 1;
    for (const r of slice) {
      placeholders.push(
        `(md5(random()::text || clock_timestamp()::text), $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, $${p++}, 'candidate', $${p++}::jsonb)`
      );
      values.push(
        r.sourceSystem,
        r.sourceCode,
        r.sourceDisplay,
        r.targetSystem,
        r.targetCode,
        r.targetDisplay,
        r.score,
        r.method,
        JSON.stringify(r.metadata)
      );
    }
    const sql = `
      INSERT INTO concept_map_candidates
        (id, source_system, source_code, source_display, target_system, target_code, target_display, score, method, status, metadata)
      VALUES ${placeholders.join(', ')}
      ON CONFLICT (source_system, source_code, target_system, target_code)
      DO UPDATE SET
        score = GREATEST(concept_map_candidates.score, EXCLUDED.score),
        method = EXCLUDED.method,
        metadata = EXCLUDED.metadata,
        updated_at = now()
    `;
    const res = await db.query(sql, values);
    affected += res.rowCount || 0;
  }
  return affected;
}

function parseArgs(): Record<string, string | boolean | number> {
  const args: Record<string, string | boolean | number> = {} as any;
  for (const a of process.argv.slice(2)) {
    const m = a.match(/^--([^=]+)(=(.*))?$/);
    if (m) {
      const key: string = m[1] || '';
      const val = m[3] ?? 'true';
      const num = Number(val);
      args[key] = isNaN(num) ? (val === 'true' ? true : val === 'false' ? false : val) : num;
    }
  }
  return args;
}

async function main() {
  const args = parseArgs();
  const batchSize = Number(args['batchSize'] || 1000);
  const from = Number(args['from'] || 0);
  const to = Number(args['to'] || Number.POSITIVE_INFINITY);
  const dryRun = Boolean(args['dry-run'] || false);
  const workers = Number(args['workers'] || 1);

  const db = new DbService();

  // Orchestrate multi-process workload if requested
  if (workers > 1) {
    const countRes = await db.query('SELECT COUNT(*)::int AS c FROM concepts WHERE system=$1', ['NAMASTE']);
    const total = Number(countRes.rows?.[0]?.c || 0);
    const part = Math.ceil(total / workers);
    const procs: Promise<{ code: number | null }>[] = [];
    for (let i = 0; i < workers; i++) {
      const start = i * part;
      const end = Math.min(start + part, total);
      if (start >= end) break;
      const scriptPath: string = (typeof process.argv[1] === 'string' && process.argv[1]) ? process.argv[1] : __filename;
      const child = spawn(process.execPath, [
        scriptPath,
        `--from=${start}`,
        `--to=${end}`,
        `--batchSize=${batchSize}`
      ], {
        stdio: 'inherit',
        env: process.env,
      });
      procs.push(new Promise((resolve) => child.on('exit', (code: number | null) => resolve({ code }))));
    }
    const results = await Promise.all(procs);
    const failed = results.filter(r => (r.code ?? 0) !== 0).length;
    // eslint-disable-next-line no-console
    console.log(`Workers finished: total=${results.length} failed=${failed}`);
    return;
  }

  // Load NAMASTE and ICD concepts (include transliteration for better cross-language matching)
  const namRes = await db.query(
    'SELECT id, code, display, synonyms, transliteration FROM concepts WHERE system=$1 ORDER BY code',
    ['NAMASTE']
  );
  const icdRes = await db.query(
    'SELECT id, code, display, synonyms, transliteration FROM concepts WHERE system=$1 ORDER BY code',
    ['ICD11']
  );

  const namaste: ConceptRow[] = namRes.rows;
  const icd: ConceptRow[] = icdRes.rows;

  // ES client (optional)
  const esClient = USE_ES ? getEsClient() : null;

  // Precompute token sets for ICD using display+synonyms+transliteration and build inverted index (fallback if ES disabled)
  const icdIndex = !USE_ES ? icd.map((r, i) => {
    const texts = buildTextVariants(r);
    const tokenSet = buildTokenSetFromTexts(texts);
    return { idx: i, row: r, tokens: tokenSet };
  }) : [] as any[];
  const icdByToken = !USE_ES ? new Map<string, number[]>() : null as any;
  const icdByFirstChar = !USE_ES ? new Map<string, number[]>() : null as any;
  if (!USE_ES) {
    for (const item of icdIndex) {
      for (const tok of item.tokens) {
        if (!icdByToken.has(tok)) icdByToken.set(tok, []);
        icdByToken.get(tok)!.push(item.idx);
      }
      const fc = (normalizeLoose(item.row.display || item.row.code)[0] || '').toLowerCase();
      if (fc) {
        if (!icdByFirstChar.has(fc)) icdByFirstChar.set(fc, []);
        icdByFirstChar.get(fc)!.push(item.idx);
      }
    }
  }

  async function searchIcdCandidatesEs(src: ConceptRow): Promise<ConceptRow[]> {
    if (!esClient) return [];
    try {
      const variants = buildTextVariants(src);
      const queryString = variants.slice(0, 1).join(' ');
      const resp = await esClient.search({
        index: 'terminology-concepts',
        size: ES_TOP_K,
        query: {
          bool: {
            must: [
              { term: { system: 'ICD11' } },
              {
                multi_match: {
                  query: queryString,
                  fields: ['display^2', 'synonyms^1.5', 'transliteration'],
                  type: 'best_fields',
                  fuzziness: 'AUTO'
                }
              }
            ]
          }
        },
        _source: ['code', 'display', 'synonyms', 'transliteration']
      } as any);
      const hits = (resp as any).hits?.hits || [];
      return hits.map((h: any) => ({
        id: '',
        code: h._source?.code,
        display: h._source?.display,
        synonyms: h._source?.synonyms || [],
        transliteration: h._source?.transliteration || null,
      }));
    } catch {
      return [];
    }
  }

  let processed = 0;
  let inserted = 0;
  for (let i = from; i < Math.min(namaste.length, to); i += batchSize) {
    const batch = namaste.slice(i, i + batchSize);
    for (const src of batch) {
      processed++;
      const srcTexts = buildTextVariants(src);
      const srcTokens = buildTokenSetFromTexts(srcTexts);
      const srcFirst = (normalizeLoose(src.display || src.code)[0] || '').toLowerCase();
      // Relaxed prefilter: keep ICD entries that share any token OR same first character
      const candidates: Array<{ target: ConceptRow; score: number; method: string }> = [];
      if (USE_ES) {
        const targets = await searchIcdCandidatesEs(src);
        for (const target of targets) {
          const tgtTexts = buildTextVariants(target);
          const tgtVar = tgtTexts.slice(0, 1);
          if (target.transliteration) tgtVar.push(target.transliteration);
          if (Array.isArray(target.synonyms)) tgtVar.push(...(target.synonyms as string[]).slice(0, 5));

          let best = 0;
          const srcVar = srcTexts.slice(0, 1);
          if (src.transliteration) srcVar.push(src.transliteration);
          if (Array.isArray(src.synonyms)) srcVar.push(...(src.synonyms as string[]).slice(0, 5));
          for (const a of srcVar) for (const b of tgtVar) best = Math.max(best, scoreLoose(a, b));
          const s = best;
          if (s >= CANDIDATE_THRESHOLD) {
            candidates.push({ target, score: s, method: s >= EXACT_THRESHOLD ? 'es+fuzzy-exact' : 'es+fuzzy' });
          }
        }
      } else {
        // Gather candidate ICD indices by union of token postings
        const candidateIdxSet = new Set<number>();
        const srcTokenArr = Array.from(srcTokens);
        srcTokenArr.sort((a, b) => {
          const da = (icdByToken.get(a) || []).length || Number.POSITIVE_INFINITY;
          const db = (icdByToken.get(b) || []).length || Number.POSITIVE_INFINITY;
          return da - db;
        });
        for (const tk of srcTokenArr) {
          const arr = icdByToken.get(tk);
          const df = arr ? arr.length : Number.POSITIVE_INFINITY;
          if (!arr || df > MAX_TOKEN_DF) continue;
          for (const idx of arr) {
            candidateIdxSet.add(idx);
            if (candidateIdxSet.size >= MAX_CANDIDATE_POOL) break;
          }
          if (candidateIdxSet.size >= MAX_CANDIDATE_POOL) break;
        }
        if (candidateIdxSet.size === 0 && srcFirst) {
          const letter = icdByFirstChar.get(srcFirst) || [];
          for (let i = 0; i < Math.min(1000, letter.length); i++) candidateIdxSet.add(letter[i]!);
        }

        for (const idx of candidateIdxSet) {
          const t = icdIndex[idx]!;
          const tgtTexts = buildTextVariants(t.row);
          const tgtVar = tgtTexts.slice(0, 1);
          if (t.row.transliteration) tgtVar.push(t.row.transliteration);
          if (Array.isArray(t.row.synonyms)) tgtVar.push(...(t.row.synonyms as string[]).slice(0, 5));

          let best = 0;
          const srcVar = srcTexts.slice(0, 1);
          if (src.transliteration) srcVar.push(src.transliteration);
          if (Array.isArray(src.synonyms)) srcVar.push(...(src.synonyms as string[]).slice(0, 5));
          for (const a of srcVar) for (const b of tgtVar) best = Math.max(best, scoreLoose(a, b));

          let boost = 0;
          if (src.transliteration) {
            const trTokens = new Set(tokenizeLoose(src.transliteration));
            if ([...trTokens].some((tk) => t.tokens.has(tk))) boost += 0.05;
          }
          const s = Math.min(1, best + boost);
          if (s >= CANDIDATE_THRESHOLD) {
            candidates.push({ target: t.row, score: s, method: s >= EXACT_THRESHOLD ? 'fuzzy-exact' : 'fuzzy' });
          }
        }
      }
      candidates.sort((a, b) => b.score - a.score);
      const top = candidates.slice(0, MAX_CANDIDATES_PER_SOURCE);

      if (dryRun) {
        continue;
      }

      // Accumulate rows for bulk upsert after the batch
      const pending: CandidateInsert[] = [];
      for (const c of top) {
        const md = {
          evidence: c.method,
          confidence: c.score >= EXACT_THRESHOLD ? 'high' : 'medium',
          score: c.score,
        } as any;
        pending.push({
          sourceSystem: 'NAMASTE',
          sourceCode: src.code,
          sourceDisplay: src.display,
          targetSystem: 'ICD11',
          targetCode: c.target.code,
          targetDisplay: c.target.display,
          score: c.score,
          method: c.method,
          metadata: md,
        });
      }

      if (pending.length > 0) {
        const affected = await bulkUpsertCandidates(db, pending);
        inserted += affected;
      }
      if (processed % 100 === 0) {
        // eslint-disable-next-line no-console
        console.log(`Progress: processed=${processed} insertedSoFar=${inserted}`);
      }
    }
    // eslint-disable-next-line no-console
    console.log(`Processed=${processed} Inserted/Upserts=${inserted}`);
  }
  // eslint-disable-next-line no-console
  console.log(`Done. Processed=${processed}, Inserted/Upserts=${inserted}`);

  // Summary metrics
  try {
    const summary = await db.query(
      `SELECT 
         COUNT(*)::bigint AS total_candidates,
         COUNT(DISTINCT source_code)::bigint AS sources_with_candidates,
         COUNT(DISTINCT target_code)::bigint AS distinct_targets
       FROM concept_map_candidates
       WHERE status='candidate'`
    );
    const totals = summary.rows?.[0] || {} as any;
    const namCountRes = await db.query(`SELECT COUNT(*)::bigint AS total_nam FROM concepts WHERE system='NAMASTE'`);
    const totalNam = Number(namCountRes.rows?.[0]?.total_nam || 0);
    const mappedSources = Number(totals.total_candidates ? totals.sources_with_candidates : 0);
    const zeroMapped = Math.max(totalNam - mappedSources, 0);
    const topRes = await db.query(
      `SELECT source_code, source_display, COUNT(*)::int AS cnt
       FROM concept_map_candidates
       WHERE status='candidate'
       GROUP BY source_code, source_display
       ORDER BY cnt DESC
       LIMIT 5`
    );
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({
      summary: {
        total_candidates: Number(totals.total_candidates || 0),
        sources_with_candidates: mappedSources,
        sources_without_candidates: zeroMapped,
        distinct_targets: Number(totals.distinct_targets || 0),
        avg_candidates_per_mapped_source: mappedSources ? Number((Number(totals.total_candidates || 0) / mappedSources).toFixed(2)) : 0,
      },
      top_sources_by_candidate_count: topRes.rows
    }, null, 2));
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Failed to compute summary:', e);
  }
}

// Run if invoked directly
if (require.main === module) {
  main().catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  });
}


