import { AIOutput, AIOutputSchema } from "./schema";
import { SAMPLE_OUTPUT } from "./fixtures";
import { SAMPLE_PASSAGE, MAX_CHARS } from "./constants";
import { normalise } from "./source";

export type AIRequest = { page: string; missedWords: string[]; passcode?: string };
export type AIResult = { ok: true; output: AIOutput; label: "PRE-GENERATED SAMPLE: not live AI" | "LIVE AI DRAFT" } | { ok: false; error: string };
export interface AIProvider { name: string; generate(r: AIRequest): Promise<AIResult> }

/** Returns saved fixtures for the built-in sample passage only. Never invents output for other text. */
export const MockProvider: AIProvider = {
  name: "mock",
  async generate({ page }) {
    if (normalise(page) === normalise(SAMPLE_PASSAGE)) return { ok: true, output: SAMPLE_OUTPUT, label: "PRE-GENERATED SAMPLE: not live AI" };
    return { ok: false, error: "Live AI is not set up. In mock mode only the built-in sample passage works." };
  },
};

/** Calls our server. Failures are shown accurately; never silently falls back to the mock. */
export const LiveProvider: AIProvider = {
  name: "live",
  async generate({ page, missedWords, passcode }) {
    if (page.length > MAX_CHARS) return { ok: false, error: `Text must be ${MAX_CHARS} characters or fewer.` };
    let r: Response;
    try { r = await fetch("/api/ai", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page, missedWords, passcode }) }); }
    catch { return { ok: false, error: "Could not reach live AI. Check the connection and the deployment, then try again." }; }
    let d: { raw?: unknown; error?: unknown };
    try { d = await r.json(); } catch { return { ok: false, error: r.ok ? "Live AI returned an unreadable response. Try again." : `Live AI failed (${r.status}).` }; }
    if (!r.ok) return { ok: false, error: typeof d?.error === "string" ? d.error : `Live AI failed (${r.status}).` };
    if (typeof d?.raw !== "string") return { ok: false, error: "Live AI returned an unreadable response. Try again." };
    let json: unknown;
    try { json = JSON.parse(d.raw.replace(/```json|```/g, "").trim()); }
    catch { return { ok: false, error: "Live AI returned an incomplete or badly formed reply (it may have been cut off). Try again." }; }
    const parsed = AIOutputSchema.safeParse(json);
    if (!parsed.success) return { ok: false, error: "Live AI returned output in the wrong format. Try again." };
    return { ok: true, output: parsed.data, label: "LIVE AI DRAFT" };
  },
};
