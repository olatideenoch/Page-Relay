// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Evidence from "./Evidence";
import type { Evidence as EvidenceData } from "../lib/evidence";
import { RoleCtx } from "../lib/RoleContext";

const { snapshot } = vi.hoisted(() => ({ snapshot: { current: null as EvidenceData | null } }));
vi.mock("../lib/evidence", async importOriginal => ({
  ...await importOriginal<typeof import("../lib/evidence")>(),
  get evidence() { return snapshot.current; },
}));

const example: EvidenceData = {
  source: "Test fixture", note: "Synthetic values for UI tests",
  world: [1820, 2000, 2010, 2020].map(year => ({ year, value: 50 })),
  laysGroups: [], secondary2018: [],
  beyondAccess: { matched: 1, hits: 1, names: ["Example"], shareCut: 90, laysCut: 7, year: 2020 },
  countries: [
    { name: "Example", code: "EXM", formal: { value: 60, year: 2020 }, lays: null, primary: null, secondary: null, outOfSchool: null },
    { name: "Sample", code: "SMP", formal: null, lays: null, primary: null, secondary: null, outOfSchool: null },
  ],
};

afterEach(cleanup);
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("Evidence View in a browser-like page", () => {
  test("without the dataset, shows a notice and the school book check still opens Book Manager", () => {
    snapshot.current = null;
    const setRole = vi.fn();
    render(<RoleCtx.Provider value={{ role: "Visitor", setRole }}><MemoryRouter initialEntries={["/evidence"]}><Routes><Route path="/evidence" element={<Evidence />} /><Route path="/books" element={<p>BOOK MANAGER SCREEN</p>} /></Routes></MemoryRouter></RoleCtx.Provider>);
    expect(screen.getByRole("heading", { name: "Education data is not available here" })).toBeTruthy();
    expect(screen.queryByLabelText("Country")).toBeNull();
    fireEvent.click(screen.getByText("Start a school book check")); expect(setRole).toHaveBeenCalledWith("School staff"); expect(screen.getByText("BOOK MANAGER SCREEN")).toBeTruthy();
  });
  test("choosing another country updates the table, and missing values stay 'No data'", () => {
    snapshot.current = example;
    render(<RoleCtx.Provider value={{ role: "Visitor", setRole: () => {} }}><MemoryRouter><Evidence /></MemoryRouter></RoleCtx.Provider>);
    const sel = screen.getByLabelText("Country") as HTMLSelectElement; expect(sel.value).toBe("Example");
    expect(screen.getByRole("table", { name: "Values for Example" }).textContent).toContain("60%");
    fireEvent.change(sel, { target: { value: "Sample" } });
    const table = screen.getByRole("table", { name: "Values for Sample" });
    expect(table.textContent).toContain("No data"); expect(table.textContent).toContain("Not in these files"); expect(table.textContent).not.toContain("60%");
  });
});
