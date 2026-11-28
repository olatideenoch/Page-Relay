// Limits for the live-AI function. Plain numbers, so tests and the handler share one source of truth.
// NOTE: the platform rate limit (6 requests per 60 s per IP) cannot live here. Netlify reads it from the
// literal `config` export in netlify/functions/ai.mts, so keep the two in step (a test checks this).
export const MAX_PAGE_CHARS = 3000;
export const MAX_WORDS = 30;
export const MAX_WORD_CHARS = 40;
export const MAX_BODY_BYTES = 20_000; // 3,000 chars of page text plus words, passcode and JSON overhead, with room to spare
export const MIN_PASSCODE_LENGTH = 16; // a long random passcode is required: platform rate limiting is not complete protection
// Netlify's synchronous limit is 60 s and cannot be changed (checked in the current Netlify docs). Leave a margin.
export const AI_TIMEOUT_MS = 45_000;
// UNTESTED against a long page with a real key (none was available). Stage 8 must test this with a 3,000-character page.
export const MAX_OUTPUT_TOKENS = 4096;
