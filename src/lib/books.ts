// Book Manager logic. Pure functions, no UI. All records are fictional sample data.
export type Title = { id: string; title: string; subject: string; level: string; edition: string };
export type Source = "school" | "donation" | "unknown";
export type Condition = "good" | "usable" | "damaged" | "missing";
export type Copy = { code: string; titleId: string; supplySource: Source; condition: Condition; status: "available" | "reserved" | "loaned" | "unavailable"; returned?: boolean };
export type Learner = { code: string; titleId: string; source: "own" | "sibling" | "needs"; siblingConfirmed: boolean };
export type LoanStatus = "reserved" | "approved" | "handed" | "returned";
export type Loan = { id: string; copyCode: string; learnerCode: string; status: LoanStatus; reason?: string };
export type Offer = { id: string; titleId: string; pledged: number; accepted: number };
export type BooksState = { titles: Title[]; copies: Copy[]; learners: Learner[]; loans: Loan[]; offers: Offer[]; loanSeq?: number };
export type Result = { ok: true; state: BooksState } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
const ok = (state: BooksState): Result => ({ ok: true, state });

export const pct = (n: number | null) => (n === null ? "Not available" : `${n.toFixed(1)}%`);

// ---- A. Book Leak Map (separate sample dataset) ----
export type Leak = { delivered: number; stored: number; lost: number; unchecked: number; notSuitable: number };
export const LEAK_SAMPLE: Leak = { delivered: 120, stored: 45, lost: 15, unchecked: 10, notSuitable: 14 };
/** Useful Book Rate = in use AND judged suitable / delivered. Unchecked is never counted as suitable. */
export const usefulBookRate = (suitable: number, delivered: number) => (delivered === 0 ? null : (suitable / delivered) * 100);
export function leakMap(d: Leak) {
  const inUse = d.delivered - d.stored - d.lost; const suitable = inUse - d.unchecked - d.notSuitable;
  return { inUse, suitable, rate: usefulBookRate(suitable, d.delivered) };
}

// ---- B. Book access (separate sample dataset: Mathematics, 30 learners) ----
const MATH: Title = { id: "math-1", title: "Mathematics Book 1 (fictional)", subject: "Mathematics", level: "Level 5", edition: "2024 edition" };
export function sampleState(): BooksState {
  const learners: Learner[] = Array.from({ length: 30 }, (_, i) => ({ code: `P-${String(i + 1).padStart(2, "0")}`, titleId: MATH.id, source: i < 20 ? "own" : i < 25 ? "sibling" : "needs", siblingConfirmed: i >= 20 && i < 25 }));
  const c = (code: string, supplySource: Source): Copy => ({ code, titleId: MATH.id, supplySource, condition: "usable", status: "available" });
  return { titles: [MATH], learners, loans: [], loanSeq: 0, copies: [c("D-01", "donation"), { ...c("R-01", "school"), returned: true }, c("S-01", "school"), c("S-02", "school")], offers: [{ id: "offer-1", titleId: MATH.id, pledged: 2, accepted: 0 }] };
}
export const isMatchable = (c: Copy) => (c.condition === "good" || c.condition === "usable") && c.status === "available";
export const hasAccess = (s: BooksState, l: Learner) => l.source === "own" || (l.source === "sibling" && l.siblingConfirmed) || s.loans.some(x => x.learnerCode === l.code && x.status === "handed");
const activeLoan = (s: BooksState, code: string) => s.loans.find(x => x.learnerCode === code && (x.status === "reserved" || x.status === "approved"));
export const forTitle = (s: BooksState, id: string) => s.learners.filter(l => l.titleId === id);
export function accessRate(s: BooksState, titleId: string) {
  const ls = forTitle(s, titleId); const withAccess = ls.filter(l => hasAccess(s, l)).length;
  return { needing: ls.length, withAccess, rate: ls.length ? (withAccess / ls.length) * 100 : null };
}
export const openNeeds = (s: BooksState, titleId: string) => forTitle(s, titleId).filter(l => !hasAccess(s, l));
/** Suggestion order: never-returned school stock, then returned copies, then never-returned donations. The original source is kept. */
const rankOf = (c: Copy) => (c.returned ? 1 : c.supplySource === "donation" ? 2 : 0);
const loanNo = (id: string) => Number(id.replace(/\D/g, "")) || 0;
/** Loan ids are never reused: always one more than anything that has existed. */
const nextSeq = (s: BooksState) => Math.max(s.loanSeq ?? 0, ...s.loans.map(l => loanNo(l.id))) + 1;
const setCopy = (s: BooksState, code: string, p: Partial<Copy>): BooksState => ({ ...s, copies: s.copies.map(c => (c.code === code ? { ...c, ...p } : c)) });
const setLoan = (s: BooksState, id: string, p: Partial<Loan>): BooksState => ({ ...s, loans: s.loans.map(l => (l.id === id ? { ...l, ...p } : l)) });

