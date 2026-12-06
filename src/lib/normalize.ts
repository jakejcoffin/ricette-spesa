const STOPWORDS = new Set([
  'di', 'del', 'della', 'dello', 'dei', 'degli', 'delle', 'da', 'al', 'alla', 'allo', 'ai', 'agli', 'alle',
  'il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'uno', 'una', 'e', 'ed', 'con', 'per', 'in', 'a', 'd', 'l',
  'fresco', 'fresca', 'freschi', 'fresche', 'qb',
]);

/** lowercase, no accents, no punctuation */
export function plain(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokens(s: string): string[] {
  return plain(s)
    .split(' ')
    .filter((t) => t && !STOPWORDS.has(t));
}

/** Rough Italian stem: makes singular/plural forms comparable (pomodoro/pomodori, zucchina/zucchine). */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (/(che|chi|ghe|ghi)$/.test(w)) return w.slice(0, -2);
  if (/(ca|co|ga|go)$/.test(w)) return w.slice(0, -1);
  return w.replace(/[aeiou]$/, '');
}

/** Key used to match ingredients with shopping-list items and the catalog. */
export function nameKey(s: string): string {
  return tokens(s).map(stem).join(' ');
}

/** Firestore-safe id built from the key (stable → catalog upserts). */
export function keyId(key: string): string {
  return key.replace(/\s+/g, '-').slice(0, 120) || 'x';
}

/** True if the two keys refer to the same product (exact, or one fully contained in the other). */
export function sameProduct(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  const ta = a.split(' ');
  const tb = b.split(' ');
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  return short.every((t) => long.includes(t));
}

export function capitalize(s: string): string {
  const t = s.trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

/** "2 kg patate", "patate 2kg", "latte x3" → { name, qty } */
export function parseQty(input: string): { name: string; qty?: string } {
  const s = input.trim().replace(/\s+/g, ' ');
  const unit = '(?:kg|g|gr|hg|l|lt|ml|cl|pz|pezzi|conf|confezioni|vasetti|bottiglie|scatole|x)';
  const lead = new RegExp(`^((?:x\\s?)?\\d+(?:[.,]\\d+)?\\s?${unit}?)\\s+(.+)$`, 'i');
  // At the end a number only counts as a quantity with a unit ("patate 2 kg", "latte x3"): "farina 00" stays a name.
  const trail = new RegExp(`^(.+?)\\s+(x\\s?\\d+|\\d+(?:[.,]\\d+)?\\s?${unit})$`, 'i');
  let m = s.match(lead);
  if (m) return { name: m[2], qty: m[1] };
  m = s.match(trail);
  if (m) return { name: m[1], qty: m[2] };
  return { name: s };
}
