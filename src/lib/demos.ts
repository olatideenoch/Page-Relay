// Phase 4 demo logic. All records are fictional. Pure functions, no UI.
export type R<T> = { ok: true; value: T } | { ok: false; error: string };
const bad = (error: string): { ok: false; error: string } => ({ ok: false, error });
const good = <T,>(value: T): R<T> => ({ ok: true, value });

// ---- 1. Book Commons ----
export type Resource = { id: string; title: string; level: string; edition: string; author: string; licence: string | null; permission: string | null; sourceLink: string | null; dateChecked: string | null; published: boolean; hidden: boolean };
export type ModItem = { id: string; kind: "helped" | "qa"; text: string; answer?: string; hidden: boolean };
export const hasRights = (r: Resource) => !!(r.licence?.trim() || r.permission?.trim());
/** Returns an error message, or null if the item may be published. */
export function publishBlocker(r: Resource): string | null {
  if (!hasRights(r)) return "No licence or permission recorded. It cannot be published.";
  if (r.sourceLink && !r.dateChecked) return "Record the date the licence was checked.";
  return null;
}
export function publishResource(r: Resource): R<Resource> { const e = publishBlocker(r); return e ? bad(e) : good({ ...r, published: true }); }
export function recordLicence(r: Resource, licence: string, date: string): R<Resource> {
  if (!licence.trim() || !date) return bad("Enter both the licence and the date checked."); return good({ ...r, licence: licence.trim(), dateChecked: date });
}
export function visibleResources(list: Resource[], q: string, level: string) {
  const n = q.trim().toLowerCase();
  return list.filter(r => r.published && !r.hidden && (level === "All" || r.level === level) && (!n || `${r.title} ${r.author}`.toLowerCase().includes(n)));
}
/** "Report" hides an item pending review, on this device only. */
export const hideItem = <T extends { id: string; hidden: boolean }>(list: T[], id: string, hidden = true): T[] => list.map(x => (x.id === id ? { ...x, hidden } : x));

// ---- 2. Pass-It-On ----
export const STEPS = ["Offered", "Checked", "Accepted", "Received"] as const;
export type Step = (typeof STEPS)[number];
export type PassOffer = { id: string; title: string; giver: string; receiver: string; status: Step; condition: "usable" | "damaged" | null };
/** Moves one step at a time. Checking needs a recorded condition. */
export function advanceOffer(o: PassOffer, condition?: "usable" | "damaged"): R<PassOffer> {
  const i = STEPS.indexOf(o.status); if (i === STEPS.length - 1) return bad("Already received.");
  if (STEPS[i + 1] === "Checked") { if (!condition) return bad("Record the condition when checking."); return good({ ...o, status: "Checked", condition }); }
  return good({ ...o, status: STEPS[i + 1] });
}
/** Only a Received, usable copy becomes available. */
export const availableFromOffers = (l: PassOffer[]) => l.filter(o => o.status === "Received" && o.condition === "usable");
/** The giver never sees who receives the book. */
export const giverView = (o: PassOffer) => ({ id: o.id, title: o.title, status: o.status });

// ---- 3. Edition Bridge ----
export type Decision = "Approved for this course use" | "Use with current material" | "Do not use";
export type Review = { status: "Not checked" | Decision; reviewer: string; courseUse: string; date: string; source: string };
export type Pair = { id: string; oldHeading: string; newHeading: string; review: Review };
export const NOT_CHECKED: Review = { status: "Not checked", reviewer: "", courseUse: "", date: "", source: "" };
/** Compares headings only. Every pair starts Not checked, even with identical headings. */
export const makePairs = (oldL: string[], newL: string[]): Pair[] => oldL.map((h, i) => ({ id: `ch-${i + 1}`, oldHeading: h, newHeading: newL[i] ?? "(no matching position)", review: { ...NOT_CHECKED } }));
export function reviewPair(p: Pair, decision: Decision, d: { reviewer: string; courseUse: string; date: string; source: string }): R<Pair> {
  if (!d.reviewer.trim() || !d.courseUse.trim() || !d.date) return bad("Enter reviewer, course use and date.");
  if (decision === "Use with current material" && !d.source.trim()) return bad("List the source of the current material.");
  return good({ ...p, review: { status: decision, reviewer: d.reviewer.trim(), courseUse: d.courseUse.trim(), date: d.date, source: d.source.trim() } });
}

// ---- 4. Distribution Notices ----
export const NOTICE_STATUS = ["Announced", "Confirmed", "Changed", "Cancelled", "Completed"] as const;
export type NoticeStatus = (typeof NOTICE_STATUS)[number];
export type Notice = { id: string; publisher: string; source: string; eligibility: string; quantity: number; place: string; start: string; end: string; status: NoticeStatus; verified: boolean };
/** Unverified publishers cannot appear as Confirmed. */
export function setNoticeStatus(n: Notice, status: NoticeStatus): R<Notice> {
  if (status === "Confirmed" && !n.verified) return bad("Verify the publisher before confirming this notice."); return good({ ...n, status });
}
export const isExpired = (n: Notice, today: string) => n.end < today && n.status !== "Completed" && n.status !== "Cancelled";

