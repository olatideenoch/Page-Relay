// In-memory limits. They reset when the server restarts, and each server instance counts separately.
export function createWindowLimiter({ max, windowMs, now = Date.now }) {
  const hits = new Map();
  const live = (key, t) => { const arr = (hits.get(key) ?? []).filter(x => t - x < windowMs); if (arr.length) hits.set(key, arr); else hits.delete(key); return arr; };
  const sweep = t => { if (hits.size > 5000) for (const k of hits.keys()) live(k, t); if (hits.size > 5000) hits.clear(); };
  return {
    /** Counts this attempt. ok=false once the window is full. */
    take(key) { const t = now(); sweep(t); const arr = live(key, t); if (arr.length >= max) return { ok: false, retryAfterSec: Math.ceil((windowMs - (t - arr[0])) / 1000) }; hits.set(key, [...arr, t]); return { ok: true }; },
    blocked(key) { const t = now(); const arr = live(key, t); return arr.length >= max ? { ok: false, retryAfterSec: Math.ceil((windowMs - (t - arr[0])) / 1000) } : { ok: true }; },
    record(key) { const t = now(); hits.set(key, [...live(key, t), t]); },
  };
}
export function createDailyCap({ cap, now = Date.now }) {
  let day = "", used = 0;
  return { tryConsume() { const d = new Date(now()).toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; } if (used >= cap) return false; used += 1; return true; } };
}
