import { Link, useNavigate } from "react-router-dom";
import { APP_NAME, TAGLINE } from "../lib/constants";
import { clearAll } from "../lib/db";
import { useRole } from "../lib/RoleContext";
import { Role } from "../lib/roles";
import { useState } from "react";

const SPACES: { name: string; text: string; role: Role; to: string }[] = [
  { name: "Teaching Guide", text: "Turn a permitted page into a draft lesson. The teacher checks sources and approves each item.", role: "Teacher", to: "/guide" },
  { name: "Reading Buddy", text: "Learners see only published, teacher-approved help. No AI calls, no chat.", role: "Learner", to: "/reader" },
  { name: "Book Manager", text: "See who needs a copy, match existing copies, confirm handovers, print a buy-check brief.", role: "School staff", to: "/books" },
  { name: "Book Commons", text: "Demo of a licence-checked shelf of resources, with moderation.", role: "Visitor", to: "/demos?tab=Commons" },
];
export default function Home() {
  const { setRole } = useRole(); const nav = useNavigate(); const [done, setDone] = useState(false);
  return <div className="space-y-4">
    <section><h1 className="text-3xl font-bold">{APP_NAME}</h1><p className="mt-1 text-lg">{TAGLINE}</p>
      <p className="mt-2 text-sm">Hackathon prototype for UN SDG 12 (Responsible Consumption and Production), Education track. The intention is to help existing textbooks serve more learners. No measured impact is claimed.</p>
      <Link to="/demo" className="mt-3 inline-block rounded bg-emerald-800 px-4 py-3 font-semibold text-white">Start guided demo</Link></section>
    <section className="grid gap-3 sm:grid-cols-2" aria-label="The four spaces">
      {SPACES.map(s => <article key={s.name} className="rounded border bg-white p-3"><h2 className="font-semibold">{s.name}</h2><p className="mt-1 text-sm">{s.text}</p>
        <button className="mt-2 rounded border px-3 py-2 text-sm" onClick={() => { setRole(s.role); nav(s.to); }}>Open as {s.role}</button></article>)}</section>
    <p className="text-sm">Demo role switcher: not real security. Switching role only changes what this demo shows. Every record is fictional sample data, kept in this browser. AI features are for adults only; this prototype is not approved for use by real children.</p>
    <div><button className="rounded border px-3 py-2 text-sm" onClick={async () => { await clearAll(); setDone(true); }}>Reset all demo data</button>{done && <span role="status" className="ml-2 text-sm">All demo data reset.</span>}</div>
  </div>;
}
