// Part 4B: results summary. Everything here is counted from recorded actions only. No score, no impact claim.
import { BooksState, Source, brief, openNeeds } from "./books";
import { Lesson, Origin } from "./schema";

const HANDED_OVER = new Set(["handed", "returned", "withdrawn"]); // statuses a loan only reaches after a confirmed handover

/** Book results for one title, from the loans actually recorded. */
export function booksResults(s: BooksState, titleId: string) {
  const copyOf = (code: string) => s.copies.find(c => c.code === code);
  const loans = s.loans.filter(l => copyOf(l.copyCode)?.titleId === titleId);
  const done = loans.filter(l => HANDED_OVER.has(l.status));
  const by = (src: Source) => done.filter(l => copyOf(l.copyCode)!.supplySource === src).length;
  const b = brief(s, titleId);
  return {
    handovers: { total: done.length, school: by("school"), donation: by("donation"), unknown: by("unknown") },
    openNeeds: openNeeds(s, titleId).length, openGap: b.gap,
    lentAgain: done.filter(l => l.lentAgain).length,
    cancelled: loans.filter(l => l.status === "cancelled").length, withdrawn: loans.filter(l => l.status === "withdrawn").length,
  };
}

/** What the lesson's draft came from. A lesson saved before origin was recorded is "unknown". */
export type Label = Origin | "unknown";
export const originOf = (l: Lesson): Label => l.origin ?? "unknown";
export const ORIGIN_TEXT: Record<Label, string> = { sample: "PRE-GENERATED SAMPLE: not live AI", live: "LIVE AI DRAFT", unknown: "Origin not recorded" };

/** AI review counts for the current draft. The groups unchanged / after edit / rejected / unreviewed add up to generated. "Source not found" overlaps them (those items can never be accepted); "edited" counts every item ever edited. */
export function aiReview(l: Lesson) {
  const it = l.items; const n = (f: (i: (typeof it)[number]) => boolean) => it.filter(f).length;
  return {
    origin: originOf(l), generated: it.length,
    acceptedUnchanged: n(i => i.status === "approved" && !i.edited), acceptedAfterEdit: n(i => i.status === "approved" && !!i.edited),
    rejected: n(i => i.status === "rejected"), unreviewed: n(i => i.status === "draft"),
    sourceNotFound: n(i => !i.sourceFound), edited: n(i => !!i.edited),
  };
}

export type RunExport = { app: string; kind: "pagerelay-ai-test-run"; date: string; label: Label; counts: Omit<ReturnType<typeof aiReview>, "origin">; factualMistakesNote: string; pageText?: string };
/** One JSON file per test run: counts, the teacher's note, date and label. The page text is left out unless the user chooses to include it. */
export function buildRunExport(l: Lesson, o: { note: string; includePageText: boolean; now?: Date }): RunExport {
  const { origin, ...counts } = aiReview(l);
  const e: RunExport = { app: "PageRelay", kind: "pagerelay-ai-test-run", date: (o.now ?? new Date()).toISOString(), label: origin, counts, factualMistakesNote: o.note };
  if (o.includePageText) e.pageText = l.page;
  return e;
}
export const runFileName = (e: RunExport) => `pagerelay-run-${e.date.slice(0, 19).replace(/:/g, "-")}-${e.label}.json`;
