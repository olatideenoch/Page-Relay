export const normalise = (s: string) => s.replace(/[\u2018\u2019\u201B]/g, "'").replace(/[\u201C\u201D\u201F]/g, '"').replace(/\s+/g, " ").trim();
/** Source found = non-empty quote that appears in the page after normalising spaces and quote marks. */
export const sourceFound = (page: string, quote: string) => { const q = normalise(quote); return q.length > 0 && normalise(page).includes(q); };
