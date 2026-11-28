// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const gen = vi.hoisted(() => vi.fn());
vi.mock("../lib/ai", () => ({ MockProvider: { name: "mock", generate: (r: unknown) => gen(r) }, LiveProvider: { name: "live", generate: (r: unknown) => gen(r) } }));

import TeachingGuide from "./TeachingGuide";
import { SAMPLE_OUTPUT } from "../lib/fixtures";
import { clearAll } from "../lib/db";

const okReply = { ok: true, output: SAMPLE_OUTPUT, label: "PRE-GENERATED SAMPLE: not live AI" };
const box = () => screen.getByLabelText("Page text") as HTMLTextAreaElement;
const rights = () => screen.getByLabelText("I have the right to use this text") as HTMLInputElement;
beforeEach(async () => { gen.mockReset(); await clearAll(); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
async function drafted() {
  gen.mockResolvedValue(okReply); render(<TeachingGuide />);
  fireEvent.click(screen.getByText("Load sample passage")); fireEvent.click(rights()); fireEvent.click(screen.getByText("Generate draft"));
  await screen.findAllByText("Approve");
}

describe("Part 1 fix 5: the rights tick does not outlive the text it was given for", () => {
  test("typing clears it", () => {
    render(<TeachingGuide />); fireEvent.change(box(), { target: { value: "Some text" } }); fireEvent.click(rights()); expect(rights().checked).toBe(true);
    fireEvent.change(box(), { target: { value: "Some other text" } }); expect(rights().checked).toBe(false);
  });
  test("loading the sample passage clears it", () => {
    render(<TeachingGuide />); fireEvent.change(box(), { target: { value: "x" } }); fireEvent.click(rights()); expect(rights().checked).toBe(true);
    fireEvent.click(screen.getByText("Load sample passage")); expect(rights().checked).toBe(false);
  });
});
describe("Part 1: a slow AI reply for old text", () => {
  test("is ignored and does not overwrite what the teacher typed since", async () => {
    let resolve!: (v: unknown) => void; gen.mockReturnValue(new Promise(r => { resolve = r; }));
    render(<TeachingGuide />); fireEvent.click(screen.getByText("Load sample passage")); fireEvent.click(rights()); fireEvent.click(screen.getByText("Generate draft"));
    fireEvent.change(box(), { target: { value: "A different page the teacher typed." } });
    await act(async () => { resolve(okReply); });
    expect(box().value).toBe("A different page the teacher typed."); expect(screen.queryAllByText("Approve")).toHaveLength(0);
    expect(screen.getByRole("alert").textContent).toMatch(/discarded/i);
  });
});
describe("Part 1: confirmation before reviewed work is discarded", () => {
  test("Generate asks first", async () => {
    await drafted(); fireEvent.click(screen.getAllByText("Approve")[0]);
    const c = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByText("Generate draft")); expect(c).toHaveBeenCalled(); expect(gen).toHaveBeenCalledTimes(1);
    c.mockReturnValue(true); fireEvent.click(screen.getByText("Generate draft")); await waitFor(() => expect(gen).toHaveBeenCalledTimes(2));
  });
  test("Reset asks first", async () => {
    await drafted(); fireEvent.click(screen.getAllByText("Approve")[0]);
    const c = vi.spyOn(window, "confirm").mockReturnValue(false);
    fireEvent.click(screen.getByText("Reset")); expect(c).toHaveBeenCalled(); expect(screen.getAllByText("Approve").length).toBeGreaterThan(0);
    c.mockReturnValue(true); fireEvent.click(screen.getByText("Reset")); await waitFor(() => expect(screen.queryAllByText("Approve")).toHaveLength(0));
  });
  test("no question is asked when nothing has been reviewed", async () => {
    await drafted(); const c = vi.spyOn(window, "confirm"); fireEvent.click(screen.getByText("Reset")); expect(c).not.toHaveBeenCalled();
  });
});
