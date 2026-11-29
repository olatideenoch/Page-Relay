// Builds src/data/evidence.json from the four organiser CSVs in data/. The deployed app does not need the CSVs.
// Usage: npm run evidence        (CSV file names must END with: basic_edu_share.csv, gender_edu_gap.csv,
//                                 learning_adjusted_years.csv, out_of_school_children.csv)
// It only copies and arranges values from the files. No ranking, score, prediction, clustering or allocation.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = path.join(root, "data");

function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter(r => r.length > 1 || r[0] !== "");
}
function load(suffix) {
  const f = fs.readdirSync(dataDir).find(n => n.endsWith(suffix));
  if (!f) throw new Error(`Missing a file ending in ${suffix} in data/`);
  const [head, ...body] = parseCsv(fs.readFileSync(path.join(dataDir, f), "utf8"));
  const col = name => { const i = head.findIndex(h => h.trim() === name); if (i < 0) throw new Error(`${f}: column not found: ${name}`); return i; };
  const num = v => (v === "" || v === undefined ? null : Number(v));
  return { body, col, num, name: f };
}
const E = load("basic_edu_share.csv"), G = load("gender_edu_gap.csv"), L = load("learning_adjusted_years.csv"), O = load("out_of_school_children.csv");
const rows = (t, cols) => t.body.map(r => ({ entity: r[t.col("Entity")], code: r[t.col("Code")], year: Number(r[t.col("Year")]), v: cols.map(c => t.num(r[t.col(c)])) }));

const FORMAL = "Share of population with some formal education, 1820-2020";
const LAYS = "Learning-Adjusted Years of School";
const PF = "Combined total net enrolment rate, primary, female", PM = "Combined total net enrolment rate, primary, male";
const SF = "Combined total net enrolment rate, secondary, female", SM = "Combined total net enrolment rate, secondary, male";
const OM = "Out-of-school children, adolescents and youth of primary and secondary school age, male (number)";
const OF = "Out-of-school children, adolescents and youth of primary and secondary school age, female (number)";

const formal = rows(E, [FORMAL]), lays = rows(L, [LAYS]), prim = rows(G, [PF, PM]), sec = rows(G, [SF, SM]), oos = rows(O, [OF, OM]);
const at = (list, entity, year) => list.find(r => r.entity === entity && r.year === year);
const pick = (list, entity) => list.filter(r => r.entity === entity && r.v.every(x => x !== null)).sort((a, b) => b.year - a.year)[0] ?? null;

// Panel 1: World, every year in the file
const world = formal.filter(r => r.entity === "World" && r.v[0] !== null).sort((a, b) => a.year - b.year).map(r => ({ year: r.year, value: r.v[0] }));

// Panel 2: LAYS 2020 for chosen groups, and the "beyond access" count (cut-off chosen by the team)
const laysGroups = ["Low-income countries", "High-income countries", "Africa", "Europe", "Nigeria"].map(entity => ({ entity, value: at(lays, entity, 2020)?.v[0] ?? null }));
const SHARE_CUT = 90, LAYS_CUT = 7;
const f20 = new Map(formal.filter(r => r.year === 2020 && r.code && r.code !== "OWID_WRL" && r.v[0] !== null).map(r => [r.code, r]));
const l20 = lays.filter(r => r.year === 2020 && r.code && r.code !== "OWID_WRL" && r.v[0] !== null && f20.has(r.code));
const hits = l20.filter(r => f20.get(r.code).v[0] >= SHARE_CUT && r.v[0] < LAYS_CUT).map(r => r.entity).sort();

// Panel 3: net secondary enrolment 2018
const secondary2018 = ["Sub-Saharan Africa (WB)", "South Asia (WB)", "World"].map(entity => { const r = at(sec, entity, 2018); return { entity, female: r?.v[0] ?? null, male: r?.v[1] ?? null }; });

// Panel 4: latest value and year per measure, for countries (rows that have a country code; regional totals have none)
const isCountry = code => /^[A-Z]{3}$/.test(code) || code === "OWID_KOS";
const countries = new Map();
for (const t of [formal, lays, prim, sec, oos]) for (const r of t) if (isCountry(r.code) && !countries.has(r.entity)) countries.set(r.entity, r.code);
const list = [...countries].map(([name, code]) => {
  const f = pick(formal, name), l = pick(lays, name), p = pick(prim, name), s = pick(sec, name), o = pick(oos, name);
  return { name, code,
    formal: f && { value: f.v[0], year: f.year }, lays: l && { value: l.v[0], year: l.year },
    primary: p && { female: p.v[0], male: p.v[1], year: p.year }, secondary: s && { female: s.v[0], male: s.v[1], year: s.year },
    outOfSchool: o && { total: o.v[0] + o.v[1], year: o.year } };
}).sort((a, b) => (a.name === "Nigeria" ? -1 : b.name === "Nigeria" ? 1 : a.name.localeCompare(b.name)));

const out = {
  source: "Files supplied by the hackathon organisers",
  note: "Original publisher not stated in the files. Confirm it, and whether we may publish the files, with the organisers.",
  world, laysGroups, beyondAccess: { matched: l20.length, hits: hits.length, names: hits, shareCut: SHARE_CUT, laysCut: LAYS_CUT, year: 2020 },
  secondary2018, countries: list,
};
fs.mkdirSync(path.join(root, "src", "data"), { recursive: true });
fs.writeFileSync(path.join(root, "src", "data", "evidence.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`Wrote src/data/evidence.json: ${world.length} world years, ${list.length} countries, ${l20.length} matched codes, ${hits.length} with >=${SHARE_CUT}% and LAYS<${LAYS_CUT}.`);
