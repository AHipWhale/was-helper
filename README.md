# was-helper

A laundry app for one person. You record each piece of clothing and household textile once — photo, color group, maximum wash temperature, fabric type — and from then on the app sorts your dirty laundry into safe loads and tells you which program to run on your own washing machine, at what temperature.

It exists because care labels are small, faded or cut off, and because the information on them is static but had to be looked up again at every wash. The last straw was a light-blue Uniqlo chino whose label says *"wash dark colors separately"*. That line is on garments of every color; it is general advice to keep darks away from lights, not an instruction to wash this pair on its own. The app is built so that such a pair simply goes in with the other light items.

The app runs entirely in the browser. There is no server, no account and no sync. The interface is in Dutch.

<!-- Screenshot: the owner should add one here, e.g. of the Kast or Ladingen screen on an iPhone. -->

**Live app:** https://ahipwhale.github.io/was-helper/

On an iPhone, install it to the home screen (Safari → Share → *Zet op beginscherm*) and use it from there. Safari deletes all of a site's stored data after seven days without a visit; an app launched from the home screen is exempt from that clean-up. That exemption is a heuristic, not a guarantee, which is why the export exists (see [Data and privacy](#data-and-privacy)). Data entered in Safari does not move over to the installed app by itself.

## What it does

**Kast (closet).** Every item has a photo, a name, a category, a color group (white, light, dark, red & bright), a maximum temperature, a fabric class and a few label flags. You can search by name and filter by color, category and clean/dirty. Photos are scaled down to 320 px before they are stored, so a hundred items stay a few megabytes.

**Wasmand (basket).** Put an item in the basket with one tap. Each item keeps a wear count since its last wash.

**Verschonen (refresh rhythm).** Towels and bed linen are not worn and thrown in a basket; they go straight back on the rail or the bed. For those you set an interval — the app suggests 7 days for towels and 14 for bedding — and an overview shows what is due or overdue, with a *Verschoond* button that resets the clock.

**Ladingen (loads).** The planner groups the basket into loads: colors are never mixed, items marked "wash separately" get a load of their own, and items that may not go in the machine go to a hand-wash load. Each load gets the lowest maximum temperature and the most fragile fabric class of its items, because the temperature on a label is a maximum, never a minimum. The app then picks a program from your machine's program list and shows alternatives. It warns when one item drags a whole load down (for example a shirt forcing towels from 60 °C to 30 °C) and offers to split it off, but never splits on its own. Marking a load as washed resets the items.

**Back-up.** Export everything — items with their photos, the program list and the loads — to a single JSON file, and import it again, either merged by id or replacing everything. A file from another app, a damaged file or a file from a newer app version is refused with a message, and nothing is changed.

**Label scanner (optional).** Photograph a care label and Google's Gemini fills in the washing instructions; if the item already has a photo, the same request also suggests a name, category and color group. The result is a suggestion: scanned fields are marked, everything stays editable, and a low-confidence scan shows a warning. See [The AI label scanner](#the-ai-label-scanner).

### Your washing machine

The machine data in this repository is for one specific machine, an **LG GC3M108N3**. The start list of programs was read off that machine's program dial, and a table of measurements from its manual is kept as reference data. The program list is fully editable in the app (*Instellingen → Wasmachine*): with a different machine, you rename, add and delete programs and set their temperatures, and the planner works from that list.

### What it does not do

No sync between devices (moving data goes through export and import), no multiple household members, no outfit planning or wardrobe statistics, and no dryer management — dryer information from labels is stored but not used.

## Getting started

