import { useEffect, useRef, useState } from "react";
import { MAX_CHARS, SAMPLE_PASSAGE } from "../lib/constants";
import { LiveProvider, MockProvider } from "../lib/ai";
import { canPublish, changePage, classroomItems, editItem, emptyLesson, flatten, hasReviewedWork, publish, setStatus } from "../lib/lesson";
import { clearLesson, loadLesson, loadNotes, saveLesson, saveNotes } from "../lib/db";
import { Note, summarise } from "../lib/notes";
import { Lesson, LessonItem } from "../lib/schema";
import { pageSegments } from "../lib/source";
import { ORIGIN_TEXT, aiReview, buildRunExport, runFileName } from "../lib/results";

const KIND: Record<string, string> = { mainIdea: "Main idea", term: "Term", simpleExplanation: "Simple explanation", question: "Question", activity: "Activity", challenge: "Challenge", greenLink: "Green Link" };
const FIELD: Record<string, string> = { text: "Text", term: "Term", meaning: "Meaning", example: "Example", question: "Question", answer: "Suggested answer", action: "Action" };

export default function TeachingGuide() {
  const [lesson, setLesson] = useState<Lesson>(emptyLesson());
  const [loaded, setLoaded] = useState(false);
  // The rights tick belongs to the exact text it was given for: any change to the text clears it.
  const [rightsFor, setRightsFor] = useState<string | null>(null);
  const rights = rightsFor !== null && rightsFor === lesson.page;
  const gen = useRef(0); const started = useRef(0); // a reply is current only if gen has not moved since it was requested
  const invalidate = () => { gen.current += 1; setBusy(false); };
  const [check, setCheck] = useState(false);
  const [missed, setMissed] = useState<string[]>([]);
  const [live, setLive] = useState(false);
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [label, setLabel] = useState("");
  const [room, setRoom] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [runNote, setRunNote] = useState(""); const [withText, setWithText] = useState(false);

  useEffect(() => { loadNotes().then(setNotes); }, []);
  useEffect(() => { loadLesson().then(l => { if (l) setLesson(l); setLoaded(true); }); }, []);
  useEffect(() => { if (loaded) saveLesson(lesson); }, [lesson, loaded]);

  const words = lesson.page.split(/(\s+)/);
  const toggle = (w: string) => { const k = w.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase(); if (k) setMissed(m => m.includes(k) ? m.filter(x => x !== k) : [...m, k]); };

  async function generate() {
    if (hasReviewedWork(lesson) && !window.confirm("Generating a new draft will replace the items you have approved, rejected or edited. Continue?")) return;
    setErr(""); setBusy(true);
    const mine = ++gen.current, myStart = ++started.current, sent = lesson.page;
    const r = await (live ? LiveProvider : MockProvider).generate({ page: sent, missedWords: missed, passcode: pass });
    if (mine !== gen.current) { if (myStart === started.current) setErr("The page text changed (or was reset) while the draft was being made, so that draft was discarded. Generate again if you still want one."); return; }
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setLabel(r.label); setLesson(l => ({ ...l, published: false, origin: r.label === "LIVE AI DRAFT" ? "live" : "sample", items: flatten(r.output, sent, `g${Date.now().toString(36)}-`) }));
  }
  const reset = async () => {
    if (hasReviewedWork(lesson) && !window.confirm("Reset clears the page text, every draft item and all approvals. Continue?")) return;
    invalidate(); await clearLesson(); setLesson(emptyLesson()); setMissed([]); setLabel(""); setErr(""); };
  const flags = summarise(notes);
  const canGen = rights && lesson.page.trim().length > 0 && lesson.page.length <= MAX_CHARS && !busy;
  const shown = classroomItems(lesson);
  const selItem = lesson.items.find(i => i.id === sel) ?? null;
  const rv = aiReview(lesson); const reviewed = rv.acceptedUnchanged + rv.acceptedAfterEdit + rv.rejected;

  if (room) return <div className="mx-auto max-w-4xl font-serif text-3xl leading-snug">
    <button className="mb-6 rounded-md border border-book px-4 py-2 font-sans text-base font-bold text-book hover:bg-book-tint print:hidden" onClick={() => setRoom(false)}>Back to editing</button>
    {shown.length === 0 ? <p>No approved items yet.</p> : shown.map(i => <ClassItem key={i.id} i={i} />)}
  </div>;

  return <div className="space-y-5">
    <h1 className="font-serif text-3xl font-bold">Teaching Guide</h1>
    <div className="grid gap-6 lg:grid-cols-2">
    <div className="flex flex-col gap-4">
    <section className={card}>
      <label htmlFor="pg" className="font-bold">Page text</label>
      <textarea id="pg" className="mt-1 min-h-32 w-full rounded-md border border-book bg-white p-2" value={lesson.page} maxLength={MAX_CHARS} onChange={e => { invalidate(); setLesson(changePage(lesson, e.target.value)); setMissed([]); }} />
      <div className="flex flex-wrap items-center gap-2 text-sm"><span>{lesson.page.length}/{MAX_CHARS}</span>
        <button className={btn} onClick={() => { invalidate(); setLesson(changePage(lesson, SAMPLE_PASSAGE)); setMissed([]); }}>Load sample passage</button></div>
      <label className="mt-2 flex min-h-11 items-center gap-2"><input className="h-5 w-5" type="checkbox" checked={rights} onChange={e => setRightsFor(e.target.checked ? lesson.page : null)} />I have the right to use this text</label>
      <label className="flex min-h-11 items-center gap-2"><input className="h-5 w-5" type="checkbox" checked={check} onChange={e => setCheck(e.target.checked)} />Reading check: tap words pupils missed</label>
      {check && <div className="mt-2 rounded-md border border-rule p-2 leading-8" aria-label="Tap words to mark as missed">
        {words.map((w, i) => /\s+/.test(w) || !w ? w : <button key={i} aria-pressed={missed.includes(w.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase())} className={`!min-h-0 rounded px-0.5 underline decoration-dotted ${missed.includes(w.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase()) ? "bg-warn-tint font-bold text-warn" : ""}`} onClick={() => toggle(w)}>{w}</button>)}
        <p className="text-xs">Marked: {missed.join(", ") || "none"}. Only the page text and these words go to the AI: no learner identity or score.</p></div>}
    </section>
    <section className={card}>
      <label className="flex min-h-11 items-center gap-2"><input className="h-5 w-5" type="checkbox" checked={live} onChange={e => setLive(e.target.checked)} />Use live AI (needs server setup and passcode)</label>
      {live && <div className="mt-2"><label htmlFor="pc" className="text-sm">Demo passcode </label><input id="pc" type="password" className="rounded-md border border-book p-1" value={pass} onChange={e => setPass(e.target.value)} /></div>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button className={pri} disabled={!canGen} onClick={generate}>{busy ? "Drafting…" : "Generate draft"}</button>
        <button className={btn} onClick={reset}>Reset</button></div>
      {!rights && <p className="mt-1 text-sm">Tick the rights box to enable generating.</p>}
      {err && <p role="alert" className="mt-2 rounded-md border border-problem bg-problem-tint p-2 font-bold text-problem">{err}</p>}
      {label && <p className={`mt-2 rounded-md p-2 text-lg font-bold ${label.startsWith("PRE") ? "bg-warn-tint text-warn" : "bg-book-tint text-book"}`}>{label}</p>}
    </section>
    {lesson.items.length > 0 && <section className={`${card} lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-auto`} aria-label="Page with source highlight">
      <h2 className="font-serif text-lg font-bold">Page</h2>
      <p className="text-sm">{selItem ? `Highlighted: the source sentence for the selected ${KIND[selItem.kind].toLowerCase()}.` : "Choose “Show source in page” on an item to see where it came from."}{selItem && !selItem.sourceFound && <b className="text-problem"> That quote was not found in the page.</b>}</p>
      <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-8">{pageSegments(lesson.page, selItem?.sourceQuote ?? null).map((s, k) => s.mark ? <mark key={k} className="rounded-sm border-b-4 border-book bg-book-tint px-0.5 text-ink">{s.text}</mark> : <span key={k}>{s.text}</span>)}</p>
    </section>}
    </div>
    <div className="space-y-4">
    {lesson.items.length === 0 ? <section className={card}><h2 className="font-serif text-lg font-bold">Review</h2><p className="mt-1 text-sm">Generated items appear here. Each starts as Draft and nothing reaches a learner until you approve and publish it.</p></section> : <section className="space-y-3">
      <div className="rounded-lg border-2 border-book bg-book-tint p-3" role="status"><p><b>Reviewed {reviewed} of {rv.generated}</b>: {rv.acceptedUnchanged + rv.acceptedAfterEdit} approved, {rv.rejected} rejected, {rv.unreviewed} still draft.</p></div>
      <p className="rounded-md border border-warn bg-warn-tint p-2 text-sm text-warn">Source found does not mean the explanation is correct. Teacher review is required.</p>
      {lesson.items.map(i => <Card key={i.id} item={i} selected={sel === i.id} onSelect={() => setSel(sel === i.id ? null : i.id)} onStatus={s => setLesson(setStatus(lesson, i.id, s))} onEdit={f => setLesson(editItem(lesson, i.id, f))} />)}
      <div className="flex flex-wrap items-center gap-2">
        <button className={pri} disabled={!canPublish(lesson)} onClick={() => setLesson(publish(lesson))}>Publish lesson</button>
        <button className={btn} onClick={() => setRoom(true)}>Classroom view</button>
        <span className="text-sm">{lesson.published ? "Published (approved items only)" : "Not published"}</span></div>
    </section>}
    {lesson.items.length > 0 && <section className={card} aria-label="AI test run">
      <h2 className="font-serif text-lg font-bold">AI test run file</h2>
      {(() => { const c = aiReview(lesson); return <p className="text-sm"><b>{ORIGIN_TEXT[c.origin]}</b> · generated {c.generated}, accepted unchanged {c.acceptedUnchanged}, accepted after edit {c.acceptedAfterEdit}, rejected {c.rejected}, unreviewed {c.unreviewed}, source not found {c.sourceNotFound}</p>; })()}
      <label htmlFor="rn" className="mt-2 block text-sm font-semibold">Factual mistakes you found (your note; do not enter real personal information)</label>
      <textarea id="rn" className="w-full rounded-md border border-book bg-white p-1" value={runNote} onChange={e => setRunNote(e.target.value)} />
      <label className="mt-1 flex items-center gap-2 text-sm"><input type="checkbox" checked={withText} onChange={e => setWithText(e.target.checked)} />Include the page text in the file (off by default)</label>
      <button className={`${btn} mt-2`} onClick={() => {
        const e = buildRunExport(lesson, { note: runNote, includePageText: withText });
        const url = URL.createObjectURL(new Blob([JSON.stringify(e, null, 2)], { type: "application/json" }));
        const a = document.createElement("a"); a.href = url; a.download = runFileName(e); a.click(); URL.revokeObjectURL(url);
      }}>Download run file (JSON)</button>
      <p className="mt-1 text-xs">Counts, your note, the date and the sample/live label. No score is added.</p>
    </section>}
    </div>
    </div>
    <section className={card} aria-label="Learner flags">
      <h2 className="font-serif text-lg font-bold">Learner flags (this device only, no learner identity)</h2>
      {notes.length === 0 ? <p className="text-sm">None yet.</p> : <div className="text-sm">
        <p><b>Saved words:</b> {flags.words.join(", ") || "none"}</p><p><b>"I need help with this":</b> {flags.help.join("; ") || "none"}</p></div>}
      <button className={`${btn} mt-2`} disabled={notes.length === 0} onClick={() => { setNotes([]); saveNotes([]); }}>Clear flags</button>
    </section>
  </div>;
}

const card = "rounded-lg border border-rule bg-white p-4";
const btn = "rounded-md border border-book bg-white px-3 py-2 text-sm font-bold text-book hover:bg-book-tint disabled:border-ink/30 disabled:text-ink/60 disabled:hover:bg-white";
const pri = "rounded-md bg-book px-4 py-2 font-bold text-white hover:bg-ink disabled:bg-ink/50";

function Card({ item, selected, onSelect, onStatus, onEdit }: { item: LessonItem; selected: boolean; onSelect: () => void; onStatus: (s: "draft" | "approved" | "rejected") => void; onEdit: (f: Record<string, string>) => void }) {
  const bad = !item.sourceFound;
  const tone = item.status === "approved" ? "border-approved bg-ok-tint text-approved" : item.status === "rejected" ? "border-problem bg-problem-tint text-problem" : "border-ink text-ink";
  const mark = item.status === "approved" ? "✓ " : item.status === "rejected" ? "✗ " : "○ ";
  return <article className={`rounded-lg border bg-white p-4 ${bad ? "border-problem" : selected ? "border-2 border-book" : "border-rule"}`}>
    <div className="flex flex-wrap items-center gap-2 text-sm"><b className="font-serif text-base">{KIND[item.kind]}</b>
      <span className={`rounded border px-1.5 font-bold ${tone}`}><span aria-hidden="true">{mark}</span>{item.status.toUpperCase()}</span>
      {item.isTest && <span className="rounded border border-ink px-1.5">Test item</span>}
      {item.kind === "greenLink" && <span className="rounded border border-approved bg-ok-tint px-1.5 text-approved">Added connection: teacher must check</span>}
      {item.edited && <span className="rounded border border-ink px-1.5">Edited</span>}
      {bad && <span className="rounded border border-problem bg-problem-tint px-1.5 font-bold text-problem">Source not found</span>}</div>
    {Object.entries(item.fields).map(([k, v]) => <div key={k} className="mt-2"><label className="text-sm font-bold" htmlFor={`${item.id}-${k}`}>{FIELD[k]}</label>
      <textarea id={`${item.id}-${k}`} className="w-full rounded-md border border-book bg-white p-1" value={v} onChange={e => onEdit({ ...item.fields, [k]: e.target.value })} /></div>)}
    <p className="mt-2 text-sm">Source quote: “{item.sourceQuote}”{item.kind === "greenLink" && " (the quote does not prove the added advice)"}</p>
    <div className="mt-2 flex flex-wrap gap-2">
      <button className={pri} disabled={bad || item.status === "approved"} onClick={() => onStatus("approved")}>Approve</button>
      <button className={btn} onClick={() => onStatus("rejected")}>Reject</button>
      <button className={btn} onClick={() => onStatus("draft")}>Back to draft</button>
      <button className={btn} aria-pressed={selected} onClick={onSelect}>Show source in page</button></div>
    {bad && <p className="mt-1 text-sm font-bold text-problem">This item cannot be approved until its quote matches the page.</p>}
  </article>;
}

/** Classroom view: large text, approved items only, no form labels. */
function ClassItem({ i }: { i: LessonItem }) {
  const f = i.fields;
  return <section className="mb-8 border-l-4 border-book pl-5">
    <p className="font-sans text-base font-bold uppercase tracking-wide text-book">{KIND[i.kind]}{i.kind === "greenLink" && " · Added connection: teacher must check"}</p>
    {i.kind === "term" ? <><p className="mt-1 text-4xl font-bold">{f.term}</p><p className="mt-1">{f.meaning}</p><p className="mt-1 text-2xl">Example: {f.example}</p></>
      : i.kind === "question" ? <><p className="mt-1">{f.question}</p><p className="mt-2 text-2xl">Suggested answer: {f.answer}</p></>
      : i.kind === "greenLink" ? <><p className="mt-1">{f.text}</p><p className="mt-2 text-2xl">Think: {f.question}</p><p className="text-2xl">Action: {f.action}</p></>
      : <p className="mt-1">{f.text}</p>}
  </section>;
}
