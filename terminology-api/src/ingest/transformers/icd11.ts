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
  _id?: string;
};

const get = (row: any, key: string): string => {
  if (!row) return '';
  if (key in row) return String(row[key] ?? '').trim();
  const foundKey = Object.keys(row).find(k => k.toLowerCase() === key.toLowerCase());
  return foundKey ? String(row[foundKey] ?? '').trim() : '';
};

const normalizeTitle = (title: string): string => {
  if (!title) return '';
  // Remove leading hyphen bullets and excessive spaces (ICD11 titles often have "- " prefixes)
  return title.replace(/^[-\s]+/g, '').replace(/\s+/g, ' ').trim();
};

const asciiFold = (value: string): string => {
  if (!value) return '';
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

export function transformIcd11Row(row: Record<string, any>): CanonicalConcept {
  let code = get(row, 'Code');
  if (!code) {
    const foundationUri = get(row, 'Foundation URI');
    const linearUri = get(row, 'Linearization (release) URI');
    const uri = foundationUri || linearUri;
    if (uri) {
      const parts = uri.split(/[\/]/).filter(Boolean);
      code = parts[parts.length - 1] || '';
    }
  }

  const originalTitle = get(row, 'Title');
  const display = normalizeTitle(originalTitle);
  const folded = asciiFold(display);

  const synonyms = uniqueNonEmpty([
    display,
    folded !== display ? folded : undefined,
    originalTitle !== display ? originalTitle : undefined,
  ]).slice(0, 8);

  return {
    _id: randomUUID(),
    code,
    display,
    synonyms,
    language: 'en',
    transliteration: folded || null,
    mappings: [],
    sourceRaw: row,
  };
}


