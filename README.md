# PageRelay

_Find it. Get it. Understand it. Pass it on._

## Problem and intention

Educational resources are underused, many learners lack quality learning materials, and there is a sustainability-literacy gap. PageRelay is a hackathon prototype for **UN SDG 12 (Responsible Consumption and Production), Education track**. The intention is to help existing textbooks serve more learners: check what exists, match copies, give teachers AI-drafted help they must approve, and let learners use only approved help. **No measured impact, savings or learning improvement is claimed.** It does not address out-of-school or dropout numbers.

**Adults only. Not approved for use by real children. All records are fictional sample data. Do not enter real personal information.**

## The four spaces (plus Evidence View & demo screens)

- **Teaching Guide (`/guide`):** Turn a permitted page into a draft lesson. Teachers check source-quote highlights in the page, approve/edit/reject each item, export AI test-run logs, and publish approved items.
- **Reading Buddy (`/reader`):** Learners see only published, teacher-approved help whose source quotes were verified. No AI calls and no chat box; learners can save words or flag `"I need help with this"` locally on the device.
- **Book Manager (`/books`):** Five views for school staff—**Access** (30-seat class grid, Access Rate, copy matching, borrowing slips, handovers/returns, sibling confirmation), **Inventory** (editable school stock, copy condition updates, pledge acceptance), **Leak Map** (fixed 120-book sample and Useful Book Rate), **Results** (recorded handovers, open gap, lent-again copies, and current-draft AI review counts), and **Buy-Check Brief** (printable brief and support request).
- **Book Commons (`/demos?tab=Commons`):** A demo shelf of licence-checked resources with staff moderation controls, alongside four additional demo screens (**Pass-It-On**, **Edition Bridge**, **Notices**, and **Bookshop Desk**).
- **Evidence View (`/evidence`):** Displays organiser-supplied global and country education figures (with Nigeria first) to show why national averages cannot replace local school book counts.

A **Demo role switcher** (`Teacher`, `Learner`, `School staff`, `Bookshop`, `Visitor`) changes what the demo shows. **It is not security**: all data sits in the same browser.

## Setup, tests, build

```bash
npm install
npm run dev        # mock AI, no key needed (http://localhost:5173)
npm test           # 229 automated tests across 18 test files (no paid API called)
npm run build      # TypeScript typecheck (app + netlify/) + production bundle
```

## Quick tour (about 5 minutes)

Open the home page (`/`), click **Start guided demo** (`/demo`), and follow the five stops using the top progress bar (**Back** and **Next** switch roles automatically):

1. **Evidence View (`/evidence`):** Inspect global access vs. learning-adjusted years and open the **Nigeria** card (`77%` formal education in 2020, `5.0` LAYS in 2020, `58.1% / 69.9%` primary enrolment in 2010, and `"No data"` / `"Not in these files"` markers).
2. **Book Manager (`/books`):** Access Rate starts at `83.3%` (`25/30`). Click **Suggest matches and reserve**, then **Approve loan** and **Confirm handover** on each loan—Access Rate rises to `96.7%` (`29/30`) only after confirmed handovers.
3. **Teaching Guide (`/guide`):** Click **Load sample passage**, tick **I have the right to use this text**, and click **Generate draft** (`PRE-GENERATED SAMPLE: not live AI` in mock mode).
4. **Approve and publish:** Approve valid items (the Test item with a false quote is blocked from approval), inspect source highlights in the page, and click **Publish lesson**.
5. **Reading Buddy (`/reader`):** Shows only approved, published items; tap a highlighted word or reveal a suggested answer.

Explore **Demo screens** (`/demos`: Commons, Pass-It-On, Edition Bridge, Notices; Bookshop Desk in the `Bookshop` role) or click **Reset all demo data** on the home page.

## What is LIVE, MOCK, DEMO, LATER

| Part                                                                                              | State                                                                                                                                                                    |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Teaching Guide logic: source-quote matching, approve/edit/reject, classroom view, JSON run export | LIVE (works in browser)                                                                                                                                                  |
| AI drafts (default)                                                                               | **MOCK by default**: pre-generated fixtures for the built-in sample passage only, labelled `"PRE-GENERATED SAMPLE: not live AI"`. Other text: `"Live AI is not set up."` |
| Live AI (`netlify/functions/ai.mts`, Anthropic Messages API)                                      | **Written and tested with mocked providers only; not yet run against the real API.** Off unless server env vars and a $\ge 16$-character passcode are set                |
| Evidence View (`/evidence`)                                                                       | Renders charts and 209 country cards when `src/data/evidence.json` is present; otherwise explains that figures are unavailable                                           |
| Reading Buddy (`/reader`)                                                                         | LIVE (published, approved items only; no AI calls; device-only saved words and help flags)                                                                               |
| Book Manager: Access, Inventory, Results, Buy-Check Brief                                         | LIVE on sample data in IndexedDB (Leak Map uses a fixed 120-book sample)                                                                                                 |
| Commons, Pass-It-On, Edition Bridge, Notices, Bookshop Desk                                       | DEMO: fictional records                                                                                                                                                  |
| Role switcher, 5-stop guided demo                                                                 | DEMO                                                                                                                                                                     |
| Page photo/OCR input, real accounts, cloud database, payments, messaging                          | LATER (not built)                                                                                                                                                        |

## Run locally

```bash
npm install
npm run dev                  # frontend at http://localhost:5173 (mock mode, no key needed)
npx netlify-cli dev          # test frontend + Netlify Function (/api/ai) locally with .env
npm test                     # run all 229 unit, component, route, and handler tests
npm run build                # typecheck + build dist/
```

