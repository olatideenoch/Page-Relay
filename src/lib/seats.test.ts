import { describe, expect, test } from "vitest";
import { BooksState, Result, approveLoan, confirmHandover, nextAction, reserve, sampleState, seatStates, slipFor, suggestAndReserve, setCondition } from "./books";

const must = (r: Result): BooksState => { if (!r.ok) throw new Error(r.error); return r.state; };
const T = "math-1";
const count = (s: BooksState, k: string) => seatStates(s, T).filter(x => x.state === k).length;

describe("class grid is derived from app state", () => {
  test("begins with 25 filled and 5 open, 30 seats", () => {
    const s = sampleState(); expect(seatStates(s, T)).toHaveLength(30); expect([count(s, "filled"), count(s, "reserved"), count(s, "open")]).toEqual([25, 0, 5]);
  });
  test("reserved is different and does not count as filled", () => {
    const s = must(suggestAndReserve(sampleState(), T)); expect([count(s, "filled"), count(s, "reserved"), count(s, "open")]).toEqual([25, 4, 1]);
    const a = must(approveLoan(s, "loan-1")); expect(count(a, "filled")).toBe(25);
  });
  test("each confirmed handover fills one more seat", () => {
    let s = must(suggestAndReserve(sampleState(), T));
    for (const l of s.loans) { s = must(confirmHandover(must(approveLoan(s, l.id)), l.id)); }
    expect([count(s, "filled"), count(s, "reserved"), count(s, "open")]).toEqual([29, 0, 1]);
  });
  test("a withdrawn copy empties its seat; an unconfirmed sibling seat is open", () => {
    let s = must(reserve(sampleState(), "S-01", "P-26")); s = must(confirmHandover(must(approveLoan(s, "loan-1")), "loan-1")); expect(count(s, "filled")).toBe(26);
    s = must(setCondition(s, "S-01", "damaged")); expect(count(s, "filled")).toBe(25);
  });
  test("every seat has a text label as well as a state", () => { expect(seatStates(sampleState(), T)[25]).toMatchObject({ code: "P-26", state: "open", label: expect.stringMatching(/needs a copy/i) }); });
});

describe("borrowing slip passage", () => {
  test("copy with no loan is Available; follows the latest loan", () => {
    let s = sampleState(); expect(slipFor(s, "S-01").current).toBe("Available");
    s = must(reserve(s, "S-01", "P-26")); expect(slipFor(s, "S-01").current).toBe("Reserved");
    s = must(approveLoan(s, "loan-1")); expect(slipFor(s, "S-01").current).toBe("Approved");
    s = must(confirmHandover(s, "loan-1")); expect(slipFor(s, "S-01").current).toBe("Handed over");
  });
  test("keeps original source; damaged copy shows unavailable", () => {
    const s = must(setCondition(sampleState(), "D-01", "damaged")); expect(slipFor(s, "D-01")).toMatchObject({ source: "donation", current: "Unavailable" });
  });
  test("steps are the five in order", () => { expect(slipFor(sampleState(), "S-01").steps).toEqual(["Available", "Reserved", "Approved", "Handed over", "Returned"]); });
});

describe("next action", () => {
  test("walks the journey", () => {
    let s = sampleState(); expect(nextAction(s, T).kind).toBe("reserve");
    s = must(suggestAndReserve(s, T)); expect(nextAction(s, T).kind).toBe("approve");
    for (const l of s.loans) s = must(approveLoan(s, l.id)); expect(nextAction(s, T).kind).toBe("handover");
    for (const l of s.loans) s = must(confirmHandover(s, l.id)); expect(nextAction(s, T).kind).toBe("stock"); // 1 need left, no copies
  });
  test("done when everyone has access", () => { const s = sampleState(); expect(nextAction({ ...s, learners: s.learners.map(l => ({ ...l, source: "own" as const })) }, T).kind).toBe("done"); });
});
