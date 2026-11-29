import { describe, expect, test } from "vitest";
import { locateQuote, pageSegments, termSegments } from "./source";
import { sourceFound } from "./source";
import { SAMPLE_OUTPUT } from "./fixtures";
import { SAMPLE_PASSAGE } from "./constants";
import { flatten } from "./lesson";

describe("locateQuote: where an item's source sentence sits in the page", () => {
  test("finds a quote and returns its exact slice of the page", () => {
    const r = locateQuote(SAMPLE_PASSAGE, "Their roots absorb water from the soil.")!; expect(SAMPLE_PASSAGE.slice(r.start, r.end)).toBe("Their roots absorb water from the soil.");
  });
  test("tolerates extra spaces, line breaks and curly quotes, like sourceFound does", () => {
    const page = "Tom’s dog  ran\nhome. It was “fast”."; const r = locateQuote(page, "Tom's dog ran home.")!; expect(page.slice(r.start, r.end)).toBe("Tom’s dog  ran\nhome.");
    expect(locateQuote(page, 'It was "fast".')).not.toBeNull();
  });
  test("a quote that is not in the page, or is empty, is not located", () => {
    expect(locateQuote(SAMPLE_PASSAGE, "Plants eat rocks.")).toBeNull(); expect(locateQuote(SAMPLE_PASSAGE, "  ")).toBeNull();
  });
  test("regex characters in a quote are treated as text", () => { expect(locateQuote("What is 2+2? (four)", "2+2? (four)")).not.toBeNull(); expect(locateQuote("aXb", "a.b")).toBeNull(); });
  test("agrees with sourceFound for every fixture item", () => {
    for (const i of flatten(SAMPLE_OUTPUT, SAMPLE_PASSAGE)) expect(locateQuote(SAMPLE_PASSAGE, i.sourceQuote) !== null).toBe(sourceFound(SAMPLE_PASSAGE, i.sourceQuote));
  });
});

describe("pageSegments: the page split around a highlighted source", () => {
  test("splits into before / highlight / after and rejoins to the original page", () => {
    const seg = pageSegments(SAMPLE_PASSAGE, "Their roots absorb water from the soil."); expect(seg.map(s => s.text).join("")).toBe(SAMPLE_PASSAGE);
    expect(seg.filter(s => s.mark).map(s => s.text)).toEqual(["Their roots absorb water from the soil."]);
  });
  test("no quote or no match: nothing is highlighted and the page is intact", () => {
    for (const q of [null, "not there"]) { const seg = pageSegments(SAMPLE_PASSAGE, q); expect(seg.some(s => s.mark)).toBe(false); expect(seg.map(s => s.text).join("")).toBe(SAMPLE_PASSAGE); }
  });
});

describe("termSegments: approved terms inside the page text (Reading Buddy)", () => {
  const terms = [{ id: "a", term: "photosynthesis" }, { id: "b", term: "carbon dioxide" }];
  test("links whole-word, case-insensitive matches and keeps the text intact", () => {
    const seg = termSegments("Photosynthesis needs carbon dioxide. Not photosynthesise.", terms);
    expect(seg.map(s => s.text).join("")).toBe("Photosynthesis needs carbon dioxide. Not photosynthesise.");
    expect(seg.filter(s => s.termId).map(s => [s.text, s.termId])).toEqual([["Photosynthesis", "a"], ["carbon dioxide", "b"]]);
  });
  test("only the terms given are linked (unapproved terms never are)", () => {
    expect(termSegments(SAMPLE_PASSAGE, [{ id: "a", term: "photosynthesis" }]).filter(s => s.termId)).toHaveLength(1);
    expect(termSegments(SAMPLE_PASSAGE, []).some(s => s.termId)).toBe(false);
  });
  test("longer terms win over shorter ones and an empty term is ignored", () => {
    const seg = termSegments("carbon dioxide gas", [{ id: "x", term: "carbon" }, { id: "y", term: "carbon dioxide" }, { id: "z", term: "" }]); expect(seg.filter(s => s.termId).map(s => s.termId)).toEqual(["y"]);
  });
});
