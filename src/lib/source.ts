export const normalise = (s: string) => s.replace(/[\u2018\u2019\u201B]/g, "'").replace(/[\u201C\u201D\u201F]/g, '"').replace(/\s+/g, " ").trim();
/** Source found = non-empty quote that appears in the page after normalising spaces and quote marks. */
export const sourceFound = (page: string, quote: string) => { const q = normalise(quote); return q.length > 0 && normalise(page).includes(q); };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Where a quote sits in the page, using the same tolerance as sourceFound (spaces and quote marks). Returns null when the quote is empty or not in the page. */
export function locateQuote(page: string, quote: string): { start: number; end: number } | null {
  const q = normalise(quote); if (!q) return null;
  const re = new RegExp(q.split(" ").map(t => esc(t).replace(/'/g, "['‘’‛]").replace(/"/g, '["“”‟]')).join("\\s+"));
  const m = re.exec(page); return m ? { start: m.index, end: m.index + m[0].length } : null;
}
export type Segment = { text: string; mark?: boolean; termId?: string };
/** The page split around a highlighted source quote. The pieces always rejoin to the original page. */
export function pageSegments(page: string, quote: string | null): Segment[] {
  const r = quote ? locateQuote(page, quote) : null; if (!r) return [{ text: page }];
  return [{ text: page.slice(0, r.start) }, { text: page.slice(r.start, r.end), mark: true }, { text: page.slice(r.end) }].filter(s => s.text !== "");
}
/** The page split so that each approved term that appears in it (whole word, any capitals) is its own tappable segment. Longer terms win. The pieces always rejoin to the original text. */
export function termSegments(text: string, terms: { id: string; term: string }[]): Segment[] {
  const clean = terms.map(t => ({ id: t.id, key: t.term.trim().toLowerCase().replace(/\s+/g, " ") })).filter(t => t.key).sort((a, b) => b.key.length - a.key.length);
  if (clean.length === 0) return [{ text }];
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${clean.map(t => esc(t.key).replace(/ /g, "\\s+")).join("|")})(?![\\p{L}\\p{N}])`, "giu");
  const out: Segment[] = []; let last = 0;
  for (const m of text.matchAll(re)) {
    const id = clean.find(t => t.key === m[0].toLowerCase().replace(/\s+/g, " "))?.id; if (!id) continue;
    if (m.index! > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: m[0], termId: id }); last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out.length ? out : [{ text }];
}
