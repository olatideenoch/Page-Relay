import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import * as B from "../lib/books";
import { clearBooks, loadBooks, saveBooks } from "../lib/db";

const TID = "math-1";
const btn = "rounded border px-3 py-2 text-sm disabled:opacity-50";
const pri = "rounded bg-emerald-800 px-3 py-2 text-sm text-white disabled:opacity-50";

export default function Books() {
  const [s, setS] = useState<B.BooksState>(B.sampleState());
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState("");
  const [reason, setReason] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<Record<string, string>>({});
  useEffect(() => { loadBooks().then(x => { if (x) setS(x); setReady(true); }); }, []);
  useEffect(() => { if (ready) saveBooks(s); }, [s, ready]);
  const run = (r: B.Result) => { if (r.ok) { setS(r.state); setErr(""); } else setErr(r.error); };

  const leak = B.leakMap(B.LEAK_SAMPLE), L = B.LEAK_SAMPLE;
  const chart = [{ n: "Stored", v: L.stored }, { n: "Damaged/missing", v: L.lost }, { n: "In use, unchecked", v: L.unchecked }, { n: "In use, not suitable", v: L.notSuitable }, { n: "In use, suitable", v: leak.suitable }];
  const a = B.accessRate(s, TID), needs = B.openNeeds(s, TID), br = B.brief(s, TID), req = B.supportRequest(s, TID), sugg = B.suggest(s, TID);
  const title = s.titles[0], avail = s.copies.filter(B.isMatchable);
  const loanLabel: Record<string, string> = { reserved: "Reserved", approved: "Approved", handed: "Handed over (counts)", returned: "Returned" };

  return <div className="space-y-4">
    <h1 className="text-2xl font-bold print:hidden">Book Manager <span className="text-base font-normal">(school staff view, demo, not real security)</span></h1>
    <p className="rounded border border-amber-700 bg-amber-50 p-2 text-sm print:hidden">SAMPLE DATA: fictional records. Learner codes only. The two datasets below are separate.</p>
    {err && <p role="alert" className="font-semibold text-red-800 print:hidden">{err}</p>}

    <section className="rounded border bg-white p-3 print:hidden" aria-label="Book Leak Map">
      <h2 className="text-lg font-semibold">A. Book Leak Map <span className="text-sm font-normal">(sample: 120 school-supplied books)</span></h2>
      <p className="mt-1">Delivered {L.delivered}: stored {L.stored}, damaged or missing {L.lost}, in use {leak.inUse}. Of those in use: suitable {leak.suitable}, not suitable {L.notSuitable}, unchecked {L.unchecked}.</p>
      <p className="mt-1 text-xl font-bold">Useful Book Rate: {B.pct(leak.rate)}</p>
      <p className="text-sm">Formula: in use AND judged suitable ÷ books delivered = {leak.suitable} ÷ {L.delivered}. Unchecked books are not counted as suitable.</p>
      <div className="mt-2 h-56 w-full" role="img" aria-label="Bar chart of book counts"><ResponsiveContainer><BarChart data={chart} margin={{ left: -15 }}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="n" tick={{ fontSize: 10 }} interval={0} /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="v" fill="#047857" /></BarChart></ResponsiveContainer></div>
    </section>

    <section className="rounded border bg-white p-3 print:hidden" aria-label="Book access">
      <h2 className="text-lg font-semibold">B. Book access: {title.title}, {title.edition}</h2>
      <p className="mt-1 text-xl font-bold">Access Rate: {B.pct(a.rate)} <span className="text-base font-normal">({a.withAccess} of {a.needing})</span></p>
      <p className="text-sm">Formula: learners with confirmed access to a suitable copy ÷ learners who need the title. Reserving or approving does not change the rate; only a confirmed handover does. Open needs: {needs.length}.</p>
      <h3 className="mt-3 font-semibold">Sibling copies</h3>
      <p className="text-sm">Counts only if confirmed available in class and for homework.</p>
      <ul className="flex flex-wrap gap-2">{s.learners.filter(l => l.source === "sibling").map(l => <li key={l.code}><label className="flex items-center gap-1 rounded border px-2 py-1 text-sm"><input type="checkbox" checked={l.siblingConfirmed} onChange={e => setS(B.setSiblingConfirmed(s, l.code, e.target.checked))} />{l.code} confirmed</label></li>)}</ul>
      <h3 className="mt-3 font-semibold">Needs a copy</h3>
      <p className="text-sm">{needs.map(l => l.code).join(", ") || "None"}</p>
      <h3 className="mt-3 font-semibold">Extra copies</h3>
      <ul className="text-sm">{s.copies.map(c => <li key={c.code}>{c.code}: {c.supplySource === "unknown" ? "origin not recorded" : c.supplySource}{c.returned ? " (has been returned)" : ""}, {c.condition}, {c.status}</li>)}</ul>
      <h3 className="mt-3 font-semibold">Pledges (not stock until accepted)</h3>
      {s.offers.map(o => <div key={o.id} className="flex flex-wrap items-center gap-2 text-sm">Pledged {o.pledged}, accepted {o.accepted}
        <button className={btn} disabled={o.accepted >= o.pledged} onClick={() => run(B.acceptOffer(s, o.id, 1))}>Accept 1 (creates a copy)</button></div>)}
      <div className="mt-3 flex flex-wrap gap-2"><button className={pri} disabled={sugg.length === 0} onClick={() => run(B.suggestAndReserve(s, TID))}>Suggest matches and reserve ({sugg.length})</button></div>
      <p className="text-sm">Order: school stock, returned copies, accepted donations. Open needs are assigned in the order recorded.</p>

      <h3 className="mt-3 font-semibold">Loans</h3>
      {s.loans.length === 0 ? <p className="text-sm">No loans yet.</p> : <ul className="space-y-2">{s.loans.map(l => <li key={l.id} className="rounded border p-2 text-sm">
        <b>{l.copyCode}</b> → {l.learnerCode} · <b>{loanLabel[l.status]}</b>{l.reason && <> · reason: {l.reason}</>}
        <div className="mt-1 flex flex-wrap gap-2">
          <button className={btn} disabled={l.status !== "reserved"} onClick={() => run(B.approveLoan(s, l.id))}>Approve loan</button>
          <button className={btn} disabled={l.status !== "approved"} onClick={() => run(B.confirmHandover(s, l.id))}>Confirm handover</button>
          <button className={btn} disabled={l.status !== "handed"} onClick={() => run(B.returnLoan(s, l.id))}>Record return</button></div>
        {(l.status === "reserved" || l.status === "approved") && <details className="mt-1"><summary className="cursor-pointer">Change match</summary>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <label>Copy <select className="rounded border p-1" value={pick[l.id] ?? ""} onChange={e => setPick({ ...pick, [l.id]: e.target.value })}><option value="">choose</option>{avail.map(c => <option key={c.code}>{c.code}</option>)}</select></label>
            <label>Reason (required) <input className="rounded border p-1" value={reason[l.id] ?? ""} onChange={e => setReason({ ...reason, [l.id]: e.target.value })} /></label>
            <button className={btn} disabled={!pick[l.id]} onClick={() => run(B.changeMatch(s, l.id, { copyCode: pick[l.id] }, reason[l.id] ?? ""))}>Change</button></div></details>}
      </li>)}</ul>}
    </section>

    <section className="rounded border bg-white p-3 print:hidden" aria-label="Support request">
      <h2 className="text-lg font-semibold">Support request (no learner information)</h2>
      <p>Title: {req.title} · Edition: {req.edition} · Quantity needed: {req.quantity}</p>
    </section>

    <section className="rounded border bg-white p-3" aria-label="Buy-Check Brief">
      <h2 className="text-lg font-semibold">C. Buy-Check Brief: {title.title}, {title.edition}</h2>
      <p className="text-xs">SAMPLE DATA: fictional records.</p>
      <table className="mt-2 w-full text-sm"><tbody>
        {[["Need (learners who need the title)", br.need], ["Confirmed access", `${br.access} (${B.pct(br.rate)})`], ["Available suitable copies", br.available], ["Reserved copies", br.reserved], ["Pledges (not counted)", br.pledges], ["Open gap after available and reserved copies", br.gap]].map(([k, v]) => <tr key={String(k)} className="border-t"><td className="py-1 pr-2">{k}</td><td className="py-1 font-semibold">{v}</td></tr>)}</tbody></table>
      <h3 className="mt-2 font-semibold">Check before buying</h3>
      <ul className="list-disc pl-5 text-sm"><li>Are any sibling copies confirmable for class and homework?</li><li>Are there copies stored, damaged but repairable, or on loan that could return?</li><li>Have pledged copies been checked and accepted? Pledges are not stock.</li><li>Is the edition the same as the one taught?</li><li>Has the gap been confirmed by a spot count?</li></ul>
      <p className="mt-2 text-sm">This brief gives information. People make the decision.</p>
      <button className={`${btn} mt-2 print:hidden`} onClick={() => window.print()}>Print / Save as PDF</button>
    </section>

    <button className={`${btn} print:hidden`} onClick={async () => { await clearBooks(); setS(B.sampleState()); setErr(""); setReason({}); setPick({}); }}>Reset sample data</button>
  </div>;
}
