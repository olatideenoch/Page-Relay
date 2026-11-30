# PageRelay

**Find it. Get it. Understand it. Pass it on.**

A hackathon prototype by **Team Nexa** for the **10Alytics Global Hackathon 2026**: Education track, **UN Sustainable Development Goal 12 (Responsible Consumption and Production)**.

**Live demo:** https://page-relay.netlify.app · **Code:** https://github.com/olatideenoch/Page-Relay

> **Prototype notice:** for adults only and not approved for use by real children. All school, learner and book records are fictional sample data. Do not enter real personal information.

## Team Nexa

| Name | Role |
|---|---|
| Olatide Enoch | Team Lead |
| Abdullah Damilola Abdurahmon | Backend Developer |
| Gabriel Ojodale Samuel | Data Analyst |

## The problem

A school may hold suitable books while some learners still cannot use one when they need it. Owning, storing or donating a book does not mean it reaches a learner or gets used.

PageRelay is designed to help existing textbooks serve more learners: check what is already available, match suitable copies to the learners who need them, help teachers prepare support they have checked, and keep useful resources in circulation.

## The four spaces

| Space | What it does |
|---|---|
| **Book Manager** | Shows who has a usable book, matches existing copies to open needs, and records handovers |
| **Teaching Guide** | Drafts help for a textbook page. The teacher approves, edits or rejects each item before publishing |
| **Reading Buddy** | Shows learners only the help their teacher has approved and published |
| **Book Commons** | A demo community space for licence-checked resources and book sharing |

**Evidence View** (`/evidence`) is a supporting page that shows national education figures. It is not a fifth space.

## Try it in about 5 minutes

Open the home page, click **Start guided demo** and follow the five steps. Each step switches to the right demo role.

1. **Evidence View:** see what national figures can and cannot tell us.
2. **Book Manager:** the sample class starts at an **Access Rate of 83.3% (25 of 30)**. Click **Suggest matches and reserve**; the rate does not change. Approve each loan and confirm each handover. After four handovers it is **96.7% (29 of 30)**, and one need stays open.
3. **Teaching Guide:** click **Load sample passage**, tick the rights box and click **Generate draft**. This is a saved sample, labelled *pre-generated, not live AI*. Approve some items (the planted Test item cannot be approved), then click **Publish lesson**.
4. **Reading Buddy:** only the approved, published items appear.
5. **Book Commons:** browse the demo shelf of resources.

The invented class has 30 learners: 20 own a copy, 5 share with a sibling (confirmed for class and homework) and 5 need one. **These figures illustrate how the app works. They are not results from a real school.**

More demo screens: Pass-It-On, Edition Bridge, Distribution Notices and Bookshop Desk (shown to the Bookshop role). **Reset all demo data** is on the home page.

The **Demo role switcher** only changes what the demo shows. It is not security.

## What works today

| Part | Status |
|---|---|
| Book Manager: inventory, access matching, loans, support request, Buy-Check Brief | **Working** on sample data |
| Book Manager: Leak Map | **Working display** of a separate, fixed sample of 120 book types. Inventory edits do not change it |
| Teaching Guide: quote check, approve, edit, reject, publish, classroom view | **Working** |
| Reading Buddy: approved items, saved words, help flags | **Working**, stored on the device. It uses no AI |
| AI drafts, default mode | **Saved sample** for the built-in passage only. No live AI is used |
| AI drafts, live mode on the Netlify deployment | **Not working yet.** The function and the app expect different reply formats, so a successful AI reply is rejected. It has not been run with a real API key |
| Evidence View | **Working**, using a data snapshot built from the organiser files |
| Book Commons, Pass-It-On, Edition Bridge, Distribution Notices, Bookshop Desk | **Demo** with fictional records. Pass-It-On offers are not linked to Book Manager inventory |
| Accounts, shared database, verified givers, alumni recommendations and mentoring, file sharing, page photo input, messaging, payments | **Planned.** Not built |

The quote check confirms that an item's quoted text appears on the page. It **does not** confirm that the explanation is correct, so teacher review is required.

## What the data shows

From the files supplied by the hackathon organisers:

- The share of the world population with basic education rose from **17.2% in 1820 to 87% in 2020**.
- Learning-adjusted years of schooling average **10.8 in high-income countries** and **4.3 in low-income countries**. Nigeria's figure is **5.0 (2020)**.
- In 2018, the secondary education figures for Sub-Saharan Africa were **34.0% (female) and 37.2% (male)**, compared with about **66.3%** for both worldwide.
- About **257 million** children, adolescents and youth of primary and secondary school age were out of school worldwide in **2019**.

**Limits:** the files do not name their original publisher. We found no measure of textbook access or use in them, so they cannot show which school needs which book, or show that PageRelay improves learning. PageRelay does not claim to reduce out-of-school or dropout numbers. The out-of-school figure comes from our analysis of the files and is not part of the app's data snapshot. If you total that dataset, use only the `World` row: adding every row counts the same people more than once.

## SDG 12: intended contribution

These are goals for a future pilot. **No impact has been measured.**

| Target | How PageRelay aims to contribute |
|---|---|
| 12.2 Efficient use of resources | Get more use from books that already exist |
| 12.5 Reduce waste through prevention and reuse | Support lending, return and reuse |
| 12.7 Sustainable public procurement | Check existing stock before buying. This applies where public bodies buy books |
| 12.8 Awareness for sustainable development | Add an optional, teacher-approved sustainability link where the page supports one |

A pilot could measure the access rate before and after, the number of confirmed handovers, the books returned and lent again, and the purchases reviewed against existing stock.

## Technology

