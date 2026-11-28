import { AIOutput, AIOutputSchema } from "../../src/lib/schema.ts";

export type OutputResult = { ok: true; output: AIOutput } | { ok: false; error: string };

/** True when the text stops in the middle of a JSON value (open string, object or list). */
export function looksCutOff(text: string): boolean {
  let depth = 0, inStr = false, esc = false;
  for (const ch of text) {
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true; else if (ch === "{" || ch === "[") depth++; else if (ch === "}" || ch === "]") depth--;
  }
  return inStr || depth > 0;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const put = (o: unknown, id: string) => (isObj(o) ? { ...o, id } : o);
const list = (a: unknown, prefix: string) => (Array.isArray(a) ? a.map((o, i) => put(o, `${prefix}${i + 1}`)) : a);

/** The server's own ids replace whatever the AI sent (or forgot to send). The AI's ids are never trusted. */
export function injectIds(raw: unknown): unknown {
  if (!isObj(raw)) return raw;
  return {
    ...raw,
    mainIdea: put(raw.mainIdea, "m1"), terms: list(raw.terms, "t"), simpleExplanation: put(raw.simpleExplanation, "s1"),
    questions: list(raw.questions, "q"), activity: put(raw.activity, "a1"), challenge: put(raw.challenge, "c1"),
    greenLink: raw.greenLink == null ? raw.greenLink : put(raw.greenLink, "g1"),
  };
}

const CUT = "The AI reply was cut off before it finished. Try a shorter page.";

export function parseAiOutput(text: string, stopReason: string | null): OutputResult {
  if (stopReason === "max_tokens" || stopReason === "model_context_window_exceeded") return { ok: false, error: CUT };
  if (stopReason === "refusal") return { ok: false, error: "The AI service declined to process this page." };
  if (stopReason !== null && stopReason !== "end_turn" && stopReason !== "stop_sequence") return { ok: false, error: "The AI service stopped unexpectedly. Try again." };
  const clean = text.replace(/```json|```/g, "").trim();
  let json: unknown;
  try { json = JSON.parse(clean); } catch { return { ok: false, error: looksCutOff(clean) ? CUT : "The AI reply was not valid JSON. Try again." }; }
  const parsed = AIOutputSchema.safeParse(injectIds(json));
  if (!parsed.success) return { ok: false, error: "The AI reply was in the wrong format. Try again." };
  // The AI may not mark an item as the Test item: that flag belongs to the app's own fixture.
  const output: AIOutput = { ...parsed.data, questions: parsed.data.questions.map(({ isTest: _drop, ...q }) => q) };
  return { ok: true, output };
}
