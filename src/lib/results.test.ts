import { describe, expect, test } from "vitest";
import { BooksState, Result, addSchoolCopy, approveLoan, confirmHandover, returnLoan, reserve, sampleState, setCondition, suggestAndReserve } from "./books";
import { aiReview, booksResults, buildRunExport, runFileName } from "./results";
import { changePage, editItem, flatten, setStatus } from "./lesson";
import { SAMPLE_OUTPUT } from "./fixtures";
import { SAMPLE_PASSAGE } from "./constants";
import { Lesson } from "./schema";

const must = (r: Result): BooksState => { if (!r.ok) throw new Error(r.error); return r.state; };
const hand = (s: BooksState, id: string) => must(confirmHandover(must(approveLoan(s, id)), id));
const T = "math-1";

describe("Part 4B: books results come from recorded actions only", () => {
  test("a fresh sample has no handovers; open gap is from the brief", () => {
    expect(booksResults(sampleState(), T)).toMatchObject({ handovers: { total: 0, school: 0, donation: 0, unknown: 0 }, lentAgain: 0, openNeeds: 5, openGap: 1 });
  });
  test("handovers by original source; a returned copy lent again is counted", () => {
    const s = suggestAndReserve(sampleState(), T); const all = must(s).loans.reduce((a, l) => hand(a, l.id), must(s));
    // S-01, S-02 (school), R-01 (school, returned before), D-01 (donation)
    expect(booksResults(all, T)).toMatchObject({ handovers: { total: 4, school: 3, donation: 1, unknown: 0 }, lentAgain: 1, openNeeds: 1, openGap: 1 });
  });
  test("the original source survives a return, and lending it again is counted", () => {
    let s = hand(must(reserve(sampleState(), "D-01", "P-26")), "loan-1"); s = must(returnLoan(s, "loan-1"));
    expect(booksResults(s, T).handovers).toMatchObject({ total: 1, donation: 1 });
    expect(booksResults(s, T).lentAgain).toBe(0); // the first loan was not a returned copy
    s = hand(must(reserve(s, "D-01", "P-27")), "loan-2");
    expect(booksResults(s, T)).toMatchObject({ lentAgain: 1, handovers: { total: 2, donation: 2 } });
  });
  test("reservations and approvals are not handovers; cancelled loans are not handovers", () => {
    let s = must(reserve(sampleState(), "S-01", "P-26")); s = must(approveLoan(s, "loan-1"));
    expect(booksResults(s, T).handovers.total).toBe(0);
    s = must(setCondition(s, "S-01", "damaged")); expect(booksResults(s, T)).toMatchObject({ handovers: { total: 0 }, cancelled: 1 });
  });
  test("a withdrawn copy was still handed over once, and the loss is reported", () => {
    let s = hand(must(reserve(sampleState(), "S-01", "P-26")), "loan-1"); s = must(setCondition(s, "S-01", "missing"));
    expect(booksResults(s, T)).toMatchObject({ handovers: { total: 1, school: 1 }, withdrawn: 1 });
  });
  test("adding a copy leaves handover counts alone", () => {
    expect(booksResults(must(addSchoolCopy(sampleState(), T)), T).handovers.total).toBe(0);
  });
});

const fresh = (origin?: "sample" | "live"): Lesson => ({ page: SAMPLE_PASSAGE, published: false, origin, items: flatten(SAMPLE_OUTPUT, SAMPLE_PASSAGE, "t-") });
const okItems = (l: Lesson) => l.items.filter(i => i.sourceFound);

