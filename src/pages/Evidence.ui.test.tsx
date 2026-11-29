// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Evidence from "./Evidence";
import { RoleCtx } from "../lib/RoleContext";

afterEach(cleanup);
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

describe("Evidence View in a browser-like page", () => {
  test("'Start a school book check' selects the School staff role and opens Book Manager", () => {
    const setRole = vi.fn();
    render(<RoleCtx.Provider value={{ role: "Visitor", setRole }}><MemoryRouter initialEntries={["/evidence"]}><Routes><Route path="/evidence" element={<Evidence />} /><Route path="/books" element={<p>BOOK MANAGER SCREEN</p>} /></Routes></MemoryRouter></RoleCtx.Provider>);
    fireEvent.click(screen.getByText("Start a school book check")); expect(setRole).toHaveBeenCalledWith("School staff"); expect(screen.getByText("BOOK MANAGER SCREEN")).toBeTruthy();
  });
  test("choosing another country updates the table, and missing values stay 'No data'", () => {
    render(<RoleCtx.Provider value={{ role: "Visitor", setRole: () => {} }}><MemoryRouter><Evidence /></MemoryRouter></RoleCtx.Provider>);
    const sel = screen.getByLabelText("Country") as HTMLSelectElement; expect(sel.value).toBe("Nigeria");
    fireEvent.change(sel, { target: { value: "Zambia" } }); expect(screen.getAllByText("Not in these files").length).toBe(1);
    const t = (screen.getByRole("table", { name: /Zambia/ }) as HTMLElement).textContent!; expect(t).toContain("Textbooks available"); expect(t).not.toContain("Nigeria");
  });
});
