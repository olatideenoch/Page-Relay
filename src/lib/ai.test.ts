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
  test("a cut-off reply is reported as incomplete, not as unreachable", async () => {
    reply({ raw: '{"mainIdea":{"id":"m1","sourceQuote":"Plants make food.","text":"Plants make their' }); const r = await run();
    expect(r.ok).toBe(false); if (!r.ok) { expect(r.error).toMatch(/cut off|incomplete/i); expect(r.error).not.toMatch(/could not reach/i); }
  });
  test("valid JSON in the wrong shape is reported as the wrong format", async () => {
    reply({ raw: JSON.stringify({ hello: "world" }) }); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/wrong format/i);
  });
  test("a non-JSON body is reported as unreadable", async () => {
    reply("<html>oops</html>"); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toMatch(/unreadable/i);
  });
  test("the server's own error message is shown", async () => {
    reply({ error: "Wrong or missing demo passcode." }, 401); const r = await run(); expect(r.ok).toBe(false); if (!r.ok) expect(r.error).toBe("Wrong or missing demo passcode.");
  });
  test("a good reply passes", async () => { reply({ raw: JSON.stringify(SAMPLE_OUTPUT) }); expect((await run()).ok).toBe(true); });
});
