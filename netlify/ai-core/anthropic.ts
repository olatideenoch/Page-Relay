// The only place that talks to the AI provider (Anthropic Messages API).
// Request format, headers and stop_reason values were checked against the current Anthropic docs (28 Nov 2026).
// The model name comes from AI_MODEL: choose it from the current docs, do not hard-code one here.
export type ProviderResult =
  | { ok: true; text: string; stopReason: string | null }
  | { ok: false; kind: "timeout" | "network" | "status" | "unreadable" | "empty"; status?: number };

export type ProviderArgs = { apiKey: string; model: string; system: string; user: string; maxTokens: number; timeoutMs: number; fetchImpl: typeof fetch };

export async function callAnthropic(a: ProviderArgs): Promise<ProviderResult> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), a.timeoutMs);
  try {
    const r = await a.fetchImpl("https://api.anthropic.com/v1/messages", {
      method: "POST", signal: ctl.signal,
      headers: { "content-type": "application/json", "x-api-key": a.apiKey, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: a.model, max_tokens: a.maxTokens, system: a.system, messages: [{ role: "user", content: a.user }] }),
    });
    if (!r.ok) return { ok: false, kind: "status", status: r.status };
    let d: { content?: unknown; stop_reason?: unknown };
    try { d = await r.json(); } catch { return { ok: false, kind: "unreadable" }; }
    const blocks = Array.isArray(d?.content) ? (d.content as { type?: unknown; text?: unknown }[]) : [];
    const block = blocks.find(b => b?.type === "text" && typeof b.text === "string");
    const stopReason = typeof d?.stop_reason === "string" ? d.stop_reason : null;
    if (!block || !(block.text as string).trim()) return stopReason === "max_tokens" || stopReason === "refusal" ? { ok: true, text: "", stopReason } : { ok: false, kind: "empty" };
    return { ok: true, text: block.text as string, stopReason };
  } catch (e) {
    return { ok: false, kind: (e as Error)?.name === "AbortError" ? "timeout" : "network" };
  } finally { clearTimeout(timer); }
}
