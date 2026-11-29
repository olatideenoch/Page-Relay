import { describe, expect, test } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import Evidence from "./pages/Evidence";
import App from "./App";
import { NO_DATA, describeCountry, evidence } from "./lib/evidence";
import { ROLES, canSee } from "./lib/roles";

const r1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10);
const html = () => renderToString(<StaticRouter location="/evidence"><Evidence /></StaticRouter>).replace(/<!-- -->/g, "");
const snapshotPath = "src/data/evidence.json";

describe.skipIf(!evidence)("values from the organiser files", () => {
  const ev = evidence!;
  test("world share with some formal education: every year, 17.2% (1820) to 87% (2020), with the dip", () => {
    const v = (y: number) => ev.world.find(w => w.year === y)?.value;
    expect(r1(v(1820)!)).toBe(17.2); expect(v(2020)).toBe(87); expect(v(2000)).toBe(81.5); expect(v(2010)).toBe(78.5);
    const ys = ev.world.map(w => w.year); expect(ys).toEqual([...ys].sort((a, b) => a - b)); expect(ys.length).toBe(18); expect(ys[0]).toBe(1820); expect(ys.at(-1)).toBe(2020);
  });
  test("LAYS 2020 for the five groups", () => {
    expect(ev.laysGroups.map(g => [g.entity, r1(g.value)])).toEqual([["Low-income countries", 4.3], ["High-income countries", 10.8], ["Africa", 5.1], ["Europe", 10.8], ["Nigeria", 5.0]]);
  });
  test("16 of 148 matched entity codes (World excluded), cut-offs 90 and 7, year 2020", () => {
    expect(ev.beyondAccess).toMatchObject({ matched: 148, hits: 16, shareCut: 90, laysCut: 7, year: 2020 }); expect(ev.beyondAccess.names).toHaveLength(16);
  });
  test("net secondary enrolment 2018, female / male", () => {
    expect(ev.secondary2018.map(r => [r.entity, r1(r.female), r1(r.male)])).toEqual([["Sub-Saharan Africa (WB)", 34.0, 37.2], ["South Asia (WB)", 60.1, 60.9], ["World", 66.3, 66.3]]);
  });
  test("Nigeria comes first and matches the brief: 77% (2020), primary 2010 58.1 / 69.9, no secondary, no out-of-school value", () => {
    const n = ev.countries[0]; expect(n.name).toBe("Nigeria");
    expect(n.formal).toMatchObject({ value: 77, year: 2020 }); expect(r1(n.lays!.value)).toBe(5.0);
    expect(n.primary).toMatchObject({ year: 2010 }); expect([r1(n.primary!.female), r1(n.primary!.male)]).toEqual([58.1, 69.9]);
    expect(n.secondary).toBeNull(); expect(n.outOfSchool).toBeNull();
  });
});

describe("missing data and wording", () => {
  test("the generated snapshot is optional", () => {
    expect(evidence !== null).toBe(existsSync(snapshotPath));
    if (!evidence) expect(html()).toContain("Education data is not available here");
  });
  test("missing country measures are 'No data', never zero", () => {
    const rows = describeCountry({ name: "Example", code: "EXM", formal: null, lays: null, primary: null, secondary: null, outOfSchool: null });
    for (const row of rows.slice(0, 5)) expect(row).toMatchObject({ value: NO_DATA, year: null });
  });
  test.skipIf(!evidence)("a missing value is 'No data' for every country, never zero", () => {
    const keys = ["formal", "lays", "primary", "secondary", "outOfSchool"] as const;
    for (const c of evidence!.countries) describeCountry(c).slice(0, 5).forEach((row, i) => { if (c[keys[i]] === null) { expect(row.value).toBe(NO_DATA); expect(row.year).toBeNull(); } else expect(row.year).toBeGreaterThan(0); });
  });
  test.skipIf(!evidence)("the Nigeria card in the page shows years, 'No data' and 'Not in these files'", () => {
    const h = html(); for (const t of ["58.1% / 69.9%", "2010", "77%", "No data", "Textbooks available, used or missing", "Not in these files"]) expect(h).toContain(t);
    expect((h.match(/No data/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
  test.skipIf(!evidence)("page carries the required statements", () => {
    const h = html();
    for (const t of ["says nothing about books", "Source: files supplied by the hackathon organisers", "does not say which age group", "not dropout or retention", "primary and secondary school age combined", "Our team chose the cut-off of 7", "Start a school book check", "National figures do not tell us a school"]) expect(h).toContain(t);
  });
  test("visible to every demo role, linked from Home and the guided demo", () => {
    for (const r of ROLES) expect(canSee(r, "/evidence")).toBe(true);
    const at = (p: string) => renderToString(<StaticRouter location={p}><App initialRole="Visitor" /></StaticRouter>).replace(/<!-- -->/g, "");
    expect(at("/")).toContain('href="/evidence"'); expect(at("/demo")).toContain("Evidence View"); expect(html()).toContain("Start a school book check");
  });
});

describe("what Evidence View must not do", () => {
  const banned = /\b(rank|ranking|ranked|score|scores|predict|prediction|cluster|clustering|allocat\w*|k-means|forecast)\b/i;
  test("no ranking, score, prediction, clustering or allocation in the page, helpers or script", () => {
    for (const f of ["src/pages/Evidence.tsx", "src/lib/evidence.ts", "scripts/build-evidence.mjs"]) {
      const code = readFileSync(f, "utf8").split("\n").filter(l => !l.trim().startsWith("//")).join("\n");
      expect(code).not.toMatch(banned); expect(code).not.toMatch(/\.sort\(\s*\(?\s*a\s*,\s*b\s*\)?\s*=>\s*[^)]*(value|total|female|male)/);
    }
    expect(html()).not.toMatch(banned);
  });
  test.skipIf(!evidence)("the data file holds only copied values: no extra fields", () => {
    const ev = evidence!;
    expect(Object.keys(ev).sort()).toEqual(["beyondAccess", "countries", "laysGroups", "note", "secondary2018", "source", "world"]);
    for (const c of ev.countries) expect(Object.keys(c).sort()).toEqual(["code", "formal", "lays", "name", "outOfSchool", "primary", "secondary"]);
  });
  test("the page does not sort or order countries by any value (list order comes from the data file)", () => {
    expect(readFileSync("src/pages/Evidence.tsx", "utf8")).not.toMatch(/\.sort\(|\.toSorted\(/);
  });
});

describe("the script", () => {
  const have = existsSync(snapshotPath) && existsSync("data/basic_edu_share.csv");
  test.skipIf(!have)("rebuilding from the CSVs gives the same file (reproducible)", () => {
    const before = readFileSync(snapshotPath, "utf8"); execFileSync("node", ["scripts/build-evidence.mjs"]); expect(readFileSync(snapshotPath, "utf8")).toBe(before);
  });
  test("the deployed app imports the JSON, not the CSVs", () => {
    for (const f of ["src/lib/evidence.ts", "src/pages/Evidence.tsx"]) expect(readFileSync(f, "utf8")).not.toMatch(/\.csv|\/data\/[a-z_]+\.csv/);
  });
});