_Note:_ A local Express fallback (`npm run dev:server` / `npm start`) remains in `server/`, while production deployment targets **Netlify Functions**.

Node: tested on **Node 22** (`engines` specifies `>=22`). Use a currently supported LTS release.

## Serverless function & environment variables (Netlify)

Live AI requests go to `POST /api/ai`, handled by `netlify/functions/ai.mts` and `netlify/ai-core/` (`handler.ts`, `anthropic.ts`, `input.ts`, `output.ts`, `prompt.ts`, `limits.ts`).

Set these environment variables **server-side only** in Netlify (never use a `VITE_` prefix):

- `AI_PROVIDER`: `anthropic`
- `AI_API_KEY`: Anthropic API key
- `AI_MODEL`: a current model ID from Anthropic's official documentation (never hardcoded)
- `DEMO_PASSCODE`: random passcode of **at least 16 characters** (compared using `timingSafeEqual`; shorter passcodes return `503`)

If `AI_API_KEY`, `AI_MODEL`, or `DEMO_PASSCODE` is missing (or `DEMO_PASSCODE` is under 16 characters), `/api/ai` returns `503` and the app displays the error without falling back to mock fixtures.

### Protections and limits

- **Platform rate limit:** `netlify/functions/ai.mts` exports `config.rateLimit` (`6` requests per `60 s` per IP and domain), enforced by Netlify before the function runs so wrong passcode guesses are counted.
- **Payload & timeout limits:** `20 KB` max request body (`413`), `1–3,000` character page limit (`400`), `45 s` provider timeout (`504`), and `4,096` max output tokens.
- **Output validation:** Strict JSON and Zod validation (`src/lib/schema.ts`); server assigns item IDs (`m1`, `t1..`, `q1..`) and ignores model-supplied IDs or `isTest` flags. Page text, keys, and passcodes are never logged.
- **Secrets scan config:** `netlify.toml` sets `SECRETS_SCAN_OMIT_KEYS = "AI_PROVIDER,AI_TIMEOUT_MS,AI_MAX_TOKENS,PORT"` for non-secret settings while keeping credential scanning active.

## Deployment (Netlify)

`netlify.toml` builds `dist` with `npm run build` and routes SPA paths (`/* -> /index.html`, status `200`).

1. Push your branch (such as `netlify`) to GitHub and trigger a **Deploy Preview** in Netlify before promoting to production.
2. Verify on the preview URL that `POST /api/ai` returns JSON (`503` or `401`), not `index.html`, and that the 7th request within 60 seconds returns `429`.
3. **Do not deploy live AI publicly or incur API spend without team lead approval**, a provider spending cap, and a $\ge 16$-character `DEMO_PASSCODE`.

## Evidence View data

`npm run evidence` (`scripts/build-evidence.mjs`) generates `src/data/evidence.json` from the four organiser CSVs in `/data/` (files ending in `basic_edu_share.csv`, `gender_edu_gap.csv`, `learning_adjusted_years.csv`, and `out_of_school_children.csv`):

- **18** world formal-education data points (`1820–2020`), **5** LAYS groups (`2020`), **16** of **148** matched entity codes with $\ge 90\%$ formal-education share and $< 7$ LAYS (`2020`), **2018** secondary enrolment figures, and **209** country cards (with **Nigeria** first).
- The generator only copies and arranges values: **no ranking, score, prediction, clustering, or allocation**.
- Keep raw CSVs in `/data/` git-ignored. Confirm with the hackathon organisers before committing `src/data/evidence.json` to a public repository.

## Verification status

- **Automated checks (passing):** TypeScript typecheck (`tsc --noEmit`), production Vite bundle (`npm run build`), and **229 automated tests** (`npm test`) covering state logic, Dexie persistence, Evidence View calculations and rules, Netlify function limits/passcode/output validation, and SSR route smoke checks across every role.
- **Manual checks still required before submission:**
  1. Click through every screen in a real browser (including the 5-stop guided demo).
  2. Check mobile layout at `360 px` width and perform a keyboard-only navigation pass.
  3. Test live AI with a real Anthropic API key on a `3,000`-character page to confirm `MAX_OUTPUT_TOKENS` (`4096`) does not truncate output, and review Anthropic's current Usage Policy for minors.
  4. Verify the OpenStax link licence and date before publishing it in Commons.

## Limitations

- Source quote found does not mean the explanation is correct; teacher review is required.
- Data is stored locally in the browser (IndexedDB) and can be cleared; there is no cloud backup or multi-device sync.
- Platform rate limiting (`6 req / 60 s`) is not a financial spending cap; set a billing limit with the AI provider.
- Typed text only (no camera/OCR input yet). English only. Fictional sample records only.
- Leak Map figures (`120` school-supplied books) are fixed sample values.
- Edition Bridge compares chapter headings only and must not be used for patient care, drug doses, or treatment decisions.
- Bookshop Desk records status only; no payment is processed or verified.

## Source credits

- External link in Commons: https://openstax.org/books/anatomy-and-physiology-2e/pages/preface (link only; no OpenStax content is copied, no partnership is implied, and its licence remains unpublished until verified by a team member).
- Anthropic Messages API (live mode): see official Anthropic documentation.
- Open-source libraries: React, Vite, Tailwind CSS, React Router, Dexie, Zod, Recharts, Vitest, each under its own licence.
- All other names, records, and quotes are fictional.
