# PageRelay
*Find it. Get it. Understand it. Pass it on.* The name is a proposal: change `APP_NAME` in `src/lib/constants.ts`.

## Problem and intention
Educational resources are underused, many learners lack quality learning materials, and there is a sustainability-literacy gap. PageRelay is a hackathon prototype for **UN SDG 12 (Responsible Consumption and Production), Education track**. The intention is to help existing textbooks serve more learners: check what exists, match copies, give teachers AI-drafted help they must approve, and let learners use only approved help. **No measured impact, savings or learning improvement is claimed.** It does not address out-of-school or dropout numbers.

**Adults only. Not approved for use by real children. All records are fictional sample data. Do not enter real personal information.**

## The four spaces
Teaching Guide, Reading Buddy, Book Manager, Book Commons (plus four more demo screens). A "Demo role switcher" changes the demo view. **It is not security**: all data sits in the same browser.

## Setup, tests, build
```
npm install
npm run dev        # mock AI, no key needed
npm test           # 92 tests at the last full run, plus the Stage 1 function tests (re-run to get the new total)
npm run build      # typecheck + production bundle
```

## Quick tour (about 5 minutes)
Open the home page, click **Start guided demo**, and follow the five steps (each button switches role and opens the screen):
1. Book Manager: Access Rate 83.3% (25/30). 2. Suggest, approve, confirm handover: 96.7%. 3. Teaching Guide: load sample, tick rights, generate (pre-generated sample). 4. Approve items (the Test item is blocked), publish. 5. Reading Buddy shows only approved items.
Then try **Demo screens** (Commons, Pass-It-On, Edition Bridge, Notices; Bookshop Desk in the Bookshop role). "Reset all demo data" is on the home page.

## What is LIVE, MOCK, DEMO, LATER
| Part | State |
|---|---|
| Teaching Guide logic: source check, approve/edit/reject, publish, classroom view | LIVE (works in app) |
| AI drafts | **MOCK by default**: pre-generated fixtures for the built-in sample passage only, with a large "PRE-GENERATED SAMPLE: not live AI" badge. Other text: "Live AI is not set up." |
| Live AI (Netlify Function `/api/ai`, Anthropic Messages API) | **Hardened and tested with a mocked AI; never run against the real API** (no key yet). Off unless server env vars are set |
| Reading Buddy | LIVE (published, approved items only; no AI; device-only saved words and help flags) |
| Book Manager: Leak Map, access matching, loans, support request, Buy-Check Brief | LIVE on sample data |
| Commons, Pass-It-On, Edition Bridge, Distribution Notices, Bookshop Desk | DEMO: fictional records |
| Role switcher, guided demo | DEMO |
| Page photo input, real accounts, real database, payments, messaging | LATER (not built) |

## Deployment (Netlify)
1. Put the project in a Git repository (`.env` is git-ignored; never commit keys).
2. In Netlify: New site from Git. Build command `npm run build`, publish directory `dist` (already in `netlify.toml`). The function is `netlify/functions/ai.mts`, served at `/api/ai`.
3. **To keep live AI OFF (recommended for the public site):** leave `AI_API_KEY`, `AI_MODEL` and `DEMO_PASSCODE` unset. The function then answers 503 and the app shows the failure; it never silently falls back to the mock.
4. To enable live AI for a demo: set `AI_PROVIDER=anthropic`, `AI_API_KEY`, `AI_MODEL` and `DEMO_PASSCODE` in Netlify's environment settings (server-side only, never a `VITE_` name). `DEMO_PASSCODE` must be a long random value of **at least 16 characters** (the function refuses a shorter one). First read Anthropic's current API documentation and usage policy, including its rules for services used by minors. Choose the model name from the current docs. Share the passcode only with the team. Ask the team lead to set a **spending limit** with the AI provider if one is offered: the rate limit below is not a spending cap.
5. **Rate limit (platform):** the function's exported `config` in `netlify/functions/ai.mts` sets 6 requests per 60 seconds per IP and domain. It runs before the function, so wrong passcode guesses are counted. Netlify says enforcement can start up to 10 seconds late, so this is **not complete protection**. It must be checked on a **deploy preview** (the deploy log should accept the rule, and repeated wrong passcodes should end in 429). A local run does not enforce it.
6. Local live test: copy `.env.example` to `.env`, fill it, run `npm run dev:live`.
The Google Gemini API is deliberately **not** used.

## Limitations
- Source found does not mean the explanation is correct; teacher review is required.
- Data is stored only in this browser (IndexedDB) and can be lost. No backup or sync.
- Rate limit is Netlify's platform rule (6 requests per 60 s per IP): not complete protection, not a spending cap, and not enforced by a local run. Text limit 3,000 characters; request body limit 20 KB; output limit 4,096 tokens (not yet tested with a long page and a real key).
- Typed text only (no photo input). English only. Sample data only.
- The Leak Map figures are fixed sample values.
- Edition Bridge compares headings only and must not be used for patient care, drug doses or treatment decisions.
- Bookshop Desk records status only; no payment is processed or verified.


## Source credits
- External link in Commons: https://openstax.org/books/anatomy-and-physiology-2e/pages/preface. A link only. No OpenStax content is copied, no partnership is implied, and its licence still needs a human check (it stays unpublished until a team member records the licence and date).
- Anthropic Messages API (live mode): check the current official documentation.
- Open-source libraries: React, Vite, Tailwind CSS, React Router, Dexie, Zod, Recharts, Vitest, each under its own licence.
- All other names, records and quotes are fictional.