describe("Part 4B: AI review counts", () => {
  test("everything starts unreviewed; the Test item is counted as source not found", () => {
    const l = fresh("sample"); const c = aiReview(l);
    expect(c.generated).toBe(l.items.length); expect(c.unreviewed).toBe(l.items.length);
    expect(c).toMatchObject({ acceptedUnchanged: 0, acceptedAfterEdit: 0, rejected: 0 }); expect(c.sourceNotFound).toBeGreaterThanOrEqual(1);
  });
  test("accepted unchanged, accepted after edit, rejected, unreviewed add up", () => {
    let l = fresh("sample"); const [a, b, c] = okItems(l);
    l = setStatus(l, a.id, "approved");
    l = editItem(l, b.id, { ...b.fields, [Object.keys(b.fields)[0]]: "changed" }); l = setStatus(l, b.id, "approved");
    l = setStatus(l, c.id, "rejected");
    const r = aiReview(l);
    expect(r).toMatchObject({ acceptedUnchanged: 1, acceptedAfterEdit: 1, rejected: 1 });
    expect(r.acceptedUnchanged + r.acceptedAfterEdit + r.rejected + r.unreviewed).toBe(r.generated);
  });
  test("a record that an item was edited is kept (edited then returned to draft still counts as edited)", () => {
    let l = fresh("sample"); const b = okItems(l)[0]; l = editItem(l, b.id, { ...b.fields, [Object.keys(b.fields)[0]]: "x" });
    expect(l.items.find(i => i.id === b.id)).toMatchObject({ edited: true, status: "draft" }); expect(aiReview(l).edited).toBe(1);
  });
  test("an item with source not found can never be accepted, so it is counted there and not as accepted", () => {
    let l = fresh("sample"); const bad = l.items.find(i => !i.sourceFound)!; l = setStatus(l, bad.id, "approved");
    expect(aiReview(l).acceptedUnchanged + aiReview(l).acceptedAfterEdit).toBe(0); expect(aiReview(l).sourceNotFound).toBeGreaterThanOrEqual(1);
  });
  test("changing the page text sends approvals back to unreviewed but keeps the edit record", () => {
    let l = fresh("sample"); const [a, b] = okItems(l); l = setStatus(l, a.id, "approved"); l = editItem(l, b.id, { ...b.fields, [Object.keys(b.fields)[0]]: "z" }); l = setStatus(l, b.id, "approved");
    l = changePage(l, SAMPLE_PASSAGE + " More.");
    expect(aiReview(l)).toMatchObject({ acceptedUnchanged: 0, acceptedAfterEdit: 0, edited: 1 });
  });
  test("origin survives page changes so sample and live results are never mixed", () => {
    expect(changePage(fresh("live"), SAMPLE_PASSAGE + " x").origin).toBe("live");
    expect(aiReview(fresh("live")).origin).toBe("live"); expect(aiReview(fresh("sample")).origin).toBe("sample"); expect(aiReview(fresh()).origin).toBe("unknown");
  });
  test("an empty lesson has no review counts", () => { expect(aiReview({ page: "", items: [], published: false }).generated).toBe(0); });
});

describe("Part 4B: run export (one JSON file per run)", () => {
  const when = new Date("2026-11-29T13:40:00Z");
  test("holds counts, a note, date and label, and no page text by default", () => {
    const l = fresh("live"); const e = buildRunExport(l, { note: "Item 3 said the roots make glucose.", includePageText: false, now: when });
    expect(e.label).toBe("live"); expect(e.date).toBe("2026-11-29T13:40:00.000Z"); expect(e.factualMistakesNote).toBe("Item 3 said the roots make glucose.");
    expect(e.counts.generated).toBe(l.items.length);
    const json = JSON.stringify(e); expect(json).not.toContain("photosynthesis"); expect(json).not.toContain(l.items[0].sourceQuote);
    expect("pageText" in e).toBe(false);
  });
  test("page text is included only when the user chooses it", () => {
    const e = buildRunExport(fresh("sample"), { note: "", includePageText: true, now: when }); expect(e.pageText).toBe(SAMPLE_PASSAGE);
  });
  test("labels: sample, live, unknown; file name differs per run and label", () => {
    expect(buildRunExport(fresh("sample"), { note: "", includePageText: false, now: when }).label).toBe("sample");
    expect(buildRunExport(fresh(), { note: "", includePageText: false, now: when }).label).toBe("unknown");
    expect(runFileName(buildRunExport(fresh("live"), { note: "", includePageText: false, now: when }))).toBe("pagerelay-run-2026-11-29T13-40-00-live.json");
  });
  test("no score or impact field is invented", () => {
    const keys = JSON.stringify(Object.keys(buildRunExport(fresh("live"), { note: "", includePageText: false, now: when })));
    expect(keys).not.toMatch(/score|impact|accuracy|grade|rating/i);
  });
});
