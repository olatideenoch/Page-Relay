import { useEffect, useRef, useState } from "react";
import { MAX_CHARS, SAMPLE_PASSAGE } from "../lib/constants";
import { LiveProvider, MockProvider } from "../lib/ai";
import { canPublish, changePage, classroomItems, editItem, emptyLesson, flatten, hasReviewedWork, publish, setStatus } from "../lib/lesson";
import { clearLesson, loadLesson, loadNotes, saveLesson, saveNotes } from "../lib/db";
import { Note, summarise } from "../lib/notes";
import { Lesson, LessonItem } from "../lib/schema";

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
    setLabel(r.label); setLesson(l => ({ ...l, published: false, items: flatten(r.output, sent, `g${Date.now().toString(36)}-`) }));
  }
  const reset = async () => {
    if (hasReviewedWork(lesson) && !window.confirm("Reset clears the page text, every draft item and all approvals. Continue?")) return;
    invalidate(); await clearLesson(); setLesson(emptyLesson()); setMissed([]); setLabel(""); setErr(""); };
  const flags = summarise(notes);
  const canGen = rights && lesson.page.trim().length > 0 && lesson.page.length <= MAX_CHARS && !busy;
  const shown = classroomItems(lesson);

  if (room) return <div className="text-2xl leading-relaxed">
    <button className="mb-4 rounded border px-3 py-2 text-base" onClick={() => setRoom(false)}>Back to editing</button>
    {shown.length === 0 ? <p>No approved items yet.</p> : shown.map(i => <section key={i.id} className="mb-6 rounded border bg-white p-4">
      <div className="text-base text-stone-600">{KIND[i.kind]}{i.kind === "greenLink" && " · Added connection: teacher must check"}</div>
      {Object.entries(i.fields).map(([k, v]) => <p key={k}><b>{FIELD[k]}:</b> {v}</p>)}</section>)}
  </div>;

  return <div className="space-y-4">
    <h1 className="text-2xl font-bold">Teaching Guide</h1>
    <section className="rounded border bg-white p-3">
      <label htmlFor="pg" className="font-semibold">Page text</label>
      <textarea id="pg" className="mt-1 min-h-32 w-full rounded border p-2" value={lesson.page} maxLength={MAX_CHARS} onChange={e => { invalidate(); setLesson(changePage(lesson, e.target.value)); setMissed([]); }} />
      <div className="flex flex-wrap items-center gap-2 text-sm"><span>{lesson.page.length}/{MAX_CHARS}</span>
        <button className="rounded border px-3 py-2" onClick={() => { invalidate(); setLesson(changePage(lesson, SAMPLE_PASSAGE)); setMissed([]); }}>Load sample passage</button></div>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={rights} onChange={e => setRightsFor(e.target.checked ? lesson.page : null)} />I have the right to use this text</label>
      <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={check} onChange={e => setCheck(e.target.checked)} />Reading check: tap words pupils missed</label>
      {check && <div className="mt-2 rounded border p-2 leading-8" aria-label="Tap words to mark as missed">
        {words.map((w, i) => /\s+/.test(w) || !w ? w : <button key={i} aria-pressed={missed.includes(w.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase())} className={`rounded px-0.5 underline decoration-dotted ${missed.includes(w.replace(/[^\p{L}\p{N}'-]/gu, "").toLowerCase()) ? "bg-amber-200 font-bold" : ""}`} onClick={() => toggle(w)}>{w}</button>)}
        <p className="text-xs text-stone-700">Marked: {missed.join(", ") || "none"}. Only the page text and these words go to the AI: no learner identity or score.</p></div>}
    </section>
    <section className="rounded border bg-white p-3">
      <label className="flex items-center gap-2"><input type="checkbox" checked={live} onChange={e => setLive(e.target.checked)} />Use live AI (needs server setup and passcode)</label>
      {live && <div className="mt-2"><label htmlFor="pc" className="text-sm">Demo passcode </label><input id="pc" type="password" className="rounded border p-1" value={pass} onChange={e => setPass(e.target.value)} /></div>}
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="rounded bg-emerald-800 px-4 py-2 text-white disabled:opacity-50" disabled={!canGen} onClick={generate}>{busy ? "Drafting…" : "Generate draft"}</button>
        <button className="rounded border px-4 py-2" onClick={reset}>Reset</button></div>
      {!rights && <p className="mt-1 text-sm">Tick the rights box to enable generating.</p>}
      {err && <p role="alert" className="mt-2 font-semibold text-red-800">{err}</p>}
      {label && <p className={`mt-2 rounded p-2 text-lg font-bold ${label.startsWith("PRE") ? "bg-amber-200" : "bg-sky-200"}`}>{label}</p>}
    </section>
    {lesson.items.length > 0 && <section className="space-y-3">
      <p className="rounded border border-amber-700 bg-amber-50 p-2 text-sm">Source found does not mean the explanation is correct. Teacher review is required.</p>
      {lesson.items.map(i => <Card key={i.id} item={i} onStatus={s => setLesson(setStatus(lesson, i.id, s))} onEdit={f => setLesson(editItem(lesson, i.id, f))} />)}
      <div className="flex flex-wrap items-center gap-2">
        <button className="rounded bg-emerald-800 px-4 py-2 text-white disabled:opacity-50" disabled={!canPublish(lesson)} onClick={() => setLesson(publish(lesson))}>Publish lesson</button>
        <button className="rounded border px-4 py-2" onClick={() => setRoom(true)}>Classroom view</button>
        <span className="text-sm">{lesson.published ? "Published (approved items only)" : "Not published"}</span></div>
    </section>}
    <section className="rounded border bg-white p-3" aria-label="Learner flags">
      <h2 className="font-semibold">Learner flags (this device only, no learner identity)</h2>
      {notes.length === 0 ? <p className="text-sm">None yet.</p> : <div className="text-sm">
        <p><b>Saved words:</b> {flags.words.join(", ") || "none"}</p><p><b>"I need help with this":</b> {flags.help.join("; ") || "none"}</p></div>}
      <button className="mt-2 rounded border px-3 py-2 text-sm disabled:opacity-50" disabled={notes.length === 0} onClick={() => { setNotes([]); saveNotes([]); }}>Clear flags</button>
    </section>
  </div>;
}

