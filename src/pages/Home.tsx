import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { APP_NAME, TAGLINE } from "../lib/constants";
import { clearAll, loadBooks } from "../lib/db";
import { useRole } from "../lib/RoleContext";
import { Role } from "../lib/roles";
import { BooksState, accessRate, pct, sampleState, seatStates } from "../lib/books";
import ClassGrid from "../components/ClassGrid";

const SPACES: { name: string; text: string; role: Role; to: string }[] = [
  { name: "Teaching Guide", text: "Turn a permitted page into a draft lesson. The teacher checks sources and approves each item.", role: "Teacher", to: "/guide" },
  { name: "Reading Buddy", text: "Learners see only published, teacher-approved help. No AI calls, no chat.", role: "Learner", to: "/reader" },
  { name: "Book Manager", text: "See who needs a copy, match existing copies, confirm handovers, print a buy-check brief.", role: "School staff", to: "/books" },
  { name: "Book Commons", text: "A demo shelf of licence-checked resources, with moderation.", role: "Visitor", to: "/demos?tab=Commons" },
];
export default function Home() {
  const { setRole } = useRole(); const nav = useNavigate(); const [done, setDone] = useState(false);
  const [books, setBooks] = useState<BooksState>(sampleState());
  useEffect(() => { loadBooks().then(b => { if (b) setBooks(b); }); }, []);
  const a = accessRate(books, "math-1");
  return <div className="space-y-10">
    <section className="grid items-center gap-8 lg:grid-cols-2">
      <div>
        <h1 className="font-serif text-4xl font-bold leading-tight">{APP_NAME}</h1>
        <p className="mt-2 font-serif text-xl">{TAGLINE}</p>
        <p className="mt-4 max-w-prose">Helping existing textbooks serve more learners: UN SDG 12, Education track. A hackathon prototype; no measured impact is claimed.</p>
        <Link to="/demo" className="mt-6 inline-flex min-h-11 items-center rounded-md bg-book px-5 py-3 font-bold text-white hover:bg-ink">Start guided demo</Link>
      </div>
      <figure className="rounded-lg border border-rule bg-white p-4" aria-label="Sample class preview">
        <figcaption className="mb-3"><span className="font-serif text-lg font-bold">Sample class: Mathematics Book 1</span>
          <span className="block text-sm">Sample data. {a.withAccess} of {a.needing} learners have a copy ({pct(a.rate)}). Each confirmed handover fills one more seat.</span></figcaption>
        <ClassGrid seats={seatStates(books, "math-1")} />
      </figure>
    </section>
    <section aria-labelledby="spaces"><h2 id="spaces" className="font-serif text-2xl font-bold">The four spaces</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SPACES.map(s => <article key={s.name} className="flex flex-col rounded-lg border border-rule bg-white p-4"><h3 className="font-serif text-lg font-bold">{s.name}</h3><p className="mt-1 flex-1 text-sm">{s.text}</p>
          <button className="mt-3 self-start rounded-md border border-book px-3 py-2 text-sm font-bold text-book hover:bg-book-tint" onClick={() => { setRole(s.role); nav(s.to); }}>Open as {s.role}</button></article>)}</div>
      <p className="mt-4 max-w-prose text-sm"><Link className="font-bold text-book underline" to="/evidence">Evidence View</Link>: what the organisers' data shows about education, and what it cannot show. It says nothing about books.</p>
    </section>
    <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-4"><button className="rounded-md border border-book px-3 py-2 text-sm text-book hover:bg-book-tint" onClick={async () => { if (!window.confirm("Reset all demo data on this device?")) return; await clearAll(); setBooks(sampleState()); setDone(true); }}>Reset all demo data</button>{done && <span role="status" className="text-sm">All demo data reset.</span>}</div>
  </div>;
}
