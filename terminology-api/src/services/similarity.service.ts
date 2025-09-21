import { normalizeText, tokens as tokenize } from '../lib/normalize';
import { fingerprint as makeFingerprint } from '../lib/fingerprint';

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
      curr[j] = Math.min(
        ins, del, sub
      );
    }
    // copy curr into prev
    for (let j = 0; j <= lb; j++) prev[j] = curr[j] as number;
  }
  return prev[lb] as number;
}

export function scoreSimple(a: string, b: string): number {
  const na = normalizeText(a || '');
  const nb = normalizeText(b || '');
  if (!na && !nb) return 1;
  if (na === nb) return 1;

  const ta = tokenize(na);
  const tb = tokenize(nb);
  const setB = new Set(tb);
  let intersect = 0;
  for (const t of ta) if (setB.has(t)) intersect++;
  // Containment overlap: rewards subset/superset
  const denom = Math.max(Math.min(ta.length, tb.length), 1);
  const tokenOverlap = intersect / denom;

  // Use fingerprint strings to make Levenshtein order-invariant
  const fa = makeFingerprint(na).fingerprint;
  const fb = makeFingerprint(nb).fingerprint;
  const maxLen = Math.max(fa.length, fb.length, 1);
  const dist = levenshtein(fa, fb);
  const normLev = dist / maxLen;

  const score = 0.5 * tokenOverlap + 0.5 * (1 - normLev);
  return Math.max(0, Math.min(1, Number(score.toFixed(6))));
}

// Quick demo if executed directly
if (require.main === module) {
  // eslint-disable-next-line no-console
  console.log(
    JSON.stringify(
      {
        pairs: [
          ['Shiro-ruja headache', 'Headache Shiro-ruja'],
          ['diabetes mellitus', 'dm'],
          ['acute fever', 'fever'],
          ['liver disease', 'hepatic disorder']
        ],
      },
      null,
      2
    )
  );
}