/** Suggestions only (no state change): school stock, then returned, then donations; open needs in recorded order. */
export function suggest(s: BooksState, titleId: string) {
  const copies = s.copies.filter(c => c.titleId === titleId && isMatchable(c)).sort((a, b) => rankOf(a) - rankOf(b));
  const needs = openNeeds(s, titleId).filter(l => !activeLoan(s, l.code));
  return copies.slice(0, needs.length).map((c, i) => ({ copyCode: c.code, learnerCode: needs[i].code }));
}
/** Reserving makes a loan in "reserved" state and holds the copy. It does not change the access rate. */
export function reserve(s: BooksState, copyCode: string, learnerCode: string, reason?: string): Result {
  const c = s.copies.find(x => x.code === copyCode), l = s.learners.find(x => x.code === learnerCode);
  if (!c || !l) return fail("Copy or learner not found.");
  if (c.titleId !== l.titleId) return fail("Title or edition does not match.");
  if (!isMatchable(c)) return fail(`Copy ${c.code} cannot be matched (${c.status === "available" ? "condition " + c.condition : c.status}).`);
  if (hasAccess(s, l)) return fail(`${l.code} already has confirmed access.`);
  if (activeLoan(s, l.code)) return fail(`${l.code} already has a reserved copy.`);
  const seq = nextSeq(s); const loan: Loan = { id: `loan-${seq}`, copyCode, learnerCode, status: "reserved", reason };
  return ok(setCopy({ ...s, loanSeq: seq, loans: [...s.loans, loan] }, copyCode, { status: "reserved" }));
}
export function suggestAndReserve(s: BooksState, titleId: string): Result {
  let cur = s; for (const p of suggest(s, titleId)) { const r = reserve(cur, p.copyCode, p.learnerCode); if (!r.ok) return r; cur = r.state; } return ok(cur);
}
/** Staff may change a match, but must give a reason. */
export function changeMatch(s: BooksState, loanId: string, to: { copyCode?: string; learnerCode?: string }, reason: string): Result {
  const old = s.loans.find(l => l.id === loanId);
  if (!old || (old.status !== "reserved" && old.status !== "approved")) return fail("Only reserved or approved loans can be changed.");
  if (!reason.trim()) return fail("Enter a reason for changing the match.");
  const released = setCopy({ ...s, loans: s.loans.filter(l => l.id !== loanId) }, old.copyCode, { status: "available" });
  const r = reserve(released, to.copyCode ?? old.copyCode, to.learnerCode ?? old.learnerCode, reason.trim());
  if (!r.ok) return r;
  const added = r.state.loans[r.state.loans.length - 1];
  return ok(setLoan(r.state, added.id, { status: old.status === "approved" ? "approved" : "reserved" }));
}
export function approveLoan(s: BooksState, id: string): Result { const l = s.loans.find(x => x.id === id); return l?.status === "reserved" ? ok(setLoan(s, id, { status: "approved" })) : fail("Only a reserved loan can be approved."); }
/** Only a confirmed handover counts toward access. */
export function confirmHandover(s: BooksState, id: string): Result {
  const l = s.loans.find(x => x.id === id); if (l?.status !== "approved") return fail("Approve the loan before confirming handover.");
  return ok(setCopy(setLoan(s, id, { status: "handed" }), l.copyCode, { status: "loaned" }));
}
export function returnLoan(s: BooksState, id: string): Result {
  const l = s.loans.find(x => x.id === id); if (l?.status !== "handed") return fail("Only a handed-over loan can be returned.");
  return ok(setCopy(setLoan(s, id, { status: "returned" }), l.copyCode, { status: "available", returned: true }));
}
/** A pledge is not stock. Only accepted quantity creates copies. */
export function acceptOffer(s: BooksState, offerId: string, qty: number): Result {
  const o = s.offers.find(x => x.id === offerId); if (!o) return fail("Offer not found.");
  if (!Number.isInteger(qty) || qty < 1 || o.accepted + qty > o.pledged) return fail("Quantity must be a whole number within the pledge.");
  const n = s.copies.filter(c => c.code.startsWith("D-")).length;
  const copies: Copy[] = Array.from({ length: qty }, (_, i) => ({ code: `D-${String(n + i + 1).padStart(2, "0")}`, titleId: o.titleId, supplySource: "donation", condition: "usable", status: "available" }));
  return ok({ ...s, copies: [...s.copies, ...copies], offers: s.offers.map(x => (x.id === offerId ? { ...x, accepted: x.accepted + qty } : x)) });
}
export const setSiblingConfirmed = (s: BooksState, code: string, v: boolean): BooksState => ({ ...s, learners: s.learners.map(l => (l.code === code ? { ...l, siblingConfirmed: v } : l)) });

/** Support request: title, edition and quantity only. No learner information. */
export function supportRequest(s: BooksState, titleId: string) {
  const t = s.titles.find(x => x.id === titleId)!; return { title: t.title, edition: t.edition, quantity: brief(s, titleId).gap };
}
// ---- C. Buy-Check Brief ----
export function brief(s: BooksState, titleId: string) {
  const a = accessRate(s, titleId); const available = s.copies.filter(c => c.titleId === titleId && isMatchable(c)).length;
  const reserved = s.loans.filter(l => l.status === "reserved" || l.status === "approved").length;
  const pledges = s.offers.filter(o => o.titleId === titleId).reduce((n, o) => n + (o.pledged - o.accepted), 0);
  const noAccess = openNeeds(s, titleId).length;
  return { need: a.needing, access: a.withAccess, rate: a.rate, available, reserved, pledges, gap: Math.max(0, noAccess - reserved - available), noAccess };
}

/** Repairs saved data: duplicate loan ids get fresh ones, and the old "returned" source (which erased where a copy came from) becomes "unknown" + returned. */
export function repairBooksState(s: BooksState): BooksState {
  const copies = s.copies.map(c => ((c.supplySource as string) === "returned" ? { ...c, supplySource: "unknown" as Source, returned: true } : c));
  let seq = Math.max(s.loanSeq ?? 0, ...s.loans.map(l => loanNo(l.id)));
  const seen = new Set<string>();
  const loans = s.loans.map(l => { if (!seen.has(l.id)) { seen.add(l.id); return l; } seq += 1; const id = `loan-${seq}`; seen.add(id); return { ...l, id }; });
  return { ...s, copies, loans, loanSeq: seq };
}
