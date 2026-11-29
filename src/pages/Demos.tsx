import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ALL_TABS, DemoTab, canReview, tabsFor } from "../lib/roles";
import { useRole } from "../lib/RoleContext";
import * as D from "../lib/demos";
import { clearDemos, loadDemos, saveDemos } from "../lib/db";

const btn = "rounded-md border border-book bg-white px-3 py-2 text-sm font-bold text-book hover:bg-book-tint disabled:border-ink/30 disabled:text-ink/60 disabled:hover:bg-white";
const pri = "rounded-md bg-book px-3 py-2 text-sm font-bold text-white hover:bg-ink disabled:bg-ink/50";
const today = new Date().toISOString().slice(0, 10);

export default function Demos() {
  const [s, setS] = useState<D.DemosState>(D.sampleDemos());
  const [ready, setReady] = useState(false);
  const { role } = useRole(); const [sp] = useSearchParams();
  const tabs = tabsFor(role); const want = sp.get("tab") as DemoTab | null;
  const [sel, setSel] = useState<DemoTab>(want && ALL_TABS.includes(want) ? want : "Commons");
  const tab = tabs.includes(sel) ? sel : tabs[0];
  const can = canReview(role, tab); // demo behaviour, NOT security
  const [err, setErr] = useState("");
  useEffect(() => { loadDemos().then(x => { if (x) setS(x); setReady(true); }); }, []);
  useEffect(() => { if (ready) saveDemos(s); }, [s, ready]);
  const apply = <T,>(r: D.R<T>, fn: (v: T) => D.DemosState) => { if (r.ok) { setS(fn(r.value)); setErr(""); } else setErr(r.error); };

  return <div className="mx-auto max-w-4xl space-y-4">
    <h1 className="font-serif text-3xl font-bold">Demo screens</h1>
    <p className="rounded-md border border-warn bg-warn-tint p-2 text-sm font-bold text-warn">DEMO: fictional records. Nothing here is real, private or access-controlled.</p>
    <nav className="flex flex-wrap gap-2 border-b border-rule pb-3" aria-label="Demo screens">{tabs.map(t => <button key={t} aria-pressed={tab === t} className={`${btn} ${tab === t ? "!bg-book !text-white" : ""}`} onClick={() => { setSel(t); setErr(""); }}>{t}</button>)}</nav>
    {err && <p role="alert" className="font-bold text-problem">{err}</p>}
    {tab === "Commons" && <Commons s={s} setS={setS} apply={apply} can={can} />}
    {tab === "Pass-It-On" && <Pass s={s} apply={apply} can={can} />}
    {tab === "Edition Bridge" && <Bridge s={s} apply={apply} can={can} />}
    {tab === "Notices" && <Notices s={s} apply={apply} can={can} />}
    {tab === "Bookshop Desk" && <Shop s={s} apply={apply} can={can} />}
    <button className={btn} onClick={async () => { await clearDemos(); setS(D.sampleDemos()); setErr(""); }}>Reset demo data</button>
  </div>;
}
type P = { s: D.DemosState; apply: <T>(r: D.R<T>, fn: (v: T) => D.DemosState) => void; can: boolean };
const ReadOnly = ({ what }: { what: string }) => <p role="note" className="rounded-md border border-rule bg-book-tint p-2 text-sm">Read-only in this demo view: {what} are shown in the School staff view.</p>;

