import { MAX_PAGE_CHARS, MAX_WORDS, MAX_WORD_CHARS } from "./limits.ts";

export type Input = { page: string; words: string[]; passcode: unknown };
export type InputResult = { ok: true; input: { page: string; words: string[] } } | { ok: false; error: string };

/** Validates the page and the missed words. The passcode is checked before this, in the handler. */
export function validateInput(b: Record<string, unknown>): InputResult {
  if (typeof b.page !== "string") return { ok: false, error: "The page must be text." };
  const page = b.page.trim();
  if (!page || page.length > MAX_PAGE_CHARS) return { ok: false, error: `Text must be 1-${MAX_PAGE_CHARS} characters.` };
  const raw = b.missedWords ?? [];
  if (!Array.isArray(raw) || raw.some(w => typeof w !== "string")) return { ok: false, error: "missedWords must be a list of words." };
  const words = (raw as string[]).slice(0, MAX_WORDS).map(w => w.slice(0, MAX_WORD_CHARS));
  return { ok: true, input: { page, words } };
}
