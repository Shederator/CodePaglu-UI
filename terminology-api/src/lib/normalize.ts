/*
 Normalization utilities for terminology strings.
 - lowercases
 - strips diacritics
 - removes punctuation except internal hyphens and slashes
 - collapses multiple spaces
 - removes basic stopwords (english + domain terms)
*/

const BASIC_STOPWORDS = new Set<string>([
  'the','a','an','and','or','of','to','in','on','for','with','without','by','from','at','as','into','than','then','that','this','these','those','be','is','are','was','were','been','being','it','its','their','his','her','our','your','my','we','you','they','there','here','over','under','about','across','after','before','within','between','per','via',
  'disease','disorder','syndrome','acute','chronic'
]);

function stripDiacritics(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function removePunctuationKeepHyphenSlash(input: string): string {
  // Allow letters, numbers, spaces, hyphens, slashes. Replace others with space.
  // Keep internal hyphens and slashes without surrounding spaces so tokens like "shiro-ruja" remain intact.
  let out = input.replace(/[^a-z0-9\-\/\s]/g, ' ');
  // Trim spaces around hyphens/slashes (convert "word - word" to "word-word", same for slashes)
  out = out.replace(/\s*-(?=\s)|(?<=\s)-\s*/g, '-');
  out = out.replace(/\s*\/(?=\s)|(?<=\s)\/\s*/g, '/');
  // Also collapse any accidental spaces around hyphens/slashes between letters/numbers
  out = out.replace(/\s*-\s*/g, '-').replace(/\s*\/\s*/g, '/');
  return out;
}

export function normalizeText(input: string): string {
  if (!input) return '';
  // lowercase
  let s = input.toLowerCase();
  // strip diacritics
  s = stripDiacritics(s);
  // remove punctuation except hyphen and slash
  s = removePunctuationKeepHyphenSlash(s);
  // collapse whitespace
  s = s.replace(/\s+/g, ' ').trim();
  // remove stopwords
  const kept: string[] = [];
  for (const tok of s.split(' ')) {
    if (!tok) continue;
    if (BASIC_STOPWORDS.has(tok)) continue;
    kept.push(tok);
  }
  return kept.join(' ');
}

export function tokens(input: string): string[] {
  const n = normalizeText(input);
  if (!n) return [];
  return n.split(' ').filter(Boolean);
}

// Quick CLI demo when executed directly (ts-node) or after build (node dist/lib/normalize.js)
if (require.main === module) {
  const example = 'Shiro-ruja (Headache)';
  const out = normalizeText(example);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify({ input: example, normalized: out, tokens: tokens(example) }));
}

// Jest-style inline tests (can be copied into a proper test file if needed)
export function __test__() {
  const cases: Array<[string, string]> = [
    ['Shiro-ruja (Headache)', 'shiro-ruja headache'],
    ['Acute Disorder of Liver', 'liver'],
    ['FÃ©brile—Illness', 'febrile illness'],
    ['Type-II / Diabetes', 'type-ii / diabetes']
  ];
  return cases.map(([inp, exp]) => ({ inp, got: normalizeText(inp), exp }));
}