function Commons({ s, setS, apply, can }: P & { setS: (x: D.DemosState) => void }) {
  const [q, setQ] = useState(""); const [lvl, setLvl] = useState("All");
  const [lic, setLic] = useState<Record<string, string>>({}); const [dt, setDt] = useState<Record<string, string>>({});
  const levels = ["All", ...Array.from(new Set(s.resources.map(r => r.level)))];
  const list = D.visibleResources(s.resources, q, lvl);
  const upd = (r: D.Resource) => ({ ...s, resources: s.resources.map(x => (x.id === r.id ? r : x)) });
  return <div className="space-y-3">
    <p className="text-xs font-semibold">DEMO: fictional records. No uploads, no messaging, no public profiles. Listing a link does not imply any partnership.</p>
    <div className="flex flex-wrap gap-2"><label>Search <input className="rounded-md border border-book bg-white px-2 py-1" value={q} onChange={e => setQ(e.target.value)} /></label>
      <label>Level <select className="rounded-md border border-book bg-white px-2 py-1" value={lvl} onChange={e => setLvl(e.target.value)}>{levels.map(l => <option key={l}>{l}</option>)}</select></label></div>
    {list.length === 0 ? <p>No published resources match.</p> : list.map(r => <article key={r.id} className="rounded-lg border border-rule bg-white p-4 text-sm">
      <h3 className="font-serif text-lg font-bold">{r.title}</h3><p>Level: {r.level} · Edition: {r.edition} · Author: {r.author}</p>
      <p>Licence: {r.licence ?? r.permission ?? "needs human check"} · Date checked: {r.dateChecked ?? "not recorded"}</p>
      <p>Source: {r.sourceLink ? <a className="font-bold text-book underline" href={r.sourceLink} target="_blank" rel="noopener noreferrer">{r.sourceLink}</a> : "No link (fictional)"}</p>
      <button className={`${btn} mt-1`} onClick={() => setS({ ...s, resources: D.hideItem(s.resources, r.id) })}>Report (hide pending review)</button></article>)}
    {!can ? <ReadOnly what="licence, publish and restore controls" /> : <section className="rounded-lg border border-rule bg-white p-4 text-sm"><h3 className="font-serif text-lg font-bold">Staff: unpublished or hidden items</h3>
      {s.resources.filter(r => !r.published || r.hidden).map(r => <div key={r.id} className="mt-2 border-t pt-2"><b>{r.title}</b> · {r.hidden ? "Hidden pending review" : "Unpublished"}
        {!D.hasRights(r) && <p className="font-semibold">Licence: needs human check</p>}
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {r.hidden && <button className={btn} onClick={() => setS({ ...s, resources: D.hideItem(s.resources, r.id, false) })}>Restore</button>}
          {!r.published && <>
            <label>Licence <input className="rounded-md border border-book bg-white px-2 py-1" value={lic[r.id] ?? ""} onChange={e => setLic({ ...lic, [r.id]: e.target.value })} /></label>
            <label>Date checked <input type="date" className="rounded-md border border-book bg-white px-2 py-1" value={dt[r.id] ?? ""} onChange={e => setDt({ ...dt, [r.id]: e.target.value })} /></label>
            <button className={btn} onClick={() => apply(D.recordLicence(r, lic[r.id] ?? "", dt[r.id] ?? ""), upd)}>Record</button>
            <button className={pri} onClick={() => apply(D.publishResource(r), upd)}>Publish</button></>}</div></div>)}</section>}
    <section className="rounded-lg border border-rule bg-white p-4 text-sm"><h3 className="font-serif text-lg font-bold">Books that helped me, and a moderated question (fictional)</h3>
      {s.mods.filter(m => !m.hidden).map(m => <div key={m.id} className="mt-2"><p>{m.text}</p>{m.answer && <p className="text-ink">Moderated answer: {m.answer}</p>}
        <button className={btn} onClick={() => setS({ ...s, mods: D.hideItem(s.mods, m.id) })}>Report</button></div>)}
      {can && s.mods.some(m => m.hidden) && <button className={`${btn} mt-2`} onClick={() => setS({ ...s, mods: s.mods.map(m => ({ ...m, hidden: false })) })}>Restore hidden items</button>}</section>
  </div>;
}

