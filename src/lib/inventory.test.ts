import { describe, expect, test } from "vitest";
import { BooksState, Result, accessRate, addSchoolCopy, approveLoan, brief, confirmHandover, inventoryCounts, openNeeds, reserve, returnLoan, sampleState, setCondition, suggest, suggestAndReserve } from "./books";

const must = (r: Result): BooksState => { if (!r.ok) throw new Error(r.error); return r.state; };
const handoverAll = (s: BooksState) => s.loans.reduce((acc, l) => must(confirmHandover(must(approveLoan(acc, l.id)), l.id)), s);
const T = "math-1";

describe("Part 4A: add a school copy", () => {
  test("new copies get unique codes, are school-sourced, and become matchable", () => {
    let s = sampleState();
    s = must(addSchoolCopy(s, T, "good")); s = must(addSchoolCopy(s, T, "usable")); s = must(addSchoolCopy(s, T));
    const codes = s.copies.map(c => c.code); expect(new Set(codes).size).toBe(codes.length);
    expect(codes).toEqual(expect.arrayContaining(["S-03", "S-04", "S-05"]));
    expect(s.copies.find(c => c.code === "S-03")).toMatchObject({ supplySource: "school", condition: "good", status: "available", titleId: T });
    expect(suggest(s, T).map(p => p.copyCode)).toContain("S-03");
  });
  test("codes are never reused, even if a code was skipped", () => {
    const s0 = sampleState(); const s = { ...s0, copies: s0.copies.filter(c => c.code !== "S-01") }; // S-02 remains
    expect(must(addSchoolCopy(s, T)).copies.some(c => c.code === "S-03")).toBe(true);
  });
  test("an unknown title is refused; a copy added as damaged or missing cannot match", () => {
    expect(addSchoolCopy(sampleState(), "nope").ok).toBe(false);
    const s = must(addSchoolCopy({ ...sampleState(), copies: [] }, T, "damaged"));
    expect(suggest(s, T)).toHaveLength(0); expect(reserve(s, "S-01", "P-26").ok).toBe(false); expect(s.copies[0].status).toBe("unavailable");
  });
});

describe("Part 4A: change condition", () => {
  test("a damaged or missing available copy cannot match", () => {
    for (const cond of ["damaged", "missing"] as const) {
      const s = must(setCondition(sampleState(), "S-01", cond));
      expect(suggest(s, T).map(p => p.copyCode)).not.toContain("S-01"); expect(reserve(s, "S-01", "P-26").ok).toBe(false);
      expect(brief(s, T).available).toBe(3);
    }
  });
  test("good and usable both stay matchable; repairing a damaged copy makes it available again", () => {
    const g = must(setCondition(sampleState(), "S-01", "good")); expect(suggest(g, T).map(p => p.copyCode)).toContain("S-01");
    const d = must(setCondition(sampleState(), "S-01", "damaged")); const fixed = must(setCondition(d, "S-01", "usable"));
    expect(fixed.copies.find(c => c.code === "S-01")!.status).toBe("available"); expect(suggest(fixed, T).map(p => p.copyCode)).toContain("S-01");
  });
  test("unknown copy and unknown condition are refused", () => {
    expect(setCondition(sampleState(), "X-99", "good").ok).toBe(false);
    expect(setCondition(sampleState(), "S-01", "shiny" as never).ok).toBe(false);
  });
  test("a reserved or approved copy that becomes damaged or missing cancels the reservation with a visible reason", () => {
    const r = must(reserve(sampleState(), "S-01", "P-26"));
    const d = must(setCondition(r, "S-01", "damaged"));
    expect(d.loans).toHaveLength(1); // history kept
    expect(d.loans[0]).toMatchObject({ status: "cancelled" }); expect(d.loans[0].endReason).toMatch(/S-01/); expect(d.loans[0].endReason).toMatch(/damaged/);
    expect(d.copies.find(c => c.code === "S-01")!.status).toBe("unavailable");
    expect(brief(d, T).reserved).toBe(0); expect(pctRate(d)).toBe(25);
    const a = must(setCondition(must(approveLoan(r, "loan-1")), "S-01", "missing")); expect(a.loans[0]).toMatchObject({ status: "cancelled" }); expect(a.loans[0].endReason).toMatch(/missing/);
  });
  test("the learner whose reservation was cancelled can be matched again", () => {
    const d = must(setCondition(must(reserve(sampleState(), "S-01", "P-26")), "S-01", "damaged"));
    expect(suggest(d, T)[0]).toEqual({ copyCode: "S-02", learnerCode: "P-26" });
    expect(reserve(d, "S-02", "P-26").ok).toBe(true);
  });
  test("a handed-over copy that becomes damaged or missing no longer counts for access; the loan history stays", () => {
    const h = handoverAll(must(suggestAndReserve(sampleState(), T)));
    expect(accessRate(h, T).withAccess).toBe(29);
    const m = must(setCondition(h, "S-01", "missing"));
    expect(accessRate(m, T).withAccess).toBe(28); expect(openNeeds(m, T).map(l => l.code)).toContain("P-26");
    expect(m.loans).toHaveLength(4); const l = m.loans.find(x => x.copyCode === "S-01")!;
    expect(l).toMatchObject({ learnerCode: "P-26", status: "withdrawn" }); expect(l.endReason).toMatch(/missing/);
    expect(m.copies.find(c => c.code === "S-01")!.status).toBe("unavailable");
    expect(returnLoan(m, l.id).ok).toBe(false); // a withdrawn loan cannot be returned
  });
  test("after that, a newly added copy is matched to the affected learner and the history is kept", () => {
    let st = must(setCondition(handoverAll(must(suggestAndReserve(sampleState(), T))), "S-01", "damaged"));
    st = must(addSchoolCopy(st, T)); expect(suggest(st, T)[0].learnerCode).toBe("P-26");
    st = must(suggestAndReserve(st, T)); expect(st.loans).toHaveLength(5); expect(new Set(st.loans.map(l => l.id)).size).toBe(5);
    const fresh = st.loans[4]; st = must(confirmHandover(must(approveLoan(st, fresh.id)), fresh.id));
    expect(accessRate(st, T).withAccess).toBe(29); expect(st.loans.filter(l => l.status === "withdrawn")).toHaveLength(1);
  });
});

const pctRate = (s: BooksState) => accessRate(s, T).withAccess;

describe("Part 4A: counts by status", () => {
  test("counts follow the inventory", () => {
    const s0 = sampleState(); expect(inventoryCounts(s0, T)).toMatchObject({ total: 4, available: 4, reserved: 0, handedOver: 0, unavailable: 0 });
    const r = must(suggestAndReserve(s0, T)); expect(inventoryCounts(r, T)).toMatchObject({ total: 4, available: 0, reserved: 4 });
    const d = must(setCondition(r, "S-01", "damaged")); expect(inventoryCounts(d, T)).toMatchObject({ reserved: 3, unavailable: 1 });
    expect(inventoryCounts(d, T).byCondition).toEqual({ good: 0, usable: 3, damaged: 1, missing: 0 });
    const h = handoverAll(must(suggestAndReserve(sampleState(), T))); expect(inventoryCounts(h, T)).toMatchObject({ handedOver: 4, available: 0 });
  });
});