function Card({ item, onStatus, onEdit }: { item: LessonItem; onStatus: (s: "draft" | "approved" | "rejected") => void; onEdit: (f: Record<string, string>) => void }) {
  const bad = !item.sourceFound;
  return <article className={`rounded border bg-white p-3 ${bad ? "border-red-700" : ""}`}>
    <div className="flex flex-wrap items-center gap-2 text-sm"><b>{KIND[item.kind]}</b>
      <span className="rounded border px-1.5">{item.status.toUpperCase()}</span>
      {item.isTest && <span className="rounded bg-violet-200 px-1.5">Test item</span>}
      {item.kind === "greenLink" && <span className="rounded bg-lime-200 px-1.5">Added connection: teacher must check</span>}
      {bad && <span className="rounded bg-red-200 px-1.5 font-bold">Source not found</span>}</div>
    {Object.entries(item.fields).map(([k, v]) => <div key={k} className="mt-2"><label className="text-sm font-semibold" htmlFor={`${item.id}-${k}`}>{FIELD[k]}</label>
      <textarea id={`${item.id}-${k}`} className="w-full rounded border p-1" value={v} onChange={e => onEdit({ ...item.fields, [k]: e.target.value })} /></div>)}
    <p className="mt-2 text-sm text-stone-700">Source quote: “{item.sourceQuote}”{item.kind === "greenLink" && " (the quote does not prove the added advice)"}</p>
    <div className="mt-2 flex gap-2">
      <button className="rounded bg-emerald-800 px-3 py-2 text-white disabled:opacity-40" disabled={bad || item.status === "approved"} onClick={() => onStatus("approved")}>Approve</button>
      <button className="rounded border px-3 py-2" onClick={() => onStatus("rejected")}>Reject</button>
      <button className="rounded border px-3 py-2" onClick={() => onStatus("draft")}>Back to draft</button></div>
    {bad && <p className="mt-1 text-sm text-red-800">This item cannot be approved until its quote matches the page.</p>}
  </article>;
}