function Pass({ s, apply, can }: P) {
  const [cond, setCond] = useState<Record<string, "usable" | "damaged">>({});
  const upd = (o: D.PassOffer) => ({ ...s, offers: s.offers.map(x => (x.id === o.id ? o : x)) });
  const avail = D.availableFromOffers(s.offers);
  return <div className="space-y-3"><p className="text-xs font-semibold">DEMO: fictional records.</p>
    <p className="text-sm">Offered → Checked → Accepted → Received. Only a Received, usable copy becomes available.</p>
    {!can && <ReadOnly what="the controls that move an offer along" />}
    {s.offers.map(o => { const gv = D.giverView(o); return <article key={o.id} className="rounded-lg border border-rule bg-white p-4 text-sm">
      <h3 className="font-serif text-lg font-bold">{o.title}</h3>
      <p><b>Giver view:</b> {o.giver}: status {gv.status}. The giver never sees who receives it.</p>
      <p><b>School staff view:</b> receiver {o.receiver} · condition {o.condition ?? "not checked"}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {can && o.status === "Offered" && <label>Condition <select className="rounded-md border border-book bg-white px-2 py-1" value={cond[o.id] ?? ""} onChange={e => setCond({ ...cond, [o.id]: e.target.value as "usable" | "damaged" })}><option value="">choose</option><option>usable</option><option>damaged</option></select></label>}
        <button className={pri} disabled={!can || o.status === "Received"} onClick={() => apply(D.advanceOffer(o, cond[o.id]), upd)}>{o.status === "Received" ? "Received" : `Move to ${D.STEPS[D.STEPS.indexOf(o.status) + 1]}`}</button></div></article>; })}
    <p className="rounded-lg border border-rule bg-white p-4 text-sm"><b>Copies made available:</b> {avail.length ? avail.map(o => o.title).join("; ") : "none yet"}</p></div>;
}

function Bridge({ s, apply, can }: P) {
  const [f, setF] = useState<Record<string, { decision: D.Decision; reviewer: string; courseUse: string; date: string; source: string }>>({});
  const get = (id: string) => f[id] ?? { decision: "Do not use" as D.Decision, reviewer: "", courseUse: "", date: "", source: "" };
  const set = (id: string, p: object) => setF({ ...f, [id]: { ...get(id), ...p } });
  return <div className="space-y-3"><p className="text-xs font-semibold">DEMO: fictional records. Two fictional chapter lists.</p>
    <p className="rounded-md border border-problem bg-problem-tint p-2 text-sm font-bold text-problem">Matching headings do not show matching content. Do not use this for patient care, drug doses or treatment decisions.</p>
    {s.pairs.map(p => { const g = get(p.id); return <article key={p.id} className="rounded-lg border border-rule bg-white p-4 text-sm">
      <p><b>Old:</b> {p.oldHeading} · <b>New:</b> {p.newHeading}</p>
      <p className="font-semibold">Status: {p.review.status}{p.review.reviewer && ` · reviewer ${p.review.reviewer} · course ${p.review.courseUse} · ${p.review.date}`}{p.review.source && ` · source: ${p.review.source}`}</p>
      {can && <div className="mt-1 flex flex-wrap items-center gap-2">
        <label>Decision <select className="rounded-md border border-book bg-white px-2 py-1" value={g.decision} onChange={e => set(p.id, { decision: e.target.value })}><option>Approved for this course use</option><option>Use with current material</option><option>Do not use</option></select></label>
        <label>Reviewer <input className="rounded-md border border-book bg-white px-2 py-1" value={g.reviewer} onChange={e => set(p.id, { reviewer: e.target.value })} /></label>
        <label>Course use <input className="rounded-md border border-book bg-white px-2 py-1" value={g.courseUse} onChange={e => set(p.id, { courseUse: e.target.value })} /></label>
        <label>Date <input type="date" className="rounded-md border border-book bg-white px-2 py-1" value={g.date} onChange={e => set(p.id, { date: e.target.value })} /></label>
        {g.decision === "Use with current material" && <label>Source <input className="rounded-md border border-book bg-white px-2 py-1" value={g.source} onChange={e => set(p.id, { source: e.target.value })} /></label>}
        <button className={pri} onClick={() => apply(D.reviewPair(p, g.decision, g), v => ({ ...s, pairs: s.pairs.map(x => (x.id === v.id ? v : x)) }))}>Save review</button></div>}</article>; })}</div>;
}

