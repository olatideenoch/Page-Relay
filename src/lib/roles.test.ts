import { expect, test } from "vitest";
import { ALL_TABS, ROLES, canSee, tabsFor } from "./roles";
test("every role can see home, guided demo and demo screens", () => { for (const r of ROLES) for (const p of ["/", "/demo", "/demos"]) expect(canSee(r, p)).toBe(true); });
test("Bookshop role sees only the Bookshop Desk, nothing from school screens", () => {
  expect(tabsFor("Bookshop")).toEqual(["Bookshop Desk"]);
  for (const p of ["/guide", "/reader", "/books"]) expect(canSee("Bookshop", p)).toBe(false);
});
test("Bookshop Desk is hidden from every other role", () => { for (const r of ROLES.filter(x => x !== "Bookshop")) expect(tabsFor(r)).not.toContain("Bookshop Desk"); });
test("learner sees Reading Buddy but not Teaching Guide or Book Manager", () => { expect(canSee("Learner", "/reader")).toBe(true); expect(canSee("Learner", "/guide")).toBe(false); expect(canSee("Learner", "/books")).toBe(false); });
test("every role has at least one demo tab, all valid", () => { for (const r of ROLES) { expect(tabsFor(r).length).toBeGreaterThan(0); for (const t of tabsFor(r)) expect(ALL_TABS).toContain(t); } });

import * as R from "./roles";
test("Part 1 fix 4: review controls exist only in the School staff view (Bookshop Desk: the Bookshop role)", () => {
  for (const tab of R.ALL_TABS) for (const role of R.ROLES) {
    const expected = tab === "Bookshop Desk" ? role === "Bookshop" : role === "School staff";
    expect(R.canReview(role, tab)).toBe(expected);
  }
});
