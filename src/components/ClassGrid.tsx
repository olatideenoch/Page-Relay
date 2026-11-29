import { Seat } from "../lib/books";

/** The class grid: one seat per learner. Filled = confirmed copy (counts). Reserved = dashed, does not count. Open = empty. State is shown by shape and text, never by colour alone. Derived from real app state. */
export default function ClassGrid({ seats, compact = false }: { seats: Seat[]; compact?: boolean }) {
  const n = (k: Seat["state"]) => seats.filter(s => s.state === k).length;
  return <figure aria-label="Class grid">
    <ul className={`grid gap-1.5 ${compact ? "grid-cols-10" : "grid-cols-6 sm:grid-cols-10"}`}>
      {seats.map(s => <li key={s.code} aria-label={s.label} title={s.label} data-state={s.state}
        className={`seat flex ${compact ? "h-7" : "h-12"} flex-col items-center justify-center rounded-md text-[11px] leading-tight ${
          s.state === "filled" ? "bg-approved font-bold text-white" : s.state === "reserved" ? "border-2 border-dashed border-warn bg-warn-tint font-bold text-warn" : "border-2 border-ink bg-white text-ink"}`}>
        <span aria-hidden="true">{s.state === "filled" ? "✓" : s.state === "reserved" ? "R" : ""}</span>
        {!compact && <span>{s.code.replace("P-", "")}</span>}</li>)}
    </ul>
    <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      <span><b className="text-approved">✓ {n("filled")}</b> has a copy</span>
      <span><b className="text-warn">R {n("reserved")}</b> reserved, not counted</span>
      <span><b>□ {n("open")}</b> open</span></figcaption>
  </figure>;
}
