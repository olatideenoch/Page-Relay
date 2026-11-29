// The guided demo: one journey, five screens. The step number travels in the URL (?tour=N) so the progress bar shows only while the guided demo is in use.
import { Role } from "./roles";
export type Step = { space: string; title: string; role: Role; path: string; search: string; what: string };
export const JOURNEY: Step[] = [
  { space: "Evidence View", title: "1. What the supplied data shows", role: "Visitor", path: "/evidence", search: "", what: "The organisers' data shows wider education challenges but says nothing about books. Open the Nigeria card: some values are missing, and textbooks are 'Not in these files'." },
  { space: "Book Manager", title: "2. A school sees who needs a book and matches existing copies", role: "School staff", path: "/books", search: "", what: "Access Rate is 83.3% (25 of 30) and five seats are open. Click 'Suggest matches and reserve' (the rate does not move), then Approve loan and Confirm handover on each loan. The rate becomes 96.7% only after handovers." },
  { space: "Teaching Guide", title: "3. A teacher gets AI-drafted help for a page and approves it", role: "Teacher", path: "/guide", search: "", what: "Click 'Load sample passage', tick the rights box, click 'Generate draft' (a PRE-GENERATED SAMPLE in mock mode, not live AI). Approve some items (the Test item cannot be approved), then 'Publish lesson'." },
  { space: "Reading Buddy", title: "4. A learner uses only the approved help", role: "Learner", path: "/reader", search: "", what: "Reading Buddy shows only what was approved and published. Tap a highlighted word in the page, reveal an answer." },
  { space: "Book Commons", title: "5. Book Commons (brief)", role: "Visitor", path: "/demos", search: "tab=Commons", what: "A demo shelf of licence-checked resources. Items without a recorded licence cannot be published." },
];
export const stepUrl = (i: number) => `${JOURNEY[i].path}?${JOURNEY[i].search ? JOURNEY[i].search + "&" : ""}tour=${i + 1}`;
/** The step index (0-based) if this URL is that step's own screen with a valid ?tour=, otherwise null. */
export function journeyStep(path: string, search: string): number | null {
  const n = Number(new URLSearchParams(search).get("tour")); if (!Number.isInteger(n) || n < 1 || n > JOURNEY.length) return null;
  return JOURNEY[n - 1].path === path ? n - 1 : null;
}
