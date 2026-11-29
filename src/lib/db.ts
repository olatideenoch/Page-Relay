import Dexie from "dexie";
import { Lesson } from "./schema";
import { Note } from "./notes";
import { BooksState, repairBooksState } from "./books";
import { repairLesson } from "./lesson";
import { DemosState } from "./demos";
class DB extends Dexie { lessons!: Dexie.Table<Lesson & { id: string }, string>; notes!: Dexie.Table<{ id: string; list: Note[] }, string>; books!: Dexie.Table<{ id: string; state: BooksState }, string>; demos!: Dexie.Table<{ id: string; state: DemosState }, string>; constructor() { super("pagerelay"); this.version(1).stores({ lessons: "id" }); this.version(2).stores({ lessons: "id", notes: "id" }); this.version(3).stores({ lessons: "id", notes: "id", books: "id" }); this.version(4).stores({ lessons: "id", notes: "id", books: "id", demos: "id" }); } }
const db = new DB();
export const loadLesson = async (): Promise<Lesson | null> => { try { const r = await db.lessons.get("current"); return r ? repairLesson({ page: r.page, items: r.items, published: r.published, origin: r.origin }) : null; } catch { return null; } };
export const saveLesson = async (l: Lesson) => { try { await db.lessons.put({ ...l, id: "current" }); } catch { /* storage unavailable */ } };
export const clearLesson = async () => { try { await db.lessons.delete("current"); } catch { /* ignore */ } };
export const loadNotes = async (): Promise<Note[]> => { try { return (await db.notes.get("all"))?.list ?? []; } catch { return []; } };
export const saveNotes = async (list: Note[]) => { try { await db.notes.put({ id: "all", list }); } catch { /* storage unavailable */ } };
export const loadBooks = async (): Promise<BooksState | null> => { try { const r = (await db.books.get("state"))?.state; return r ? repairBooksState(r) : null; } catch { return null; } };
export const saveBooks = async (state: BooksState) => { try { await db.books.put({ id: "state", state }); } catch { /* storage unavailable */ } };
export const clearBooks = async () => { try { await db.books.delete("state"); } catch { /* ignore */ } };
export const loadDemos = async (): Promise<DemosState | null> => { try { return (await db.demos.get("state"))?.state ?? null; } catch { return null; } };
export const saveDemos = async (state: DemosState) => { try { await db.demos.put({ id: "state", state }); } catch { /* storage unavailable */ } };
export const clearDemos = async () => { try { await db.demos.delete("state"); } catch { /* ignore */ } };
/** Clears every table for the "Reset all demo data" button. */
export const clearAll = async () => { try { await Promise.all([db.lessons.clear(), db.notes.clear(), db.books.clear(), db.demos.clear()]); } catch { /* ignore */ } };
