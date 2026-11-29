import { describe, expect, test } from "vitest";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import App from "./App";
import { Role } from "./lib/roles";

// React SSR inserts <!-- --> between adjacent text nodes; strip them so text matches.
const page = (path: string, role: Role) => renderToString(<StaticRouter location={path}><App initialRole={role} /></StaticRouter>).replace(/<!-- -->/g, "");
describe("smoke: every route renders", () => {
  test("home has the four spaces, guided demo button and the not-security notice", () => {
    const h = page("/", "Visitor");
    for (const t of ["Teaching Guide", "Reading Buddy", "Book Manager", "Book Commons", "Start guided demo", "Demo role switcher: not real security", "SAMPLE DATA"]) expect(h).toContain(t);
  });
  test("guided demo lists the five stops in the Part 5 order", () => { const h = page("/demo", "Visitor"); const at = ["1. What national figures can tell us", "2. A school sees who needs a book", "3. A teacher gets AI-drafted help", "4. A learner uses only the approved help", "5. Book Commons (brief)"].map(x => h.indexOf(x)); expect(at.every(x => x > -1)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at); });
  test("progress bar shows only on a guided-demo screen", () => { expect(page("/evidence?tour=1", "Visitor")).toContain("step 1 of 5"); expect(page("/evidence", "Visitor")).not.toContain("Guided demo, step"); expect(page("/books?tour=3", "School staff")).not.toContain("Guided demo, step"); });
  test("teaching guide (Teacher)", () => expect(page("/guide", "Teacher")).toContain("I have the right to use this text"));
  test("reading buddy (Learner)", () => expect(page("/reader", "Learner")).toContain("Reading Buddy"));
  test("book manager renders without throwing (lazy)", () => expect(() => page("/books", "School staff")).not.toThrow());
  test("demo screens show a DEMO label; Bookshop role gets the Bookshop Desk only", () => {
    expect(page("/demos", "School staff")).toContain("DEMO: fictional records");
    const b = page("/demos", "Bookshop"); expect(b).toContain("No payment is processed or verified"); expect(b).not.toContain("Pass-It-On");
  });
  test("a space outside the role shows a clear notice, not a blank page", () => expect(page("/guide", "Learner")).toContain("not part of the Learner demo view"));
  test("unknown route", () => expect(page("/nope", "Visitor")).toContain("Page not found"));
});

describe("Part 1 fix 4: other roles are read-only on every demo tab", () => {
  const at = (tab: string, role: Role) => page(`/demos?tab=${encodeURIComponent(tab)}`, role);
  test("Commons: staff panel only for School staff; Report stays for everyone", () => {
    for (const r of ["Visitor", "Learner", "Teacher"] as Role[]) { const h = at("Commons", r); expect(h).not.toContain("Staff: unpublished or hidden items"); expect(h).toContain("Report"); }
    expect(at("Commons", "School staff")).toContain("Staff: unpublished or hidden items");
  });
  test("Notices: a Visitor cannot verify publishers or set statuses", () => {
    const v = at("Notices", "Visitor"); expect(v).not.toContain("Verify publisher"); expect(v).not.toContain("Set status"); expect(v).toContain("Example Publisher A");
    const s = at("Notices", "School staff"); expect(s).toContain("Verify publisher (demo reviewer)"); expect(s).toContain("Set status");
  });
  test("Edition Bridge: a Teacher sees the chapters but no review form", () => {
    expect(at("Edition Bridge", "Teacher")).not.toContain("Save review"); expect(at("Edition Bridge", "School staff")).toContain("Save review");
  });
  test("Pass-It-On controls only for School staff", () => { expect(at("Pass-It-On", "School staff")).toContain("Move to Checked"); });
  test("Bookshop Desk is operable by the Bookshop role", () => { expect(at("Bookshop Desk", "Bookshop")).toContain("Staff code"); });
});
