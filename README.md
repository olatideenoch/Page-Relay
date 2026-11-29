# PageRelay
*Find it. Get it. Understand it. Pass it on.* 

## Problem and intention
Educational resources are underused, many learners lack quality learning materials, and there is a sustainability-literacy gap. PageRelay is a hackathon prototype for **UN SDG 12 (Responsible Consumption and Production), Education track**. The intention is to help existing textbooks serve more learners: check what exists, match copies, give teachers AI-drafted help they must approve, and let learners use only approved help. **No measured impact, savings or learning improvement is claimed.** It does not address out-of-school or dropout numbers.

**Adults only. Not approved for use by real children. All records are fictional sample data. Do not enter real personal information.**

## The four spaces
Teaching Guide, Reading Buddy, Book Manager, Book Commons (plus four more demo screens). A "Demo role switcher" changes the demo view. **It is not security**: all data sits in the same browser.

## Setup, tests, build
```
npm install
npm run dev        # mock AI, no key needed
npm test           # logic and route checks (organiser-data checks need the generated dataset)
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
| Live AI (Express server, Anthropic Messages API) | **Written and tested with a fake provider only; never run against the real API.** Off unless server env vars are set |
| Evidence View (`/evidence`) | Shows organiser figures when the generated dataset is present; otherwise explains that data is unavailable |
| Reading Buddy | LIVE (published, approved items only; no AI; device-only saved words and help flags) |
| Book Manager: Leak Map, access matching, loans, support request, Buy-Check Brief | LIVE on sample data |
| Commons, Pass-It-On, Edition Bridge, Distribution Notices, Bookshop Desk | DEMO: fictional records |
| Role switcher, guided demo | DEMO |
| Page photo input, real accounts, real database, payments, messaging | LATER (not built) |

## Run locally
```
npm install
npm run dev           # frontend at http://localhost:5173 (proxies /api to the server)
npm run dev:server    # second terminal: Express on http://localhost:8787 (reads .env in development only)
npm test              # all tests (no paid API is ever called)
npm run build && npm start   # production: one Node server serves the built app and /api
```
Node: tested on **Node 22**. Node's release schedule (checked 29 Nov 2026): Node 26 entered LTS in October 2026, Node 24 is in maintenance, Node 22 is maintenance until April 2027. Use a currently supported LTS; `engines` says `>=22`.

## Server settings (environment variables, server-side only)
`AI_PROVIDER` (`anthropic`), `AI_API_KEY`, `AI_MODEL` (a current model name from Anthropic's docs; never hardcoded), `DEMO_PASSCODE`. Optional: `PORT`, `TRUST_PROXY` (number of proxies in front; **1 on Render**), `RATE_MAX_PER_MIN` (20), `PASSCODE_FAIL_MAX` (5) and `PASSCODE_FAIL_WINDOW_MIN` (15), `AI_DAILY_CAP` (200), `AI_TIMEOUT_MS` (25000), `AI_MAX_TOKENS` (4096). See `.env.example`. Never use a `VITE_` prefix for these.
If `AI_API_KEY`, `AI_MODEL` or `DEMO_PASSCODE` is missing, live AI is off: `/api/ai` answers 503 and the app shows the failure. It never falls back to the mock.
The Netlify build excludes only `AI_PROVIDER`, `AI_TIMEOUT_MS`, `AI_MAX_TOKENS`, and `PORT` from exact-value secret matching because they are non-secret settings with values that can appear in code or documentation. Credential scanning remains enabled.
**Limits are in memory:** they reset when the server restarts, and each server instance counts separately. Rate limiting runs before the passcode check; wrong passcodes lock an address out after 5 tries per 15 minutes; a whole-server daily cap limits accepted AI calls. `AI_MAX_TOKENS` was chosen without a live test on a long page: test one before relying on it. Before enabling live AI, read Anthropic's current Usage Policy and its rules for services used by minors. Page text is never logged.

## Deployment (Express on one web service; not deployed yet)
One Node web service serves the built `dist` folder, a fallback for React routes, and `/api`. Render is one option (check its current terms: free web services sleep after about 15 minutes without traffic and can take about a minute to wake). Settings: build `npm ci && npm run build`, start `npm start`, environment `NODE_ENV=production`, `TRUST_PROXY=1`, plus the variables above. **Do not deploy or spend money without team approval.** Keep live AI off on a public link unless `DEMO_PASSCODE` is set.

## Evidence View data
`npm run evidence` generates `src/data/evidence.json` from the four organiser CSVs in `data/` (files ending `basic_edu_share.csv`, `gender_edu_gap.csv`, `learning_adjusted_years.csv`, `out_of_school_children.csv`). Both the inputs and generated snapshot are git-ignored. The build does not need either file set: without the snapshot, Evidence View explains that figures are unavailable and still links to Book Manager. If the snapshot is present at build time, its values are included in the public app; get the organisers' permission before committing it or including it in a deployment. The generator only copies and arranges values: no ranking, score, prediction, clustering or allocation.

## Final bug check (what was and was not verified)
Run and passing: TypeScript typecheck, production build, 145 automated tests (all 18 spec tests are covered by logic tests or by the Reading Buddy file check; the route render check confirms every page renders for the right role, shows the required labels, and shows a clear notice when a space is outside the role).
**Not done (needs a person):** clicking through the app in a real browser; checking the layout at 360 px wide; a keyboard-only walk (labels, focus outline, skip link and button sizes are in place but unchecked by eye); running live AI against the real API; a real deployment. Please do these before submitting.

## Limitations
- Source found does not mean the explanation is correct; teacher review is required.
- Data is stored only in this browser (IndexedDB) and can be lost. No backup or sync.
- AI rate limit is in-memory per server instance (best effort). Text limit 3,000 characters.
- Typed text only (no photo input). English only. Sample data only.
- The Leak Map figures are fixed sample values.
- Edition Bridge compares headings only and must not be used for patient care, drug doses or treatment decisions.
- Bookshop Desk records status only; no payment is processed or verified.


## Source credits
- External link in Commons: https://openstax.org/books/anatomy-and-physiology-2e/pages/preface. A link only. No OpenStax content is copied, no partnership is implied, and its licence still needs a human check (it stays unpublished until a team member records the licence and date).
- Anthropic Messages API (live mode): check the current official documentation.
- Open-source libraries: React, Vite, Tailwind CSS, React Router, Dexie, Zod, Recharts, Vitest, each under its own licence.
- All other names, records and quotes are fictional.
