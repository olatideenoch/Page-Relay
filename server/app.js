import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createHash, timingSafeEqual } from "node:crypto";
import { liveConfigured } from "./config.js";
import { createDailyCap, createWindowLimiter } from "./limits.js";
import { AIOutputSchema, withIds } from "./schema.js";
import { AIError } from "./anthropic.js";

const same = (a, b) => timingSafeEqual(createHash("sha256").update(String(a)).digest(), createHash("sha256").update(String(b)).digest());

/** Builds the app. `provider` and `now` can be replaced in tests, so tests never call a paid API. */
export function createApp({ config, provider, distDir, now = Date.now }) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);
  app.use((req, res, next) => { res.set("X-Content-Type-Options", "nosniff"); next(); });

  const general = createWindowLimiter({ max: config.rateMax, windowMs: config.rateWindowMs, now });
  const fails = createWindowLimiter({ max: config.failMax, windowMs: config.failWindowMs, now });
  const daily = createDailyCap({ cap: config.dailyCap, now });
  const fail = (res, status, error, retry) => { if (retry) res.set("Retry-After", String(retry)); return res.status(status).json({ error }); };

  app.get("/api/health", (req, res) => res.json({ status: "ok", liveAiConfigured: liveConfigured(config) }));

  // 1. rate limit FIRST (every request counts, right or wrong), 2. parse, 3. setup, 4. passcode lockout, 5. passcode, 6. input, 7. daily cap
  const rateGate = (req, res, next) => { const r = general.take(req.ip); return r.ok ? next() : fail(res, 429, "Too many requests. Wait a minute and try again.", r.retryAfterSec); };
  app.post("/api/ai", rateGate, express.json({ limit: config.bodyLimit }), async (req, res) => {
    const b = req.body;
    if (!b || typeof b !== "object" || Array.isArray(b)) return fail(res, 400, "Send a JSON body.");
    if (!liveConfigured(config)) return fail(res, 503, "Live AI is not configured on this server.");
    const lock = fails.blocked(req.ip);
    if (!lock.ok) return fail(res, 429, "Too many wrong passcode attempts. Try again later.", lock.retryAfterSec);
    if (typeof b.passcode !== "string" || !same(b.passcode, config.passcode)) { fails.record(req.ip); return fail(res, 401, "Wrong or missing demo passcode."); }

    const page = typeof b.page === "string" ? b.page.trim() : "";
    if (!page || page.length > config.maxPageChars) return fail(res, 400, `Text must be 1-${config.maxPageChars} characters.`);
    const words = b.missedWords ?? [];
    if (!Array.isArray(words) || words.length > 30 || words.some(w => typeof w !== "string" || w.length > 40)) return fail(res, 400, "Missed words must be a list of up to 30 short strings.");
    if (!daily.tryConsume()) return fail(res, 429, "The daily limit for live AI has been reached. Try again tomorrow.");

    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), config.timeoutMs);
    try {
      const { text, stopReason } = await provider.generate({ page, missedWords: words, signal: ctl.signal });
      if (stopReason === "max_tokens") return fail(res, 502, "The AI reply was cut off because it reached the output limit. Try a shorter page.");
      let json;
      try { json = JSON.parse(String(text).replace(/```json|```/g, "").trim()); } catch { return fail(res, 502, "The AI returned a reply that was not valid JSON (it may have been cut off). Try again."); }
      const parsed = AIOutputSchema.safeParse(json);
      if (!parsed.success) return fail(res, 502, "The AI returned output in the wrong format. Try again.");
      return res.json({ raw: JSON.stringify(withIds(parsed.data)) });
    } catch (e) {
      if (ctl.signal.aborted) return fail(res, 504, "The AI service timed out. Try again.");
      if (e instanceof AIError) return fail(res, e.status, e.message);
      console.error("AI call failed:", e?.name ?? "error"); // never log page text, passcodes or keys
      return fail(res, 502, "The AI service failed. Try again.");
    } finally { clearTimeout(timer); }
  });
  app.all("/api/ai", (req, res) => fail(res, 405, "Use POST."));
  app.use("/api", (req, res) => fail(res, 404, "Not found.")); // unknown /api routes are JSON, never the web page

  const index = distDir && path.join(path.resolve(distDir), "index.html");
  if (index && fs.existsSync(index)) { app.use(express.static(path.resolve(distDir))); app.get("/{*splat}", (req, res) => res.sendFile(index)); }
  else app.get("/{*splat}", (req, res) => res.status(404).type("text").send("The app has not been built. Run npm run build, or use the Vite dev server."));

  app.use((e, req, res, next) => {
    if (res.headersSent) return next(e);
    const status = e?.status ?? e?.statusCode;
    if (status === 413) return fail(res, 413, "The request is too large.");
    if (status >= 400 && status < 500) return fail(res, 400, "Bad request.");
    console.error("Server error:", e?.name ?? "error");
    return fail(res, 500, "Something went wrong on the server.");
  });
  return app;
}