// ---- 5. Bookshop Desk ----
export const PAY = ["Unpaid", "Part-paid", "Paid", "Refunded"] as const;
export const COLLECT = ["Not ready", "Ready", "Partly collected", "Collected", "Cancelled"] as const;
export type Pay = (typeof PAY)[number]; export type Collect = (typeof COLLECT)[number];
export type Change = { by: string; field: "payment" | "collection"; from: string; to: string };
export type Order = { id: string; customer: string; item: string; payment: Pay; collection: Collect; history: Change[] };
/** Changes ONE field only, needs a staff code, and records history. Records status only: no payment is processed or verified. */
export function changeOrder(o: Order, field: "payment" | "collection", value: string, staff: string): R<Order> {
  if (!staff.trim()) return bad("Enter a staff code to confirm this change.");
  const from = o[field]; if (from === value) return bad("No change.");
  return good({ ...o, [field]: value, history: [...o.history, { by: staff.trim(), field, from, to: value }] } as Order);
}
export const paidNotCollected = (l: Order[]) => l.filter(o => o.payment === "Paid" && o.collection !== "Collected" && o.collection !== "Cancelled");
export const collectedOwing = (l: Order[]) => l.filter(o => o.collection === "Collected" && (o.payment === "Unpaid" || o.payment === "Part-paid"));

// ---- sample data ----
export type DemosState = { resources: Resource[]; mods: ModItem[]; offers: PassOffer[]; pairs: Pair[]; notices: Notice[]; orders: Order[] };
const F = "Fictional demo licence";
export const sampleDemos = (): DemosState => ({
  resources: [
    { id: "r1", title: "Sample Fractions Workbook (fictional)", level: "Primary", edition: "1st (fictional)", author: "Fictional Author A", licence: F, permission: null, sourceLink: null, dateChecked: "2026-11-01", published: true, hidden: false },
    { id: "r2", title: "Sample Science Reader (fictional)", level: "Junior secondary", edition: "2nd (fictional)", author: "Fictional Author B", licence: F, permission: null, sourceLink: null, dateChecked: "2026-11-01", published: true, hidden: false },
    { id: "r3", title: "Sample Geography Notes (fictional)", level: "Junior secondary", edition: "1st (fictional)", author: "Fictional Author C", licence: null, permission: null, sourceLink: null, dateChecked: null, published: false, hidden: false },
    { id: "r4", title: "Anatomy and Physiology 2e: preface page (external link)", level: "Not recorded", edition: "2e (as named in the link)", author: "Check at source", licence: null, permission: null, sourceLink: "https://openstax.org/books/anatomy-and-physiology-2e/pages/preface", dateChecked: null, published: false, hidden: false },
  ],
  mods: [
    { id: "m1", kind: "helped", text: "The fractions workbook helped me practise at home. (fictional)", hidden: false },
    { id: "m2", kind: "qa", text: "How do I know which edition to buy? (fictional)", answer: "Ask your teacher which edition is used in class. (fictional)", hidden: false },
  ],
  offers: [
    { id: "o1", title: "Sample Fractions Workbook (fictional)", giver: "Giver G-01", receiver: "Receiver R-01", status: "Offered", condition: null },
    { id: "o2", title: "Sample Science Reader (fictional)", giver: "Giver G-02", receiver: "Receiver R-02", status: "Offered", condition: null },
  ],
  pairs: makePairs(["Chapter 1: Cells", "Chapter 2: Tissues", "Chapter 3: Bones and Joints", "Chapter 4: Review"], ["Chapter 1: Cells", "Chapter 2: Tissues", "Chapter 3: Bones and Joints", "Chapter 4: Review and Practice"]),
  notices: [
    { id: "n1", publisher: "Example Publisher A (fictional)", source: "Fictional circular 1", eligibility: "Fictional schools in Region X", quantity: 200, place: "Fictional Depot 1", start: "2027-01-10", end: "2027-02-28", status: "Announced", verified: false },
    { id: "n2", publisher: "Sample Education Fund (fictional)", source: "Fictional circular 2", eligibility: "Fictional primary schools", quantity: 80, place: "Fictional Town Hall", start: "2025-02-01", end: "2025-03-31", status: "Confirmed", verified: true },
  ],
  orders: [
    { id: "O-01", customer: "C-01", item: "Sample Fractions Workbook (fictional)", payment: "Paid", collection: "Not ready", history: [] },
    { id: "O-02", customer: "C-02", item: "Sample Science Reader (fictional)", payment: "Part-paid", collection: "Collected", history: [] },
    { id: "O-03", customer: "C-03", item: "Sample Fractions Workbook (fictional)", payment: "Unpaid", collection: "Ready", history: [] },
  ],
});
