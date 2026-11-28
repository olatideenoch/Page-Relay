import { afterEach, describe, expect, test, vi } from "vitest";
import { LiveProvider } from "./ai";
import { SAMPLE_OUTPUT } from "./fixtures";

const reply = (body: unknown, status = 200) => vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(typeof body === "string" ? body : JSON.stringify(body), { status })));
const run = () => LiveProvider.generate({ page: "Plants make food.", missedWords: [], passcode: "x" });
afterEach(() => vi.unstubAllGlobals());

describe("Part 1: live AI errors say what actually went wrong", () => {
  test("a network failure says it could not reach live AI", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("network"))); const r = await run();
    expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/could not reach/i);
  });
  test("a cut-off reply (detected by the server) is shown as cut off, not as unreachable", async () => {
    reply({ error: "The AI reply was cut off before it finished. Try a shorter page." }, 502); const r = await run();
    expect(r.ok).toBe(false); if (!r.ok) { expect(r.error).toMatch(/cut off/i); expect(r.error).not.toMatch(/could not reach/i); }
  });
  test("valid JSON in the wrong shape is reported as the wrong format", async () => {
    reply({ output: { hello: "world" } }); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/wrong format/i);
  });
  test("the old { raw } reply shape is not trusted", async () => {
    reply({ raw: JSON.stringify(SAMPLE_OUTPUT) }); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/wrong format/i);
  });
  test("the platform rate limit (429, not our JSON) says to wait", async () => {
    reply("Too Many Requests", 429); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) { expect(r.error).toMatch(/too many requests/i); expect(r.error).not.toMatch(/\(429\)/); }
  });
  test("a non-JSON body is reported as unreadable", async () => {
    reply("<html>oops</html>"); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/unreadable/i);
  });
  test("the server's own error message is shown", async () => {
    reply({ error: "Wrong or missing demo passcode." }, 401); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toBe("Wrong or missing demo passcode.");
  });
  test("a good reply passes", async () => { reply({ output: SAMPLE_OUTPUT }); expect((await run()).ok).toBe(true); });
});
