import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import * as B from "../lib/books";
import { clearBooks, loadBooks, loadLesson, saveBooks } from "../lib/db";
import { Lesson } from "../lib/schema";
import { ORIGIN_TEXT, aiReview, booksResults } from "../lib/results";
import ClassGrid from "../components/ClassGrid";
import BorrowingSlip from "../components/BorrowingSlip";

const TID = "math-1";
const btn = "rounded-md border border-book bg-white px-3 py-2 text-sm font-bold text-book hover:bg-book-tint disabled:border-ink/30 disabled:text-ink/60 disabled:hover:bg-white";
const pri = "rounded-md bg-book px-4 py-2 text-sm font-bold text-white hover:bg-ink disabled:bg-ink/50";
const card = "rounded-lg border border-rule bg-white p-4";
const field = "rounded-md border border-book bg-white px-2 py-1";
const VIEWS = ["Access", "Inventory", "Leak Map", "Results", "Buy-Check Brief"] as const;
type View = (typeof VIEWS)[number];

export default function Books() {
  const [s, setS] = useState<B.BooksState>(B.sampleState());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<View>("Access");
  const [err, setErr] = useState("");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<Record<string, string>>({});
  const [newCond, setNewCond] = useState<B.Condition>("good");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  useEffect(() => { loadBooks().then(x => { if (x) setS(x); setReady(true); }); }, []);
  useEffect(() => { loadLesson().then(setLesson); }, []);
  useEffect(() => { if (ready) saveBooks(s); }, [s, ready]);
  const run = (r: B.Result) => { if (r.ok) { setS(r.state); setErr(""); } else setErr(r.error); };

  const a = B.accessRate(s, TID), needs = B.openNeeds(s, TID), br = B.brief(s, TID), req = B.supportRequest(s, TID), sugg = B.suggest(s, TID);
  const title = s.titles[0], avail = s.copies.filter(B.isMatchable), next = B.nextAction(s, TID);
  const loanLabel: Record<string, string> = { reserved: "Reserved", approved: "Approved", handed: "Handed over (counts)", returned: "Returned", cancelled: "Cancelled", withdrawn: "Withdrawn (no longer counts)" };
  const inv = B.inventoryCounts(s, TID), res = booksResults(s, TID), ai = lesson ? aiReview(lesson) : null;
  const leak = B.leakMap(B.LEAK_SAMPLE), L = B.LEAK_SAMPLE;
  const chart = [{ n: "Stored", v: L.stored }, { n: "Damaged/missing", v: L.lost }, { n: "In use, unchecked", v: L.unchecked }, { n: "In use, not suitable", v: L.notSuitable }, { n: "In use, suitable", v: leak.suitable }];

  return <div className="space-y-5">
    <div className="print:hidden">
      <h1 className="font-serif text-3xl font-bold">Book Manager</h1>
      <p className="text-sm">School staff demo view. {title.title}, {title.edition}. Learner codes only.</p>
      <nav aria-label="Book Manager views" className="mt-3 flex gap-1 overflow-x-auto border-b border-rule pb-2">{VIEWS.map(v =>
        <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`whitespace-nowrap rounded-md px-3 py-2 text-sm ${view === v ? "bg-book font-bold text-white" : "text-book hover:bg-book-tint"}`}>{v}</button>)}</nav>
      {err && <p role="alert" className="mt-3 rounded-md border border-problem bg-problem-tint p-2 font-bold text-problem">{err}</p>}
    </div>

    {view === "Access" && <section aria-label="Book access" className="space-y-4 print:hidden">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-book bg-book-tint p-3" role="status">
        <p className="flex-1 basis-60"><b>Next:</b> {next.text}</p>
        {next.kind === "reserve" && <button className={pri} onClick={() => run(B.suggestAndReserve(s, TID))}>Suggest matches and reserve ({sugg.length})</button>}
        {next.kind === "stock" && <button className={btn} onClick={() => setView("Inventory")}>Open inventory</button>}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className={`${card} lg:col-span-2`}>
          <h2 className="font-serif text-xl font-bold">Access Rate: {B.pct(a.rate)}</h2>
          <p className="text-sm">{a.withAccess} of {a.needing} learners have confirmed access. Open needs: {needs.length}.</p>
          <div className="mt-3"><ClassGrid seats={B.seatStates(s, TID)} /></div>
          <details className="mt-3 text-sm"><summary className="cursor-pointer font-bold text-book">How this is counted</summary>
            <p className="mt-1">Learners with confirmed access to a suitable copy ÷ learners who need the title. Reserving or approving does not change the rate; only a confirmed handover does. Suggestions go school stock first, then returned copies, then accepted donations; open needs are assigned in the order recorded.</p></details>
          <h3 className="mt-3 font-bold">Sibling copies</h3>
          <p className="text-sm">Counts only if confirmed available in class and for homework.</p>
          <ul className="mt-1 flex flex-wrap gap-2">{s.learners.filter(l => l.source === "sibling").map(l => <li key={l.code}><label className="flex min-h-11 items-center gap-2 rounded-md border border-book px-2 text-sm"><input type="checkbox" className="h-5 w-5" checked={l.siblingConfirmed} onChange={e => setS(B.setSiblingConfirmed(s, l.code, e.target.checked))} />{l.code} confirmed</label></li>)}</ul>
        </div>
        <div className={`${card} lg:col-span-3`}>
          <h2 className="font-serif text-xl font-bold">Loans</h2>
          {s.loans.length === 0 ? <p className="mt-1 text-sm">No loans yet. Reserved copies appear here with their borrowing slip.</p> : <ul className="mt-2 space-y-3">{s.loans.map(l => <li key={l.id} className="space-y-2">
            <BorrowingSlip s={s} code={l.copyCode} />
            {(l.reason || l.endReason || l.status === "cancelled" || l.status === "withdrawn") && <p className="text-sm"><b>{l.copyCode} → {l.learnerCode}</b> · {loanLabel[l.status]}{l.reason && <> · reason: {l.reason}</>}{l.endReason && <> · <span className="font-bold text-problem">{l.endReason}</span></>}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={l.status !== "reserved"} onClick={() => run(B.approveLoan(s, l.id))}>Approve loan</button>
              <button className={btn} disabled={l.status !== "approved"} onClick={() => run(B.confirmHandover(s, l.id))}>Confirm handover</button>
              <button className={btn} disabled={l.status !== "handed"} onClick={() => run(B.returnLoan(s, l.id))}>Record return</button></div>
            {(l.status === "reserved" || l.status === "approved") && <details className="text-sm"><summary className="cursor-pointer font-bold text-book">Change match</summary>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <label>Copy <select className={field} value={pick[l.id] ?? ""} onChange={e => setPick({ ...pick, [l.id]: e.target.value })}><option value="">choose</option>{avail.map(c => <option key={c.code}>{c.code}</option>)}</select></label>
                <label>Reason (required) <input className={field} value={reason[l.id] ?? ""} onChange={e => setReason({ ...reason, [l.id]: e.target.value })} /></label>
                <button className={btn} disabled={!pick[l.id]} onClick={() => run(B.changeMatch(s, l.id, { copyCode: pick[l.id] }, reason[l.id] ?? ""))}>Change</button></div></details>}
          </li>)}</ul>}
        </div>
      </div>
    </section>}

    {view === "Inventory" && <section aria-label="School inventory" className="space-y-4 print:hidden">
      <div className={card}>
        <h2 className="font-serif text-xl font-bold">School inventory</h2>
        <p className="mt-1 text-sm">Counts by status: available {inv.available}, reserved {inv.reserved}, handed over {inv.handedOver}, unavailable (damaged or missing) {inv.unavailable}. Total copies: {inv.total}.</p>
        <div className="mt-3 flex flex-wrap items-end gap-2 text-sm"><label>New school copy condition <select className={field} value={newCond} onChange={e => setNewCond(e.target.value as B.Condition)}>{B.CONDITIONS.map(x => <option key={x}>{x}</option>)}</select></label>
          <button className={pri} onClick={() => run(B.addSchoolCopy(s, TID, newCond))}>Add school copy</button></div>
        <p className="mt-2 text-sm">Damaged or missing copies cannot be matched. Setting a reserved or approved copy to damaged or missing cancels that reservation; for a handed-over copy it no longer counts as access. Loan history is kept.</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">{s.copies.map(c => <li key={c.code} className="space-y-2"><BorrowingSlip s={s} code={c.code} />
        <label className="flex flex-wrap items-center gap-2 text-sm">Condition of {c.code} <select className={field} value={c.condition} onChange={e => run(B.setCondition(s, c.code, e.target.value as B.Condition))}>{B.CONDITIONS.map(x => <option key={x}>{x}</option>)}</select></label></li>)}</ul>
      <div className={card}><h3 className="font-serif text-lg font-bold">Pledges (not stock until accepted)</h3>
        {s.offers.map(o => <div key={o.id} className="mt-2 flex flex-wrap items-center gap-2 text-sm">Pledged {o.pledged}, accepted {o.accepted}
          <button className={btn} disabled={o.accepted >= o.pledged} onClick={() => run(B.acceptOffer(s, o.id, 1))}>Accept 1 (creates a copy)</button></div>)}</div>
    </section>}

    {view === "Leak Map" && <section aria-label="Book Leak Map" className={`${card} print:hidden`}>
      <h2 className="font-serif text-xl font-bold">Book Leak Map</h2>
      <p className="mt-1 inline-block rounded-md border border-warn bg-warn-tint px-2 py-1 text-sm font-bold text-warn">Separate fixed sample: 120 school-supplied books. It does not change when you edit the inventory.</p>
      <p className="mt-2">Delivered {L.delivered}: stored {L.stored}, damaged or missing {L.lost}, in use {leak.inUse}. Of those in use: suitable {leak.suitable}, not suitable {L.notSuitable}, unchecked {L.unchecked}.</p>
      <p className="mt-1 font-serif text-2xl font-bold">Useful Book Rate: {B.pct(leak.rate)}</p>
      <p className="text-sm">Formula: in use AND judged suitable ÷ books delivered = {leak.suitable} ÷ {L.delivered}. Unchecked books are not counted as suitable.</p>
      <div className="mt-3 h-64 w-full" role="img" aria-label="Bar chart of book counts"><ResponsiveContainer><BarChart data={chart} margin={{ left: -15 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="n" tick={{ fontSize: 11 }} interval={0} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="v" fill="#1F4E8C" /></BarChart></ResponsiveContainer></div>
    </section>}

    {view === "Results" && <section aria-label="Results summary" className={`${card} print:hidden`}>
      <h2 className="font-serif text-xl font-bold">Results summary</h2>
      <p className="text-sm">Counted from actions recorded in this browser only. No score and no impact is claimed.</p>
      <h3 className="mt-3 font-bold">Book access (Mathematics sample)</h3>
      <ul className="list-disc pl-5 text-sm">
        <li>Confirmed handovers: {res.handovers.total} (school stock {res.handovers.school}, donations {res.handovers.donation}, origin not recorded {res.handovers.unknown})</li>
        <li>Open gap after available and reserved copies: {res.openGap} (learners with no confirmed access: {res.openNeeds})</li>
        <li>Returned copies lent again: {res.lentAgain}</li>
        <li>Reservations cancelled because a copy became damaged or missing: {res.cancelled}; handed-over copies withdrawn for the same reason: {res.withdrawn}</li></ul>
      <h3 className="mt-3 font-bold">AI review (Teaching Guide draft)</h3>
      {!ai || ai.generated === 0 ? <p className="text-sm">No AI draft has been generated on this device yet.</p> : <>
        <p className={`mt-1 inline-block rounded-md px-2 py-1 font-bold ${ai.origin === "live" ? "bg-book-tint text-book" : ai.origin === "sample" ? "bg-warn-tint text-warn" : "border border-ink"}`}>{ORIGIN_TEXT[ai.origin]}</p>
        <ul className="list-disc pl-5 text-sm">
          <li>Generated: {ai.generated}</li><li>Accepted unchanged: {ai.acceptedUnchanged}</li><li>Accepted after edit: {ai.acceptedAfterEdit}</li><li>Rejected: {ai.rejected}</li><li>Unreviewed: {ai.unreviewed}</li>
          <li>Source not found: {ai.sourceNotFound} (these cannot be accepted; also counted above in rejected or unreviewed)</li><li>Items edited at any point: {ai.edited}</li></ul>
        <p className="text-sm">Sample and live results are never added together: this shows the one current draft only. A teacher can download a file for each test run from the Teaching Guide.</p></>}
    </section>}

    {view === "Buy-Check Brief" && <div className="space-y-4">
      <section aria-label="Buy-Check Brief" className={card}>
        <h2 className="font-serif text-xl font-bold">Buy-Check Brief: {title.title}, {title.edition}</h2>
        <p className="text-xs">SAMPLE DATA: fictional records.</p>
        <table className="mt-2 w-full text-sm"><tbody>
          {[["Need (learners who need the title)", br.need], ["Confirmed access", `${br.access} (${B.pct(br.rate)})`], ["Available suitable copies", br.available], ["Reserved copies", br.reserved], ["Pledges (not counted)", br.pledges], ["Open gap after available and reserved copies", br.gap]].map(([k, v]) => <tr key={String(k)} className="border-t border-rule"><td className="py-1 pr-2">{k}</td><td className="py-1 font-bold">{v}</td></tr>)}</tbody></table>
        <h3 className="mt-3 font-bold">Check before buying</h3>
        <ul className="list-disc pl-5 text-sm"><li>Are any sibling copies confirmable for class and homework?</li><li>Are there copies stored, damaged but repairable, or on loan that could return?</li><li>Have pledged copies been checked and accepted? Pledges are not stock.</li><li>Is the edition the same as the one taught?</li><li>Has the gap been confirmed by a spot count?</li></ul>
        <p className="mt-2 text-sm">This brief gives information. People make the decision.</p>
        <button className={`${btn} mt-3 print:hidden`} onClick={() => window.print()}>Print / Save as PDF</button>
      </section>
      <section aria-label="Support request" className={`${card} print:hidden`}>
        <h2 className="font-serif text-lg font-bold">Support request (no learner information)</h2>
        <p>Title: {req.title} · Edition: {req.edition} · Quantity needed: {req.quantity}</p>
      </section>
    </div>}

    <button className={`${btn} print:hidden`} onClick={async () => { if (!window.confirm("Reset the Book Manager sample data? Loans and inventory changes will be lost.")) return; await clearBooks(); setS(B.sampleState()); setErr(""); setReason({}); setPick({}); }}>Reset sample data</button>
  </div>;
}
