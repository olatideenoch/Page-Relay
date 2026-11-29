import { BooksState, slipFor } from "../lib/books";

const SRC: Record<string, string> = { school: "School stock", donation: "Donation", unknown: "Origin not recorded" };
/** The borrowing slip: where one copy is on its passage. The current step is marked by a filled marker and the words "now", not colour alone. */
export default function BorrowingSlip({ s, code }: { s: BooksState; code: string }) {
  const p = slipFor(s, code);
  const at = p.steps.indexOf(p.current);
  return <article className="rounded-md border border-rule bg-white p-3" aria-label={`Borrowing slip for copy ${p.code}`}>
    <div className="flex flex-wrap items-baseline gap-x-3 border-b border-dashed border-book pb-1">
      <h4 className="font-serif text-lg font-bold">Copy {p.code}</h4>
      <span className="text-sm">{SRC[p.source]}{p.returned ? " · has been returned before" : ""} · {p.condition}</span>
      {p.learner && <span className="text-sm">→ {p.learner}</span>}</div>
    {p.current === "Unavailable"
      ? <p className="mt-2 text-sm font-bold text-problem">Unavailable: {p.condition}. It cannot be matched.</p>
      : <ol className="mt-2 flex flex-wrap gap-x-1 gap-y-1 text-sm">{p.steps.map((st, i) => <li key={st} aria-current={i === at ? "step" : undefined}
          className={`rounded px-2 py-1 ${i === at ? "bg-book font-bold text-white" : i < at ? "text-approved" : "text-ink/70"}`}>
          <span aria-hidden="true">{i === at ? "● " : i < at ? "✓ " : "○ "}</span>{st}{i === at && <span className="sr-only"> (now)</span>}</li>)}</ol>}
  </article>;
}
