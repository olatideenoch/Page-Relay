import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useRole } from "../lib/RoleContext";
import { Role } from "../lib/roles";

const STEPS: { title: string; role: Role; to: string; what: string }[] = [
  { title: "1. A school sees who needs a book", role: "School staff", to: "/books", what: "In Book Manager, Access Rate is 83.3% (25 of 30). Five learners are marked 'Needs a copy'." },
  { title: "2. Match existing copies", role: "School staff", to: "/books", what: "Click 'Suggest matches and reserve' (the rate does not move), then Approve loan and Confirm handover on each loan. The rate becomes 96.7% only after handovers." },
  { title: "3. A teacher gets AI-drafted help for a page", role: "Teacher", to: "/guide", what: "Click 'Load sample passage', tick the rights box, click 'Generate draft'. This is a PRE-GENERATED SAMPLE in mock mode, not live AI. One test item has a false source." },
  { title: "4. The teacher approves", role: "Teacher", to: "/guide", what: "Approve some items (the Test item cannot be approved), then 'Publish lesson'." },
  { title: "5. A learner uses only the approved help", role: "Learner", to: "/reader", what: "Reading Buddy shows only what was approved and published. Tap a term, reveal an answer." },
];
export default function GuidedDemo() {
  const { role, setRole } = useRole(); const nav = useNavigate(); const [done, setDone] = useState<number[]>([]);
  return <div className="space-y-3"><h1 className="text-2xl font-bold">Guided demo</h1>
    <p className="text-sm">The main journey in five steps. Each button switches the demo role and opens the screen. Current role: <b>{role}</b>. Demo role switcher: not real security.</p>
    <ol className="space-y-3">{STEPS.map((s, i) => <li key={s.title} className="rounded border bg-white p-3"><h2 className="font-semibold">{s.title}</h2><p className="mt-1 text-sm">{s.what}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3"><button className="rounded bg-emerald-800 px-3 py-2 text-sm text-white" onClick={() => { setRole(s.role); nav(s.to); }}>Open as {s.role}</button>
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={done.includes(i)} onChange={e => setDone(e.target.checked ? [...done, i] : done.filter(x => x !== i))} />Done</label></div></li>)}</ol>
    <p className="text-sm">Done: {done.length} of {STEPS.length}.</p></div>;
}
