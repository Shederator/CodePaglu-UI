import { randomUUID } from 'crypto';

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
  _id?: string; // optional generated id for DB inserts
};

const get = (row: any, key: string): string => {
  if (!row) return '';
  if (key in row) return String(row[key] ?? '').trim();
  // try case-insensitive match
  const foundKey = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase());
  return foundKey ? String(row[foundKey] ?? '').trim() : '';
};

const asciiFold = (value: string): string => {
  if (!value) return '';
  // Normalize and strip combining marks; also collapse whitespace
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

const uniqueNonEmpty = (values: Array<string | undefined | null>): string[] => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const v of values) {
    const s = (v || '').toString().trim();
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(s);
  }
  return result;
};

const splitDefinitions = (definition: string): string[] => {
  if (!definition) return [];
  // Split by common separators while preserving short, meaningful phrases
  const parts = definition
    .split(/[,;\/]|\bor\b|\band\b/gi)
    .map(s => s.replace(/[\(\)\[\]"\']/g, '').trim())
    .filter(Boolean);
  // Limit to avoid overly large synonym arrays
  return parts.slice(0, 6);
};

export function transformNamasteRow(row: Record<string, any>): CanonicalConcept {
  const code = get(row, 'NAMC_CODE');
  const display = get(row, 'NAMC_TERM');
  const tamil = get(row, 'Tamil_term');
  const shortDef = get(row, 'Short_definition');
  const longDef = get(row, 'Long_definition');

  const displayAscii = asciiFold(display);

  // Build enriched synonyms for better search recall
  const synonyms = uniqueNonEmpty([
    display,
    displayAscii !== display ? displayAscii : undefined,
    tamil,
    ...splitDefinitions(shortDef),
    ...splitDefinitions(longDef),
  ]).slice(0, 12);

  return {
    _id: randomUUID(),
    code,
    display,
    synonyms,
    language: 'ta',
    // Use ASCII-folded English term as a lightweight transliteration aid
    transliteration: displayAscii || null,
    mappings: [],
    sourceRaw: row,
  };
}


