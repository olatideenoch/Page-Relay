import { timingSafeEqual } from "node:crypto";
import { callAnthropic } from "./anthropic.ts";
import { validateInput } from "./input.ts";
import { AI_TIMEOUT_MS, MAX_BODY_BYTES, MAX_OUTPUT_TOKENS, MIN_PASSCODE_LENGTH } from "./limits.ts";
import { parseAiOutput } from "./output.ts";
import { SYSTEM, userMessage } from "./prompt.ts";

export type Env = { AI_PROVIDER?: string; AI_API_KEY?: string; AI_MODEL?: string; DEMO_PASSCODE?: string };
export type Deps = { env: Env; fetchImpl: typeof fetch; timeoutMs?: number };

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (error: string, status: number) => json({ error }, status);

/** Compares without leaking, through timing, how much of the passcode was right. */
function sameSecret(given: unknown, expected: string): boolean {
  if (typeof given !== "string") return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Order matters: method, setup, body size, JSON, PASSCODE, input checks, provider call.
 * The platform rate limit (see `config` in functions/ai.mts) runs before any of this, so wrong passcode
 * guesses are counted. It is not complete protection (Netlify says enforcement can start up to 10 s late).
 * Page text, passcodes and keys are never logged and never echoed in an error.
 */
export const createHandler = ({ env, fetchImpl, timeoutMs = AI_TIMEOUT_MS }: Deps) => async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return json({ error: "POST only." }, 405);
  const { AI_PROVIDER = "anthropic", AI_API_KEY, AI_MODEL, DEMO_PASSCODE } = env;
  if (AI_PROVIDER !== "anthropic" || !AI_API_KEY || !AI_MODEL || !DEMO_PASSCODE) return fail("Live AI is not configured on this deployment.", 503);
  if (DEMO_PASSCODE.length < MIN_PASSCODE_LENGTH) return fail(`Live AI is not set up safely: DEMO_PASSCODE must be at least ${MIN_PASSCODE_LENGTH} characters.`, 503);

  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return fail("The request is too large.", 413);
  let text: string;
  try { text = await req.text(); } catch { return fail("Bad request.", 400); }
  if (Buffer.byteLength(text) > MAX_BODY_BYTES) return fail("The request is too large.", 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return fail("Bad request. The body must be JSON.", 400); }
  if (typeof body !== "object" || body === null || Array.isArray(body)) return fail("Bad request. The body must be a JSON object.", 400);
  const b = body as Record<string, unknown>;

  if (!sameSecret(b.passcode, DEMO_PASSCODE)) return fail("Wrong or missing demo passcode.", 401);

  const checked = validateInput(b);
  if (!checked.ok) return fail(checked.error, 400);

  const r = await callAnthropic({ apiKey: AI_API_KEY, model: AI_MODEL, system: SYSTEM, user: userMessage(checked.input.page, checked.input.words), maxTokens: MAX_OUTPUT_TOKENS, timeoutMs, fetchImpl });
  if (!r.ok) {
    if (r.kind === "timeout") return fail("The AI service timed out. Try a shorter page.", 504);
    if (r.kind === "network") return fail("Could not reach the AI service.", 502);
    if (r.kind === "unreadable") return fail("The AI service returned an unreadable response.", 502);
    if (r.kind === "empty") return fail("Empty AI response.", 502);
    console.error(`ai: provider returned status ${r.status}`); // status only, never text
    if (r.status === 429) return fail("The AI service is busy or over its limit. Try again later.", 503);
    return fail(`The AI service returned an error (${r.status}).`, 502);
  }
  const out = parseAiOutput(r.text, r.stopReason);
  return out.ok ? json({ output: out.output }) : fail(out.error, 502);
};
