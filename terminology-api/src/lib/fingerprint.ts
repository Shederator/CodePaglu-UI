import { normalizeText } from './normalize';

export function fingerprint(text: string): { fingerprint: string; tokens: string[] } {
  const norm = normalizeText(text);
  if (!norm) return { fingerprint: '', tokens: [] };
  const unique = Array.from(new Set(norm.split(/\s+/).filter(Boolean)));
  const sorted = unique.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return { fingerprint: sorted.join(' '), tokens: sorted };
}

// Quick demo if invoked directly
if (require.main === module) {
  const a = 'Shiro-ruja headache';
  const b = 'Headache Shiro-ruja';
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ a: fingerprint(a), b: fingerprint(b) }));
}


