import { describe, expect, test } from "vitest";
import { BooksState, Result, accessRate, acceptOffer, approveLoan, brief, changeMatch, confirmHandover, leakMap, LEAK_SAMPLE, openNeeds, pct, reserve, returnLoan, sampleState, setSiblingConfirmed, suggest, suggestAndReserve, supportRequest, usefulBookRate } from "./books";

const must = (r: Result): BooksState => { if (!r.ok) throw new Error(r.error); return r.state; };
const handoverAll = (s: BooksState) => s.loans.reduce((acc, l) => must(confirmHandover(must(approveLoan(acc, l.id)), l.id)), s);
const T = "math-1";

test("1: 36 of 120 gives 30.0%; zero delivered is Not available", () => {
  expect(pct(usefulBookRate(36, 120))).toBe("30.0%"); expect(pct(usefulBookRate(0, 0))).toBe("Not available");
  const m = leakMap(LEAK_SAMPLE); expect([m.inUse, m.suitable]).toEqual([60, 36]); expect(pct(m.rate)).toBe("30.0%");
});
test("2: access starts at 25/30 = 83.3%; suggestions leave it unchanged", () => {
  const s = sampleState(); expect(pct(accessRate(s, T).rate)).toBe("83.3%");
  const r = must(suggestAndReserve(s, T)); expect(r.loans).toHaveLength(4); expect(pct(accessRate(r, T).rate)).toBe("83.3%");
  const a = must(approveLoan(r, "loan-1")); expect(pct(accessRate(a, T).rate)).toBe("83.3%"); // approval alone does not count
});
test("suggestion order: school, returned, donation; needs in recorded order", () => {
  expect(suggest(sampleState(), T)).toEqual([{ copyCode: "S-01", learnerCode: "P-26" }, { copyCode: "S-02", learnerCode: "P-27" }, { copyCode: "R-01", learnerCode: "P-28" }, { copyCode: "D-01", learnerCode: "P-29" }]);
});
test("3: four confirmed handovers give 29/30 = 96.7% and one open need", () => {
  const s = handoverAll(must(suggestAndReserve(sampleState(), T)));
  expect(accessRate(s, T).withAccess).toBe(29); expect(pct(accessRate(s, T).rate)).toBe("96.7%"); expect(openNeeds(s, T)).toHaveLength(1);
});
test("4: one copy cannot be reserved or loaned twice", () => {
  const s = must(reserve(sampleState(), "S-01", "P-26"));
  expect(reserve(s, "S-01", "P-27").ok).toBe(false);
  const h = must(confirmHandover(must(approveLoan(s, "loan-1")), "loan-1")); expect(reserve(h, "S-01", "P-27").ok).toBe(false);
  expect(confirmHandover(h, "loan-1").ok).toBe(false);
});
describe("5: pledged, damaged or wrong-edition copies cannot match", () => {
  test("pledge is not stock", () => { const s = { ...sampleState(), copies: [] }; expect(suggest(s, T)).toHaveLength(0); expect(brief(s, T).pledges).toBe(2); });
  test("accepting an offer creates copies", () => { const s = must(acceptOffer({ ...sampleState(), copies: [] }, "offer-1", 1)); expect(suggest(s, T)).toHaveLength(1); expect(acceptOffer(s, "offer-1", 2).ok).toBe(false); });
  test("damaged / missing copies", () => {
    const s = sampleState(); const bad = { ...s, copies: s.copies.map(c => ({ ...c, condition: c.code === "S-01" ? "damaged" as const : "missing" as const })) };
    expect(suggest(bad, T)).toHaveLength(0); expect(reserve(bad, "S-01", "P-26").ok).toBe(false);
  });
  test("wrong edition", () => {
    const s = sampleState(); const old = { ...s, titles: [...s.titles, { ...s.titles[0], id: "math-old", edition: "2019 edition" }], copies: s.copies.map(c => ({ ...c, titleId: "math-old" })) };
    expect(suggest(old, T)).toHaveLength(0); expect(reserve(old, "S-01", "P-26").ok).toBe(false);
  });
});
test("6: unconfirmed sibling access does not count", () => {
  const s = setSiblingConfirmed(sampleState(), "P-21", false); expect(accessRate(s, T).withAccess).toBe(24); expect(openNeeds(s, T)).toHaveLength(6);
});
test("7: a return updates access", () => {
  const h = handoverAll(must(suggestAndReserve(sampleState(), T))); const r = must(returnLoan(h, "loan-1"));
  expect(accessRate(r, T).withAccess).toBe(28); expect(r.copies.find(c => c.code === "S-01")).toMatchObject({ status: "available", supplySource: "school", returned: true });
});
test("8: support request holds only title, edition and quantity", () => {
  const req = supportRequest(sampleState(), T); expect(Object.keys(req).sort()).toEqual(["edition", "quantity", "title"]); expect(JSON.stringify(req)).not.toMatch(/P-\d\d/);
  expect(req.quantity).toBe(1);
});
test("staff must give a reason to change a match", () => {
  const s = must(reserve(sampleState(), "S-01", "P-26"));
  expect(changeMatch(s, "loan-1", { copyCode: "S-02" }, " ").ok).toBe(false);
  const c = must(changeMatch(s, "loan-1", { copyCode: "S-02" }, "S-01 has a torn cover")); expect(c.copies.find(x => x.code === "S-01")!.status).toBe("available");
  expect(c.loans[0]).toMatchObject({ copyCode: "S-02", reason: "S-01 has a torn cover" });
});
test("brief numbers", () => { const b = brief(sampleState(), T); expect(b).toMatchObject({ need: 30, access: 25, available: 4, reserved: 0, pledges: 2, gap: 1 }); });

