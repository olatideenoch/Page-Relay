import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadLesson, loadNotes, saveNotes } from "../lib/db";
import { emptyLesson, readerSections } from "../lib/lesson";
import { Lesson, LessonItem } from "../lib/schema";
import { Note, addNote, hasNote, removeNote } from "../lib/notes";
import { termSegments } from "../lib/source";

// Reading Buddy: reads the saved lesson and shows published, approved items only. No AI calls, no chat box.
export default function Reader() {
  const [lesson, setLesson] = useState<Lesson>(emptyLesson());
  const [ready, setReady] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [term, setTerm] = useState<LessonItem | null>(null);
  const [shown, setShown] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  useEffect(() => { Promise.all([loadLesson(), loadNotes()]).then(([l, n]) => { if (l) setLesson(l); setNotes(n); setReady(true); }); }, []);

  const save = (list: Note[]) => { setNotes(list); saveNotes(list); };
  const flag = (type: "word" | "help", i: LessonItem, label: string) => { save(addNote(notes, type, i.id, label)); setMsg("Saved on this device only. This does not send a message to another device or to your teacher."); };
  const s = readerSections(lesson);

  if (!ready) return <p role="status">Loading…</p>;
  if (s.count === 0) return <div className={card}><h1 className="font-serif text-3xl font-bold">Reading Buddy</h1>
    <p className="mt-2">No lesson has been published yet. Ask your teacher to approve and publish one in the <Link className="font-bold text-book underline" to="/guide">Teaching Guide</Link>.</p></div>;

  const termOf = (id: string) => s.terms.find(t => t.id === id) ?? null;
  const panel = term && s.terms.some(t => t.id === term.id) && <div className="mt-3 rounded-md border-l-4 border-book bg-book-tint p-3" role="region" aria-label={`Meaning of ${term.fields.term}`}>
    <p className="font-serif text-xl"><b>{term.fields.term}</b>: {term.fields.meaning}</p><p className="mt-1 font-serif text-lg">Example: {term.fields.example}</p>
    <div className="mt-2 flex flex-wrap gap-2"><button className={btn} disabled={hasNote(notes, "word", term.id)} onClick={() => flag("word", term, term.fields.term)}>{hasNote(notes, "word", term.id) ? "Word saved" : "Save word"}</button>
      <button className={btn} disabled={hasNote(notes, "help", term.id)} onClick={() => flag("help", term, term.fields.term)}>{hasNote(notes, "help", term.id) ? "Help noted" : "I need help with this"}</button>
      <button className={btn} onClick={() => setTerm(null)}>Close</button></div></div>;
  const pageShown = !!s.simple;

  return <div className="mx-auto max-w-5xl space-y-5">
    <h1 className="font-serif text-3xl font-bold">Reading Buddy</h1>
    <p className="rounded-md border border-warn bg-warn-tint p-2 text-sm text-warn">AI helped draft this. A teacher approved it. It can still contain mistakes.</p>
    {msg && <p role="status" className="rounded-md border border-book bg-book-tint p-2 text-sm">{msg}</p>}
    {s.mainIdea && <Block title="Main idea" i={s.mainIdea} help={() => flag("help", s.mainIdea!, "Main idea")} saved={hasNote(notes, "help", s.mainIdea.id)}><p>{s.mainIdea.fields.text}</p></Block>}
    {s.simple && <section className="grid gap-5 md:grid-cols-2">
      <div className={card}><h2 className="font-serif text-xl font-bold">Original page</h2>
        <p className="mt-2 whitespace-pre-wrap font-serif text-xl leading-9">{termSegments(lesson.page, s.terms.map(t => ({ id: t.id, term: t.fields.term }))).map((g, k) => g.termId
          ? <button key={k} aria-pressed={term?.id === g.termId} className="!min-h-0 rounded-sm border-b-2 border-dotted border-book bg-book-tint px-0.5 text-book" onClick={() => setTerm(termOf(g.termId!))}>{g.text}</button> : <span key={k}>{g.text}</span>)}</p>
        {s.terms.length > 0 && <p className="mt-1 text-sm">Highlighted words can be tapped.</p>}
        {panel}</div>
      <Block title="Simple explanation" i={s.simple} help={() => flag("help", s.simple!, "Simple explanation")} saved={hasNote(notes, "help", s.simple.id)}><p>{s.simple.fields.text}</p></Block></section>}
    {s.terms.length > 0 && <section className={card}><h2 className="font-serif text-xl font-bold">Words to know (tap one)</h2>
      <div className="mt-2 flex flex-wrap gap-2">{s.terms.map(t => <button key={t.id} aria-pressed={term?.id === t.id} className={`rounded-md border border-book px-3 py-2 ${term?.id === t.id ? "bg-book font-bold text-white" : "text-book hover:bg-book-tint"}`} onClick={() => setTerm(t)}>{t.fields.term}</button>)}</div>
      {!pageShown && panel}</section>}
    {s.questions.length > 0 && <section className={card}><h2 className="font-serif text-xl font-bold">Practice questions (no grades)</h2>
      {s.questions.map(q => <div key={q.id} className="mt-4 border-t border-rule pt-3"><p className="font-serif text-lg">{q.fields.question}</p>
        <div className="mt-2 flex flex-wrap gap-2"><button className={btn} aria-expanded={shown.includes(q.id)} onClick={() => setShown(x => x.includes(q.id) ? x.filter(y => y !== q.id) : [...x, q.id])}>{shown.includes(q.id) ? "Hide answer" : "Reveal answer"}</button>
        <button className={btn} disabled={hasNote(notes, "help", q.id)} onClick={() => flag("help", q, q.fields.question)}>{hasNote(notes, "help", q.id) ? "Help noted" : "I need help with this"}</button></div>
        {shown.includes(q.id) && <p className="mt-2 rounded-md border-l-4 border-approved bg-ok-tint p-2 font-serif text-lg">{q.fields.answer}</p>}</div>)}</section>}
    {s.activity && <Block title="Activity" i={s.activity} help={() => flag("help", s.activity!, "Activity")} saved={hasNote(notes, "help", s.activity.id)}><p>{s.activity.fields.text}</p></Block>}
    {s.challenge && <Block title="Challenge" i={s.challenge} help={() => flag("help", s.challenge!, "Challenge")} saved={hasNote(notes, "help", s.challenge.id)}><p>{s.challenge.fields.text}</p></Block>}
    {s.greenLink && <section className="rounded-lg border border-approved bg-ok-tint p-4"><h2 className="font-serif text-xl font-bold">Green Link</h2><p className="text-sm">Added connection: teacher must check</p>
      <p className="mt-1 font-serif text-lg">{s.greenLink.fields.text}</p><p className="mt-1 font-serif text-lg"><b>Think:</b> {s.greenLink.fields.question}</p><p className="font-serif text-lg"><b>Action:</b> {s.greenLink.fields.action}</p></section>}
    <section className={card}><h2 className="font-serif text-xl font-bold">My saved words (this device only)</h2>
      {notes.filter(n => n.type === "word").length === 0 ? <p className="text-sm">None yet.</p> : <ul className="mt-1 flex flex-wrap gap-2">{notes.filter(n => n.type === "word").map(n => <li key={n.id} className="rounded-md border border-rule px-2 py-1">{n.label} <button aria-label={`Remove ${n.label}`} className="!min-h-0 font-bold text-book underline" onClick={() => save(removeNote(notes, n.id))}>remove</button></li>)}</ul>}</section>
  </div>;
}

const card = "rounded-lg border border-rule bg-white p-4";
const btn = "rounded-md border border-book bg-white px-3 py-2 text-sm font-bold text-book hover:bg-book-tint disabled:border-ink/30 disabled:text-ink/60 disabled:hover:bg-white";
function Block({ title, i, children, help, saved }: { title: string; i: LessonItem; children: React.ReactNode; help: () => void; saved: boolean }) {
  return <div className={card} data-item={i.id}><h2 className="font-serif text-xl font-bold">{title}</h2><div className="mt-1 font-serif text-lg leading-8">{children}</div>
    <button className={`${btn} mt-2`} disabled={saved} onClick={help}>{saved ? "Help noted" : "I need help with this"}</button></div>;
}
