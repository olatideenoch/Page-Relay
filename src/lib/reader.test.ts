import { describe, expect, test } from "vitest";
import { readFileSync } from "node:fs";
import { emptyLesson, flatten, publish, readerSections, setStatus, editItem } from "./lesson";
import { SAMPLE_OUTPUT } from "./fixtures";
import { SAMPLE_PASSAGE } from "./constants";
import { addNote, hasNote, removeNote, summarise } from "./notes";

const base = () => ({ ...emptyLesson(), page: SAMPLE_PASSAGE, items: flatten(SAMPLE_OUTPUT, SAMPLE_PASSAGE) });
describe("Reading Buddy sections", () => {
  test("nothing shown until published", () => expect(readerSections(setStatus(base(), "mainIdea-1", "approved")).count).toBe(0));
  test("only approved items appear", () => {
    const s = readerSections(publish(setStatus(setStatus(base(), "mainIdea-1", "approved"), "term-1", "approved")));
    expect(s.count).toBe(2); expect(s.mainIdea?.id).toBe("mainIdea-1"); expect(s.terms.map(t => t.id)).toEqual(["term-1"]); expect(s.simple).toBeUndefined(); expect(s.questions).toHaveLength(0);
  });
  test("false-source test item never appears", () => {
    const l = publish(setStatus(setStatus(base(), "mainIdea-1", "approved"), "question-4", "approved"));
    expect(readerSections(l).questions).toHaveLength(0);
  });
  test("green link hidden until approved", () => {
    let l = publish(setStatus(base(), "mainIdea-1", "approved")); expect(readerSections(l).greenLink).toBeUndefined();
    l = setStatus(l, "greenLink-1", "approved"); expect(readerSections(l).greenLink?.id).toBe("greenLink-1");
  });
  test("edited item disappears from reader", () => {
    const l = editItem(publish(setStatus(setStatus(base(), "mainIdea-1", "approved"), "term-1", "approved")), "term-1", { term: "x", meaning: "y", example: "z" });
    expect(readerSections(l).terms).toHaveLength(0);
  });
  test("Reader page makes no AI calls", () => {
    const src = readFileSync("src/pages/Reader.tsx", "utf8");
    expect(src).not.toMatch(/lib\/ai|fetch\(|\/api\//); expect(src.toLowerCase()).not.toContain("<textarea");
  });
});
describe("device-only notes", () => {
  test("saving twice is idempotent; remove works", () => {
    let n = addNote([], "word", "t1", "photosynthesis"); n = addNote(n, "word", "t1", "photosynthesis");
    expect(n).toHaveLength(1); expect(hasNote(n, "word", "t1")).toBe(true); expect(removeNote(n, "word:t1")).toHaveLength(0);
  });
  test("notes and teacher summary carry no learner identity", () => {
    const n = addNote(addNote([], "word", "t1", "glucose"), "help", "q1", "What is glucose?");
    expect(Object.keys(n[0]).sort()).toEqual(["id", "itemId", "label", "type"]);
    expect(summarise(n)).toEqual({ words: ["glucose"], help: ["What is glucose?"] });
  });
});
