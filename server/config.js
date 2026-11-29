// Reads server settings from environment variables. Secrets are never exposed to the browser (no VITE_ prefix).
const int = (v, d, min = 0) => { const n = Number.parseInt(v ?? "", 10); return Number.isFinite(n) && n >= min ? n : d; };

export function readConfig(env = process.env) {
  return {
    port: int(env.PORT, 8787, 1),
    provider: env.AI_PROVIDER || "anthropic",
    apiKey: env.AI_API_KEY || "",
    model: env.AI_MODEL || "",
    passcode: env.DEMO_PASSCODE || "",
    maxPageChars: 3000,
    bodyLimit: "16kb",
    timeoutMs: int(env.AI_TIMEOUT_MS, 25000, 1),
    maxTokens: int(env.AI_MAX_TOKENS, 4096, 256), // not yet tuned against a real long page: see README
    rateMax: int(env.RATE_MAX_PER_MIN, 20, 1),      // every request to /api/ai, checked BEFORE the passcode
    rateWindowMs: 60_000,
    failMax: int(env.PASSCODE_FAIL_MAX, 5, 1),      // wrong-passcode attempts allowed per address per window
    failWindowMs: int(env.PASSCODE_FAIL_WINDOW_MIN, 15, 1) * 60_000,
    dailyCap: int(env.AI_DAILY_CAP, 200, 1),        // accepted AI calls per UTC day, whole server
    trustProxy: int(env.TRUST_PROXY, 0, 0),         // number of proxies in front of the server (Render: 1)
  };
}
export const liveConfigured = c => c.provider === "anthropic" && !!c.apiKey && !!c.model && !!c.passcode;
