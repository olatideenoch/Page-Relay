import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import * as D from "./demos";

const ok = <T,>(r: D.R<T>): T => { if (!r.ok) throw new Error(r.error); return r.value; };
const s = D.sampleDemos();

test("13: a paid order does not become collected automatically", () => {
  const o = ok(D.changeOrder(s.orders[2], "payment", "Paid", "S-01"));
  expect(o.payment).toBe("Paid"); expect(o.collection).toBe("Ready"); expect(o.history).toEqual([{ by: "S-01", field: "payment", from: "Unpaid", to: "Paid" }]);
  const c = ok(D.changeOrder(s.orders[0], "collection", "Collected", "S-01")); expect(c.payment).toBe("Paid");
});
test("bookshop: staff code required; filters work; not used on school screens", () => {
  expect(D.changeOrder(s.orders[0], "payment", "Refunded", " ").ok).toBe(false);
  expect(D.paidNotCollected(s.orders).map(o => o.id)).toEqual(["O-01"]); expect(D.collectedOwing(s.orders).map(o => o.id)).toEqual(["O-02"]);
  for (const f of ["Books", "Reader", "TeachingGuide"]) expect(readFileSync(`src/pages/${f}.tsx`, "utf8").toLowerCase()).not.toMatch(/bookshop|demos/);
});
describe("14: Edition Bridge", () => {
  test("chapters start Not checked, even with identical headings", () => {
    expect(s.pairs[0].oldHeading).toBe(s.pairs[0].newHeading); expect(s.pairs.every(p => p.review.status === "Not checked")).toBe(true);
  });
  test("review needs reviewer, course use and date; 'current material' needs a source", () => {
    const d = { reviewer: "Reviewer 1", courseUse: "Course A", date: "2026-11-20", source: "" };
    expect(D.reviewPair(s.pairs[0], "Approved for this course use", { ...d, reviewer: "" }).ok).toBe(false);
    expect(D.reviewPair(s.pairs[0], "Use with current material", d).ok).toBe(false);
    expect(ok(D.reviewPair(s.pairs[0], "Use with current material", { ...d, source: "Current handout" })).review.status).toBe("Use with current material");
    expect(ok(D.reviewPair(s.pairs[0], "Do not use", d)).review.date).toBe("2026-11-20");
  });
});
describe("15: Distribution Notices", () => {
  test("unverified notice cannot be Confirmed", () => { expect(D.setNoticeStatus(s.notices[0], "Confirmed").ok).toBe(false); expect(D.setNoticeStatus({ ...s.notices[0], verified: true }, "Confirmed").ok).toBe(true); expect(D.setNoticeStatus(s.notices[0], "Cancelled").ok).toBe(true); });
  test("expired notices are labelled", () => { expect(D.isExpired(s.notices[1], "2026-11-28")).toBe(true); expect(D.isExpired(s.notices[0], "2026-11-28")).toBe(false); expect(D.isExpired({ ...s.notices[1], status: "Completed" }, "2026-11-28")).toBe(false); });
});
describe("16: Book Commons", () => {
  test("item without licence or permission cannot be published", () => { expect(D.publishResource(s.resources[2]).ok).toBe(false); expect(D.publishResource({ ...s.resources[2], permission: "Written permission on file" }).ok).toBe(true); });
  test("external link stays unpublished until licence and date are recorded", () => {
    const r = s.resources[3]; expect(r.published).toBe(false); expect(r.sourceLink).toBe("https://openstax.org/books/anatomy-and-physiology-2e/pages/preface");
    expect(D.publishResource(r).ok).toBe(false); expect(D.recordLicence(r, "x", "").ok).toBe(false);
    expect(D.publishResource({ ...r, licence: "Licence noted by reviewer" }).ok).toBe(false); // date still missing
    expect(D.publishResource(ok(D.recordLicence(r, "Licence noted by reviewer", "2026-11-28"))).ok).toBe(true);
  });
  test("only the allowed real link exists; fictional items have no links", () => {
    expect(s.resources.filter(r => r.sourceLink).map(r => r.sourceLink)).toEqual(["https://openstax.org/books/anatomy-and-physiology-2e/pages/preface"]);
  });
  test("search, level filter and report", () => {
    expect(D.visibleResources(s.resources, "", "All").map(r => r.id)).toEqual(["r1", "r2"]);
    expect(D.visibleResources(s.resources, "fractions", "All").map(r => r.id)).toEqual(["r1"]); expect(D.visibleResources(s.resources, "", "Primary").map(r => r.id)).toEqual(["r1"]);
    const h = D.hideItem(s.resources, "r1"); expect(D.visibleResources(h, "", "All").map(r => r.id)).toEqual(["r2"]);
  });
});
describe("Pass-It-On", () => {
  test("moves one step at a time; checking needs a condition", () => {
    let o = s.offers[0]; expect(D.advanceOffer(o).ok).toBe(false); o = ok(D.advanceOffer(o, "usable")); expect(o.status).toBe("Checked");
    o = ok(D.advanceOffer(o)); o = ok(D.advanceOffer(o)); expect(o.status).toBe("Received"); expect(D.advanceOffer(o).ok).toBe(false);
  });
  test("only Received and usable copies become available", () => {
    const run = (c: "usable" | "damaged", n: number) => { let o = ok(D.advanceOffer(s.offers[0], c)); for (let i = 1; i < n; i++) o = ok(D.advanceOffer(o)); return o; };
    expect(D.availableFromOffers([run("usable", 1), run("usable", 2)])).toHaveLength(0);
    expect(D.availableFromOffers([run("usable", 3)])).toHaveLength(1); expect(D.availableFromOffers([run("damaged", 3)])).toHaveLength(0);
  });
  test("giver never sees the receiver", () => { const v = D.giverView(s.offers[0]); expect(Object.keys(v).sort()).toEqual(["id", "status", "title"]); expect(JSON.stringify(v)).not.toContain("R-01"); });
});
