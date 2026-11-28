// Device-only learner flags. No learner identity, code or score is stored.
export type NoteType = "word" | "help";
export type Note = { id: string; type: NoteType; itemId: string; label: string };
export const noteId = (type: NoteType, itemId: string) => `${type}:${itemId}`;
/** Saving the same thing twice does nothing. */
export function addNote(list: Note[], type: NoteType, itemId: string, label: string): Note[] {
  const id = noteId(type, itemId);
  return list.some(n => n.id === id) ? list : [...list, { id, type, itemId, label }];
}
export const removeNote = (list: Note[], id: string): Note[] => list.filter(n => n.id !== id);
export const hasNote = (list: Note[], type: NoteType, itemId: string) => list.some(n => n.id === noteId(type, itemId));
/** Teacher view: labels only, grouped. No identity exists to show. */
export const summarise = (list: Note[]) => ({ words: list.filter(n => n.type === "word").map(n => n.label), help: list.filter(n => n.type === "help").map(n => n.label) });