You need Node.js 24 (the version the deploy pipeline uses; the test runner relies on Node's built-in TypeScript support).

```bash
git clone https://github.com/AHipWhale/was-helper.git
cd was-helper
npm install
npm run dev
```

To try it on your phone, run `npm run dev -- --host` and open the LAN address it prints. The camera input works that way, but service workers need a secure context, so installing to the home screen, offline use and storage behaviour can only be tested on the deployed site.

| Script | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server. |
| `npm run build` | Type-checks the project and builds the production app into `dist/`, including the service worker and manifest. |
| `npm run preview` | Serves the production build locally. |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files. |
| `npm run lint` | Lints the code with oxlint. |
| `npm test` | Runs the unit tests in `src/**/*.test.ts` with Node's built-in test runner. |

## Stack

| Choice | Version | Why |
|---|---|---|
| Progressive web app | — | Installs to the iPhone home screen and runs on a Mac from one codebase, for free. A native iOS app for personal use needs either a rebuild every seven days or a paid developer account. |
| Vite | 8.3 | Builds the app into plain static files, which is all GitHub Pages can host. |
| React | 19.2 | The UI library of the stack in CLAUDE.md; no further reason is recorded. |
| TypeScript | 6.0 | Strict mode is required by CLAUDE.md; no further reason is recorded. |
| Tailwind CSS | 4.3 | Part of the stack in CLAUDE.md; no further reason is recorded. |
| Dexie | 4.4 | A wrapper around IndexedDB, where all data lives because there is no backend. |
| React Router | 8.4 | For hash-based routing: GitHub Pages has no fallback for single-page apps, and the usual `404.html` workaround is fragile once a service worker is involved. |
| vite-plugin-pwa | 1.3 | Generates the web app manifest and the Workbox service worker that make the app installable. |
| oxlint | 1.81 | The linter that came with the Vite React template. |
| Gemini Flash | — | Reads care labels, called directly from the browser with the user's own key; no proxy, because a proxy would mean a backend. |

Unit tests use Node's built-in test runner rather than a test framework, to avoid another dependency.

## Project structure

- **`src/lib/`** — pure logic with unit tests: the planner, image scaling, item filtering, the refresh rhythm, the backup format, the label-scan request and response, and the machine's start list and reference data. No database access; the only browser-specific code is the canvas scaling in `image.ts`.
- **`src/screens/`** — one component per screen: closet, item detail and form, basket, loads, refresh overview, settings, program form.
- **`src/components/`** — shared UI pieces such as the tab bar, choice chips, the photo input, the confirmation sheet and the settings sections.
- **`src/hooks/`** — small React hooks: live database queries, object URLs for photos, the current time, back navigation.
- **`src/i18n/`** — every piece of Dutch text the user sees lives in `nl.ts`.
- **`src/*.ts`** — the thin layer between the UI and the outside world: the Dexie database, item, load and program writes, backup import and export, storage status, and the Gemini client.

## Architecture in brief

Everything runs client-side. Data lives in IndexedDB on the user's device, accessed through Dexie. There is no backend, no account and no authentication; the deployed site is a set of static files.

The planner is deterministic: grouping, temperature and program choice are plain functions in `src/lib/planner.ts` with unit tests. It uses no AI, because these rules have a clear right answer and the user has to be able to see which item forces a load down to 30 °C. AI is used for one thing only: the optional scan that suggests form values from a photo of the care label and, if there is one, the photo of the item.

## The AI label scanner

The scanner is optional. Without an API key the app is fully usable — manual entry is the main path, scanning only speeds it up, and no screen except the settings asks for a key.

To enable it, create a key in Google AI Studio and paste it under *Instellingen → Labels scannen*. The *Test de key* button checks the key, the connection and the chosen model in one call. The key is stored in IndexedDB on the device and is sent only to Google, in a request header; it is not logged, not shown in error messages and not included in backups.

The settings also let you choose the model: Gemini 3.5 Flash Lite (the default) or Gemini 3.8 Flash, or any other model name typed in by hand, so the app keeps working when Google retires or releases a model. Their free-tier limits differ a lot — as of September 2026, 500 requests a day for Flash Lite against 20 for Flash — and the app shows them with that date and a link to Google AI Studio, because they are set per project and change over time. The known models live in `src/lib/geminiModels.ts`.

The free tier costs nothing. On the free tier, Google may use the input and output to improve its models, and it is not meant for commercial use.

## Deployment

The app is a project site on GitHub Pages, served from `https://ahipwhale.github.io/was-helper/`. A GitHub Actions workflow type-checks, tests, builds and deploys on every push to `main`.

Because the app lives under a sub-path rather than at the root, three places must agree on `/was-helper/`:

1. `base` in `vite.config.ts` — otherwise asset URLs point at the root and the page is blank.
2. `start_url` and `scope` in the web app manifest — otherwise the home-screen icon opens the wrong page.
3. The service worker, whose scope `vite-plugin-pwa` derives from `base`.

## Data and privacy

Everything stays on the device. There is no server, so there is nothing to sync and nothing to breach, but also nothing to restore from: **the JSON export is the only backup**. The app reminds you when your last export is more than 30 days old.

All GitHub Pages project sites of one user share one origin, `ahipwhale.github.io`. Browser storage is per origin, so IndexedDB, the storage quota and the persistence grant are shared with every other project site of the same user, and those sites could read this app's data and API key. That is accepted because they are all the owner's own projects; the database is named `wasbeheer-db` and localStorage keys are prefixed `wasbeheer:` to avoid collisions. The storage figure in the settings covers the whole origin, not this app alone.

## Documentation

- [SPEC.md](SPEC.md) — the functional design: data model, screens, planner rules, storage, deployment, and open questions.
- [DECISIONS.md](DECISIONS.md) — why things are the way they are. Read it before "fixing" something that looks odd.
- [CLAUDE.md](CLAUDE.md) — working agreements for development: hard rules, language, commands and workflow.

## License

No license has been chosen yet.
