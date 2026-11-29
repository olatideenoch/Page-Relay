import { useNavigate } from "react-router-dom";
import { useRole } from "../lib/RoleContext";
import { JOURNEY, stepUrl } from "../lib/journey";

export default function GuidedDemo() {
  const { role, setRole } = useRole(); const nav = useNavigate();
  return <div className="mx-auto max-w-4xl space-y-4"><h1 className="font-serif text-3xl font-bold">Guided demo</h1>
    <p className="max-w-prose">Five stops, from education evidence to a learner reading approved help. Each button switches the demo role and opens the screen, with a progress bar and Back and Next buttons at the top. Current role: <b>{role}</b>. Demo role switcher: not real security.</p>
    <ol className="space-y-3">{JOURNEY.map((s, i) => <li key={s.title} className="rounded-lg border border-rule bg-white p-4"><h2 className="font-serif text-xl font-bold">{s.title}</h2><p className="mt-1 max-w-prose text-sm">{s.what}</p>
      <button className="mt-3 rounded-md bg-book px-4 py-2 text-sm font-bold text-white hover:bg-ink" onClick={() => { setRole(s.role); nav(stepUrl(i)); }}>{i === 0 ? "Start here" : "Open"} as {s.role}</button></li>)}</ol>
  </div>;
}
