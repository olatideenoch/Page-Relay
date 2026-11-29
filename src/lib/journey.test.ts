import { describe, expect, test } from "vitest";
import { JOURNEY, journeyStep, stepUrl } from "./journey";

describe("guided demo order and progress", () => {
  test("order is Evidence View, Book Manager, Teaching Guide, Reading Buddy, Book Commons", () => {
    expect(JOURNEY.map(s => s.space)).toEqual(["Evidence View", "Book Manager", "Teaching Guide", "Reading Buddy", "Book Commons"]);
    expect(JOURNEY.map(s => s.path)).toEqual(["/evidence", "/books", "/guide", "/reader", "/demos"]);
  });
  test("each step has the role that can see its screen", () => {
    expect(JOURNEY.map(s => s.role)).toEqual(["Visitor", "School staff", "Teacher", "Learner", "Visitor"]);
  });
  test("a step url carries its number so the progress bar knows where it is", () => {
    expect(stepUrl(0)).toBe("/evidence?tour=1"); expect(stepUrl(4)).toBe("/demos?tab=Commons&tour=5");
  });
  test("journeyStep reads the number only on the matching screen", () => {
    expect(journeyStep("/books", "?tour=2")).toBe(1); expect(journeyStep("/demos", "?tab=Commons&tour=5")).toBe(4);
    expect(journeyStep("/books", "?tour=3")).toBeNull(); // wrong screen for that step
    expect(journeyStep("/books", "")).toBeNull(); expect(journeyStep("/books", "?tour=9")).toBeNull(); expect(journeyStep("/books", "?tour=abc")).toBeNull();
  });
});