function Notices({ s, apply, can }: P) {
  const upd = (n: D.Notice) => ({ ...s, notices: s.notices.map(x => (x.id === n.id ? n : x)) });
  return <div className="space-y-3"><p className="text-xs font-semibold">DEMO: fictional records. No real organisation names.</p>
    {s.notices.map(n => <article key={n.id} className="rounded-lg border border-rule bg-white p-4 text-sm">
      <h3 className="font-serif text-lg font-bold">{n.publisher} {n.verified ? "(verified, demo)" : "(NOT verified)"}</h3>
      <p>Source: {n.source} · Eligibility: {n.eligibility} · Quantity: {n.quantity} · Place: {n.place}</p>
      <p>Dates: {n.start} to {n.end} · Status: <b>{n.status}</b>{D.isExpired(n, today) && <span className="ml-2 rounded border border-ink bg-rule px-1.5 font-bold">EXPIRED</span>}</p>
      {can && <div className="mt-1 flex flex-wrap items-center gap-2">
        <label>Set status <select className="rounded-md border border-book bg-white px-2 py-1" value={n.status} onChange={e => apply(D.setNoticeStatus(n, e.target.value as D.NoticeStatus), upd)}>{D.NOTICE_STATUS.map(x => <option key={x}>{x}</option>)}</select></label>
        <button className={btn} onClick={() => apply({ ok: true, value: { ...n, verified: !n.verified, status: n.verified && n.status === "Confirmed" ? "Announced" : n.status } as D.Notice }, upd)}>{n.verified ? "Remove verification" : "Verify publisher (demo reviewer)"}</button></div>}</article>)}</div>;
}

function Shop({ s, apply, can }: P) {
  const [staff, setStaff] = useState(""); const [flt, setFlt] = useState<"all" | "pnc" | "owing">("all");
  const list = flt === "pnc" ? D.paidNotCollected(s.orders) : flt === "owing" ? D.collectedOwing(s.orders) : s.orders;
  const upd = (o: D.Order) => ({ ...s, orders: s.orders.map(x => (x.id === o.id ? o : x)) });
  return <div className="space-y-3"><p className="text-xs font-semibold">DEMO: fictional records. Records status only. No payment is processed or verified.</p>
    <div className="flex flex-wrap items-center gap-2"><label>Staff code (confirms each change) <input className="rounded-md border border-book bg-white px-2 py-1" disabled={!can} value={staff} onChange={e => setStaff(e.target.value)} placeholder="e.g. S-01" /></label>
      <button aria-pressed={flt === "all"} className={btn} onClick={() => setFlt("all")}>All</button><button aria-pressed={flt === "pnc"} className={btn} onClick={() => setFlt("pnc")}>Paid but not collected</button><button aria-pressed={flt === "owing"} className={btn} onClick={() => setFlt("owing")}>Collected with money owing</button></div>
    {list.length === 0 ? <p>No orders match this filter.</p> : list.map(o => <article key={o.id} className="rounded-lg border border-rule bg-white p-4 text-sm">
      <p><b>{o.id}</b> · customer {o.customer} · {o.item}</p><p>Payment: <b>{o.payment}</b> · Collection: <b>{o.collection}</b></p>
      <div className="mt-1 flex flex-wrap gap-2">
        <label>Payment <select className="rounded-md border border-book bg-white px-2 py-1" disabled={!can} value={o.payment} onChange={e => apply(D.changeOrder(o, "payment", e.target.value, staff), upd)}>{D.PAY.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>Collection <select className="rounded-md border border-book bg-white px-2 py-1" disabled={!can} value={o.collection} onChange={e => apply(D.changeOrder(o, "collection", e.target.value, staff), upd)}>{D.COLLECT.map(x => <option key={x}>{x}</option>)}</select></label></div>
      <details className="mt-1"><summary className="cursor-pointer">Change history ({o.history.length})</summary>
        <ul className="list-disc pl-5">{o.history.map((h, i) => <li key={i}>{h.by}: {h.field} {h.from} → {h.to}</li>)}</ul></details></article>)}</div>;
}
