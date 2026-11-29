// Book Manager logic. Pure functions, no UI. All records are fictional sample data.
export type Title = { id: string; title: string; subject: string; level: string; edition: string };
export type Source = "school" | "donation" | "unknown";
export type Condition = "good" | "usable" | "damaged" | "missing";
export type Copy = { code: string; titleId: string; supplySource: Source; condition: Condition; status: "available" | "reserved" | "loaned" | "unavailable"; returned?: boolean };
export type Learner = { code: string; titleId: string; source: "own" | "sibling" | "needs"; siblingConfirmed: boolean };
/** "cancelled": a reservation ended because its copy became damaged or missing. "withdrawn": a handed-over copy became damaged or missing, so it no longer counts for access. Both keep the loan history. */
export type LoanStatus = "reserved" | "approved" | "handed" | "returned" | "cancelled" | "withdrawn";
/** reason = why staff changed the match. endReason = why a loan ended early (shown on screen). lentAgain = the copy had already been returned once when this loan was made. */
export type Loan = { id: string; copyCode: string; learnerCode: string; status: LoanStatus; reason?: string; endReason?: string; lentAgain?: boolean };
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
  const seq = nextSeq(s); const loan: Loan = { id: `loan-${seq}`, copyCode, learnerCode, status: "reserved", reason, lentAgain: c.returned === true };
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
// ---- Part 4A: editable school inventory ----
export const CONDITIONS: Condition[] = ["good", "usable", "damaged", "missing"];
const isBad = (c: Condition) => c === "damaged" || c === "missing";
/** Adds a school copy with a new, never-reused code (S-03, S-04, ...). Damaged or missing copies are unavailable and cannot match. */
export function addSchoolCopy(s: BooksState, titleId: string, condition: Condition = "good"): Result {
  if (!s.titles.some(t => t.id === titleId)) return fail("Title not found.");
  if (!CONDITIONS.includes(condition)) return fail("Condition must be good, usable, damaged or missing.");
  const n = Math.max(0, ...s.copies.map(c => Number(/^S-(\d+)$/.exec(c.code)?.[1] ?? 0))) + 1;
  const copy: Copy = { code: `S-${String(n).padStart(2, "0")}`, titleId, supplySource: "school", condition, status: isBad(condition) ? "unavailable" : "available" };
  return ok({ ...s, copies: [...s.copies, copy] });
}
/** Changes a copy's condition. Damaged or missing: a reservation or approval is cancelled and a handed-over loan is withdrawn (so access stops counting it), each with a visible reason; the loan history is kept. Back to good or usable: an unavailable copy is available again. */
export function setCondition(s: BooksState, code: string, condition: Condition): Result {
  const c = s.copies.find(x => x.code === code); if (!c) return fail("Copy not found.");
  if (!CONDITIONS.includes(condition)) return fail("Condition must be good, usable, damaged or missing.");
  if (!isBad(condition)) return ok(setCopy(s, code, { condition, status: c.status === "unavailable" ? "available" : c.status }));
  const why = `Copy ${code} became ${condition}`;
  const loans = s.loans.map(l => {
    if (l.copyCode !== code) return l;
    if (l.status === "reserved" || l.status === "approved") return { ...l, status: "cancelled" as const, endReason: `${why}, so the reservation was cancelled.` };
    if (l.status === "handed") return { ...l, status: "withdrawn" as const, endReason: `${why}, so it no longer counts as access.` };
    return l;
  });
  return ok(setCopy({ ...s, loans }, code, { condition, status: "unavailable" }));
}
/** Counts by status and by condition for one title's copies. */
export function inventoryCounts(s: BooksState, titleId: string) {
  const cs = s.copies.filter(c => c.titleId === titleId);
  const byCondition = { good: 0, usable: 0, damaged: 0, missing: 0 } as Record<Condition, number>; cs.forEach(c => (byCondition[c.condition] += 1));
  return { total: cs.length, available: cs.filter(c => c.status === "available").length, reserved: cs.filter(c => c.status === "reserved").length, handedOver: cs.filter(c => c.status === "loaned").length, unavailable: cs.filter(c => c.status === "unavailable").length, byCondition };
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

// ---- Part 5: derived views for the class grid and the borrowing slip (no new rules, only reads of existing state) ----
export type Seat = { code: string; state: "filled" | "reserved" | "open"; label: string };
/** One seat per learner who needs the title. Filled = confirmed access. Reserved (shown differently) does NOT count. Open = no confirmed access. Each seat has a text label so colour is never the only signal. */
export function seatStates(s: BooksState, titleId: string): Seat[] {
  return forTitle(s, titleId).map(l => hasAccess(s, l) ? { code: l.code, state: "filled" as const, label: `${l.code}: has a copy` } : activeLoan(s, l.code) ? { code: l.code, state: "reserved" as const, label: `${l.code}: copy reserved, not counted yet` } : { code: l.code, state: "open" as const, label: `${l.code}: needs a copy` });
}
export const SLIP_STEPS = ["Available", "Reserved", "Approved", "Handed over", "Returned"] as const;
const LOAN_STEP: Partial<Record<LoanStatus, (typeof SLIP_STEPS)[number]>> = { reserved: "Reserved", approved: "Approved", handed: "Handed over", returned: "Returned" };
/** Where a copy is on its borrowing slip: its latest loan decides. A damaged or missing copy is shown as Unavailable. */
export function slipFor(s: BooksState, code: string) {
  const c = s.copies.find(x => x.code === code)!; const last = [...s.loans].reverse().find(l => l.copyCode === code);
  const current = c.status === "unavailable" ? "Unavailable" : last ? (LOAN_STEP[last.status] ?? "Available") : "Available";
  return { code: c.code, source: c.supplySource, condition: c.condition, returned: !!c.returned, learner: last && LOAN_STEP[last.status] ? last.learnerCode : undefined, current, steps: [...SLIP_STEPS] as string[] };
}
/** The one thing staff should do next. */
export function nextAction(s: BooksState, titleId: string): { kind: "reserve" | "approve" | "handover" | "stock" | "done"; text: string } {
  const sugg = suggest(s, titleId).length; const mine = s.loans.filter(l => s.copies.find(c => c.code === l.copyCode)?.titleId === titleId);
  const approved = mine.filter(l => l.status === "approved").length, reserved = mine.filter(l => l.status === "reserved").length;
  if (sugg > 0) return { kind: "reserve", text: `Suggest matches: ${sugg} available ${sugg === 1 ? "copy fits" : "copies fit"} learners who need one.` };
  if (reserved > 0) return { kind: "approve", text: `Approve ${reserved} reserved ${reserved === 1 ? "loan" : "loans"}.` };
  if (approved > 0) return { kind: "handover", text: `Confirm handover for ${approved} approved ${approved === 1 ? "loan" : "loans"} once the book is in the learner's hands.` };
  const open = openNeeds(s, titleId).length;
  if (open > 0) return { kind: "stock", text: `${open} ${open === 1 ? "learner still needs" : "learners still need"} a copy and no suitable copy is free. Add a school copy, accept a pledge, or open the Buy-Check Brief.` };
  return { kind: "done", text: "Everyone has confirmed access to a suitable copy." };
}
