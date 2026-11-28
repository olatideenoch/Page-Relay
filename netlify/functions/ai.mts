// Live AI proxy. Key stays server-side. Off unless AI_API_KEY, AI_MODEL and DEMO_PASSCODE are set.
// All logic lives in netlify/ai-core (small, tested modules); this file only wires it to Netlify.
import { createHandler } from "../ai-core/handler.ts";

export default (req: Request) => createHandler({ env: process.env, fetchImpl: fetch })(req);

// Netlify reads this object by static analysis, so the values must be plain literals (no variables).
// rateLimit: at most 6 requests per 60 s per IP and domain. It runs BEFORE the function, so wrong passcode
// guesses are counted too. Netlify says enforcement can start up to 10 s late: it is not complete protection.
// Function rate limits cannot be set in netlify.toml (checked in the current Netlify docs).
export const config = {
  path: "/api/ai",
  rateLimit: { windowLimit: 6, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
