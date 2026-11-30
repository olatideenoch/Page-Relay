export type Measure<T> = (T & { year: number }) | null;
export type Country = { name: string; code: string; formal: Measure<{ value: number }>; lays: Measure<{ value: number }>; primary: Measure<{ female: number; male: number }>; secondary: Measure<{ female: number; male: number }>; outOfSchool: Measure<{ total: number }> };
export type Evidence = {
  source: string; note: string; world: { year: number; value: number }[]; laysGroups: { entity: string; value: number | null }[];
  beyondAccess: { matched: number; hits: number; names: string[]; shareCut: number; laysCut: number; year: number };
  secondary2018: { entity: string; female: number | null; male: number | null }[]; countries: Country[];
};
const snapshots: Partial<Record<string, Evidence>> = import.meta.glob<Evidence>("../data/evidence.json", { eager: true, import: "default" });
export const evidence = snapshots["../data/evidence.json"] ?? null;

export const NO_DATA = "No data";
export const pct = (v: number) => (Number.isInteger(v) ? `${v}%` : `${v.toFixed(1)}%`);
export const years = (v: number) => v.toFixed(1);
/** One row per measure. A missing value is shown as "No data", never as zero. */
export function describeCountry(c: Country) {
  return [
    { measure: "Share with some formal education (age group not stated)", value: c.formal ? pct(c.formal.value) : NO_DATA, year: c.formal?.year ?? null },
    { measure: "Learning-adjusted years of school", value: c.lays ? years(c.lays.value) : NO_DATA, year: c.lays?.year ?? null },
    { measure: "Net primary enrolment, female / male", value: c.primary ? `${pct(c.primary.female)} / ${pct(c.primary.male)}` : NO_DATA, year: c.primary?.year ?? null },
    { measure: "Net secondary enrolment, female / male", value: c.secondary ? `${pct(c.secondary.female)} / ${pct(c.secondary.male)}` : NO_DATA, year: c.secondary?.year ?? null },
    { measure: "Out-of-school children (primary and secondary school age combined)", value: c.outOfSchool ? Math.round(c.outOfSchool.total).toLocaleString("en-US") : NO_DATA, year: c.outOfSchool?.year ?? null },
    { measure: "Textbooks available, used or missing", value: "Not in these files", year: null },
  ];
}
