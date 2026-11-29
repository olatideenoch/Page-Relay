import { AIOutput, Kind, Lesson, LessonItem } from "./schema";
import { sourceFound } from "./source";

export const emptyLesson = (): Lesson => ({ page: "", items: [], published: false });

/** Turn validated AI output into draft items. Every item starts as Draft. The app assigns its own unique ids and never trusts the AI's ids. `prefix` makes ids unique per draft, so device flags from an old draft never attach to a new item. */
export function flatten(o: AIOutput, page: string, prefix = ""): LessonItem[] {
  const n: Record<string, number> = {};
  const mk = (kind: Kind, q: string, fields: Record<string, string>, isTest?: boolean): LessonItem => {
    n[kind] = (n[kind] ?? 0) + 1;
    return { id: `${prefix}${kind}-${n[kind]}`, kind, fields, sourceQuote: q, sourceFound: sourceFound(page, q), status: "draft", isTest };
  };
  const out: LessonItem[] = [
    mk("mainIdea", o.mainIdea.sourceQuote, { text: o.mainIdea.text }),
    ...o.terms.map(t => mk("term", t.sourceQuote, { term: t.term, meaning: t.meaning, example: t.example })),
    mk("simpleExplanation", o.simpleExplanation.sourceQuote, { text: o.simpleExplanation.text }),
    ...o.questions.map(q => mk("question", q.sourceQuote, { question: q.question, answer: q.answer }, q.isTest)),
    mk("activity", o.activity.sourceQuote, { text: o.activity.text }),
    mk("challenge", o.challenge.sourceQuote, { text: o.challenge.text }),
  ];
  if (o.greenLink) out.push(mk("greenLink", o.greenLink.sourceQuote, { text: o.greenLink.text, question: o.greenLink.question, action: o.greenLink.action }));
  return out;
}

const approvedItems = (items: LessonItem[]) => items.filter(i => i.status === "approved" && i.sourceFound);
/** If nothing approved remains, the lesson is unpublished. */
const settle = (l: Lesson): Lesson => (l.published && approvedItems(l.items).length === 0 ? { ...l, published: false } : l);

export function setStatus(l: Lesson, id: string, status: "draft" | "approved" | "rejected"): Lesson {
  const items = l.items.map(i => (i.id !== id ? i : status === "approved" && !i.sourceFound ? i : { ...i, status }));
  return settle({ ...l, items });
}
/** Editing returns the item to Draft. It does not clear a "Source not found" flag. */
export function editItem(l: Lesson, id: string, fields: Record<string, string>): Lesson {
  return settle({ ...l, items: l.items.map(i => (i.id === id ? { ...i, fields, status: "draft", edited: true } : i)) });
}
/** New page text invalidates every approval, re-checks sources and unpublishes. */
export function changePage(l: Lesson, page: string): Lesson {
  return { ...l, page, published: false, items: l.items.map(i => ({ ...i, status: "draft", sourceFound: sourceFound(page, i.sourceQuote) })) };
}
export const canPublish = (l: Lesson) => approvedItems(l.items).length > 0;
export const publish = (l: Lesson): Lesson => (canPublish(l) ? { ...l, published: true } : l);
/** What Reading Buddy and the classroom view may show: approved items only; reader needs published too. */
export const classroomItems = (l: Lesson) => approvedItems(l.items);
export const readerItems = (l: Lesson) => (l.published ? approvedItems(l.items) : []);
/** Reading Buddy sections: published, approved, source-found items only, grouped by kind. */
export function readerSections(l: Lesson) {
  const it = readerItems(l); const of = (k: Kind) => it.filter(i => i.kind === k);
  return { mainIdea: of("mainIdea")[0], simple: of("simpleExplanation")[0], terms: of("term"), questions: of("question"), activity: of("activity")[0], challenge: of("challenge")[0], greenLink: of("greenLink")[0], count: it.length };
}

/** True when throwing the lesson away would lose approvals, rejections, edits or a published lesson. */
export const hasReviewedWork = (l: Lesson) => l.published || l.items.some(i => i.status !== "draft" || i.edited);
/** Repairs saved lessons whose items share an id: the ambiguous items get fresh ids and go back to Draft. */
export function repairLesson(l: Lesson): Lesson {
  const count = new Map<string, number>(); l.items.forEach(i => count.set(i.id, (count.get(i.id) ?? 0) + 1));
  if ([...count.values()].every(c => c === 1)) return l;
  const seen = new Set<string>();
  const items = l.items.map((i, k) => {
    if (count.get(i.id) === 1) { seen.add(i.id); return i; }
    let id = seen.has(i.id) ? `${i.kind}-r${k + 1}` : i.id; while (seen.has(id)) id += "x"; seen.add(id);
    return { ...i, id, status: "draft" as const };
  });
  return settle({ ...l, items });
}