- **App:** React 18, TypeScript, Vite 5, Tailwind CSS 4, React Router
- **Storage:** IndexedDB through Dexie. Records stay in one browser
- **Validation and charts:** Zod, Recharts
- **Deployment:** Netlify static site with one Netlify Function (`/api/ai`)
- **Local server:** Express 5, an alternative to the function
- **AI format:** Anthropic Messages API
- **Tests:** Vitest

| Folder | Contents |
|---|---|
| `src/` | The React app and its logic |
| `netlify/functions/`, `netlify/ai-core/` | The live AI function used on Netlify |
| `server/` | The Express server for local or self-hosted use |
| `scripts/` | The Evidence View data builder |
| `docs/` | Project details document |

## Run it locally

Requires Node.js 22 or later. Use a version that is still supported.

```bash
npm install
npm run dev          # app at http://localhost:5173, sample mode, no API key needed
npm test             # automated tests, no paid API calls
npm run build        # type check and production build
```

To use the Express server during development, run `npm run dev:server` in a second terminal. It runs at `http://localhost:8787`, and the Vite app sends `/api` requests to it.

To serve the built app from Express, run `npm run build` and then `npm start`.

## Live AI settings

Sample mode needs no settings. Keep API keys on the server: never commit them, and never use a `VITE_` prefix for them. For local Express development, put the settings in a `.env` file in the project root (Git ignores it). On Netlify, add them as environment variables and redeploy.

| Variable | Purpose |
|---|---|
| `AI_PROVIDER` | `anthropic` (the default and only supported value) |
| `AI_API_KEY` | Your API key |
| `AI_MODEL` | A current model name from the provider's documentation |
| `DEMO_PASSCODE` | Passcode required for live AI. **At least 16 characters on Netlify.** Use a long random value |

If a required setting is missing, live AI stays off and the app shows an error. It does not silently switch to the sample.

### Netlify function (deployed setup)

- Rate limit: 6 requests per 60 seconds for each IP address and domain. Netlify says enforcement can start up to 10 seconds late, so this is not complete protection.
- Page text up to 3,000 characters, up to 30 missed words, and a request size limit.
- 45-second timeout for the AI request.
- Replies are checked against a fixed format, cut-off replies are rejected, and the server assigns item IDs.
- The Netlify function has **no daily usage cap** and **no wrong-passcode lockout**. Set a spending limit with your AI provider.

### Express server only

These optional settings do **not** apply to Netlify (defaults in brackets): `PORT` (8787), `TRUST_PROXY` (0), `RATE_MAX_PER_MIN` (20), `PASSCODE_FAIL_MAX` (5), `PASSCODE_FAIL_WINDOW_MIN` (15), `AI_DAILY_CAP` (200), `AI_TIMEOUT_MS` (25000), `AI_MAX_TOKENS` (4096). Its limits are held in memory and reset when the server restarts.

The Express server has been tested with a fake AI provider only. When hosting it yourself, set `NODE_ENV=production` and set `TRUST_PROXY` to match the number of proxies in front of it.

## Deploy to Netlify

`netlify.toml` sets the build command (`npm run build`), the published folder (`dist`) and the page redirect for app routes. Connect the repository to Netlify to build it. The site works in sample mode without any AI settings.

## Evidence View data

The app reads `src/data/evidence.json`, which is included in this repository. To rebuild it, put the four organiser CSV files in `data/` (ignored by Git) and run:

```bash
npm run evidence
```

The file names must end with `basic_edu_share.csv`, `gender_edu_gap.csv`, `learning_adjusted_years.csv` and `out_of_school_children.csv`. The script copies and arranges values. It does not score, rank, predict or allocate anything.

The original publisher and the permission to republish these values still need to be confirmed with the organisers.

## Privacy and safety

- A live AI request sends the page text and the words marked as missed to the app's server, which passes them to the AI provider. The demo passcode goes to the app's server only.
- The app adds no learner names or learner records to that request. Do not put personal information in the page text.
- The app's code does not log page text, passcodes or API keys. Hosting and AI providers have their own data policies.
- Use only text you have the right to use.
- Before any use involving children, review the AI provider's current usage policy and the rules for services used by minors, along with consent and data protection requirements.

## Testing

Checked on **30 November 2026** at commit `445a5c2`, using Node 22:

- **239 automated tests passed and 1 was skipped.**
- The type check and production build succeeded.

The AI tests use a fake provider. Passing tests do not show that live AI works: they do not currently catch the reply format mismatch described above. These checks also do not verify the deployed site, its rate limit, accessibility, or use on real devices.

## Limitations

- Records are stored only in the browser. There is no backup or sync.
- English, typed text only, up to 3,000 characters for AI drafts.
- A matching quote does not make an explanation correct.
- Edition Bridge compares headings only. Do not use it for patient care, drug doses or treatment decisions.
- Bookshop Desk records a status only. It does not process or verify payment.
- The prototype has not been piloted in a school.

## Next steps

1. Fix the live AI reply format, add a test that covers the function and the app together, and test with a real key.
2. Add accounts, a shared database and verified roles.
3. Link Pass-It-On offers to Book Manager inventory.
4. Test with teachers and run a small, approved school pilot.
5. Build the planned Book Commons community features with moderation.

## Credits

- The Book Commons demo links to the [OpenStax *Anatomy and Physiology 2e* preface](https://openstax.org/books/anatomy-and-physiology-2e/pages/preface). No OpenStax content is copied and no partnership is implied. Its licence still needs a human check.
- Fonts: Literata and Atkinson Hyperlegible, packaged by Fontsource.
- Built with open-source software including React, Vite, Tailwind CSS, React Router, Dexie, Zod, Recharts, Express and Vitest, each under its own licence.
- Other names, records and quotes in the demo are fictional.