// ---- Part 1 fixes ----
import * as Bk from "./books";
describe("Part 1 fix 1: loan ids are never reused", () => {
  const ids = (s: BooksState) => s.loans.map(l => l.id);
  test("change match gives the new loan a fresh id; approve and handover touch exactly one loan", () => {
    const r = must(suggestAndReserve(sampleState(), T)); expect(ids(r)).toEqual(["loan-1", "loan-2", "loan-3", "loan-4"]);
    const c = must(changeMatch(r, "loan-1", { learnerCode: "P-30" }, "Reassigned for the test"));
    expect(new Set(ids(c)).size).toBe(ids(c).length);
    const fresh = c.loans.find(l => l.learnerCode === "P-30")!;
    const a = must(approveLoan(c, fresh.id)); expect(a.loans.filter(l => l.status === "approved")).toHaveLength(1);
    const h = must(confirmHandover(a, fresh.id)); expect(h.loans.filter(l => l.status === "handed")).toHaveLength(1);
  });
  test("ids stay unique after many changes", () => {
    let s = must(suggestAndReserve(sampleState(), T));
    for (let i = 0; i < 6; i++) { const l = s.loans[s.loans.length - 1]; s = must(changeMatch(s, l.id, { learnerCode: l.learnerCode === "P-30" ? "P-29" : "P-30" }, "swap")); }
    expect(new Set(ids(s)).size).toBe(ids(s).length);
  });
  test("already saved data with duplicate loan ids is repaired", () => {
    const r = must(suggestAndReserve(sampleState(), T)); const saved = { ...r, loans: r.loans.map((l, i) => (i === 0 ? { ...l, id: "loan-4" } : l)) };
    expect(new Set(ids(saved)).size).toBe(3);
    const fixed = Bk.repairBooksState(saved); expect(new Set(ids(fixed)).size).toBe(4); expect(fixed.loans).toHaveLength(4);
    const a = must(approveLoan(fixed, fixed.loans[0].id)); expect(a.loans.filter(l => l.status === "approved")).toHaveLength(1);
  });
});
describe("Part 1 fix 6: returns keep the original source", () => {
  const handed = (copyCode: string, learner: string) => { let s = must(reserve(sampleState(), copyCode, learner)); s = must(approveLoan(s, "loan-1")); return must(confirmHandover(s, "loan-1")); };
  test("a donated copy stays 'donation' after a return and is marked returned", () => {
    const r = must(returnLoan(handed("D-01", "P-26"), "loan-1")); expect(r.copies.find(c => c.code === "D-01")).toMatchObject({ supplySource: "donation", returned: true, status: "available" });
  });
  test("order: never-returned school, then returned copies, then never-returned donations", () => {
    const s = sampleState(); const mk = (code: string, supplySource: "school" | "donation", returned: boolean) => ({ ...s.copies[0], code, supplySource, returned, status: "available" as const, condition: "usable" as const });
    const st = { ...s, copies: [mk("D-02", "donation", true), mk("S-02", "school", true), mk("D-01", "donation", false), mk("S-01", "school", false)] };
    const order = suggest(st, T).map(p => p.copyCode); expect(order[0]).toBe("S-01"); expect(order[3]).toBe("D-01"); expect(order.slice(1, 3).sort()).toEqual(["D-02", "S-02"]);
  });
  test("saved data from before this fix (source 'returned') is migrated, not lost", () => {
    const s = sampleState(); const old = { ...s, copies: s.copies.map(c => (c.code === "S-01" ? { ...c, supplySource: "returned" as never } : c)) };
    expect(Bk.repairBooksState(old).copies.find(c => c.code === "S-01")).toMatchObject({ supplySource: "unknown", returned: true });
  });
});
