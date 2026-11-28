import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { loadLesson, loadNotes, saveNotes } from "../lib/db";
import { emptyLesson, readerSections } from "../lib/lesson";
import { Lesson, LessonItem } from "../lib/schema";
import { Note, addNote, hasNote, removeNote } from "../lib/notes";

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

  if (!ready) return <p>Loading…</p>;
  if (s.count === 0) return <div className="rounded border bg-white p-4"><h1 className="text-xl font-bold">Reading Buddy</h1>
    <p className="mt-2">No lesson has been published yet. Ask your teacher to approve and publish one in the <Link className="underline" to="/guide">Teaching Guide</Link>.</p></div>;

  return <div className="space-y-4">
    <h1 className="text-2xl font-bold">Reading Buddy</h1>
    <p className="rounded border border-amber-700 bg-amber-50 p-2 text-sm">AI helped draft this. A teacher approved it. It can still contain mistakes.</p>
    {msg && <p role="status" className="rounded bg-sky-100 p-2 text-sm">{msg}</p>}
    {s.mainIdea && <Block title="Main idea" i={s.mainIdea} help={() => flag("help", s.mainIdea!, "Main idea")} saved={hasNote(notes, "help", s.mainIdea.id)}><p>{s.mainIdea.fields.text}</p></Block>}
    {s.simple && <section className="grid gap-3 md:grid-cols-2">
      <div className="rounded border bg-white p-3"><h2 className="font-semibold">Original page</h2><p className="mt-1 whitespace-pre-wrap">{lesson.page}</p></div>
      <Block title="Simple explanation" i={s.simple} help={() => flag("help", s.simple!, "Simple explanation")} saved={hasNote(notes, "help", s.simple.id)}><p>{s.simple.fields.text}</p></Block></section>}
    {s.terms.length > 0 && <section className="rounded border bg-white p-3"><h2 className="font-semibold">Words to know (tap one)</h2>
      <div className="mt-2 flex flex-wrap gap-2">{s.terms.map(t => <button key={t.id} aria-pressed={term?.id === t.id} className={`rounded border px-3 py-2 ${term?.id === t.id ? "bg-emerald-100 font-bold" : ""}`} onClick={() => setTerm(t)}>{t.fields.term}</button>)}</div>
      {term && s.terms.some(t => t.id === term.id) && <div className="mt-3 rounded bg-stone-100 p-3"><p><b>{term.fields.term}</b>: {term.fields.meaning}</p><p className="mt-1">Example: {term.fields.example}</p>
        <div className="mt-2 flex flex-wrap gap-2"><button className="rounded border px-3 py-2 disabled:opacity-50" disabled={hasNote(notes, "word", term.id)} onClick={() => flag("word", term, term.fields.term)}>{hasNote(notes, "word", term.id) ? "Word saved" : "Save word"}</button>
          <button className="rounded border px-3 py-2 disabled:opacity-50" disabled={hasNote(notes, "help", term.id)} onClick={() => flag("help", term, term.fields.term)}>{hasNote(notes, "help", term.id) ? "Help noted" : "I need help with this"}</button></div></div>}</section>}
    {s.questions.length > 0 && <section className="rounded border bg-white p-3"><h2 className="font-semibold">Practice questions (no grades)</h2>
      {s.questions.map(q => <div key={q.id} className="mt-3"><p>{q.fields.question}</p>
        <button className="mt-1 rounded border px-3 py-2" aria-expanded={shown.includes(q.id)} onClick={() => setShown(x => x.includes(q.id) ? x.filter(y => y !== q.id) : [...x, q.id])}>{shown.includes(q.id) ? "Hide answer" : "Reveal answer"}</button>
        {shown.includes(q.id) && <p className="mt-1 rounded bg-emerald-50 p-2">{q.fields.answer}</p>}
        <button className="ml-2 rounded border px-3 py-2 disabled:opacity-50" disabled={hasNote(notes, "help", q.id)} onClick={() => flag("help", q, q.fields.question)}>{hasNote(notes, "help", q.id) ? "Help noted" : "I need help with this"}</button></div>)}</section>}
    {s.activity && <Block title="Activity" i={s.activity} help={() => flag("help", s.activity!, "Activity")} saved={hasNote(notes, "help", s.activity.id)}><p>{s.activity.fields.text}</p></Block>}
    {s.challenge && <Block title="Challenge" i={s.challenge} help={() => flag("help", s.challenge!, "Challenge")} saved={hasNote(notes, "help", s.challenge.id)}><p>{s.challenge.fields.text}</p></Block>}
    {s.greenLink && <section className="rounded border border-lime-700 bg-lime-50 p-3"><h2 className="font-semibold">Green Link</h2><p className="text-xs">Added connection: teacher must check</p>
      <p className="mt-1">{s.greenLink.fields.text}</p><p className="mt-1"><b>Think:</b> {s.greenLink.fields.question}</p><p><b>Action:</b> {s.greenLink.fields.action}</p></section>}
    <section className="rounded border bg-white p-3"><h2 className="font-semibold">My saved words (this device only)</h2>
      {notes.filter(n => n.type === "word").length === 0 ? <p className="text-sm">None yet.</p> : <ul className="mt-1 flex flex-wrap gap-2">{notes.filter(n => n.type === "word").map(n => <li key={n.id} className="rounded border px-2 py-1">{n.label} <button aria-label={`Remove ${n.label}`} className="underline" onClick={() => save(removeNote(notes, n.id))}>remove</button></li>)}</ul>}</section>
  </div>;
}

function Block({ title, i, children, help, saved }: { title: string; i: LessonItem; children: React.ReactNode; help: () => void; saved: boolean }) {
  return <div className="rounded border bg-white p-3" data-item={i.id}><h2 className="font-semibold">{title}</h2><div className="mt-1">{children}</div>
    <button className="mt-2 rounded border px-3 py-2 disabled:opacity-50" disabled={saved} onClick={help}>{saved ? "Help noted" : "I need help with this"}</button></div>;
}
