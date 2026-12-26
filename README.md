# ChronAtlas — Scrub the centuries, find the story

An open-source, offline-first **history timeline + stylised map dashboard** with a unique hook: scrub through 5,000 years and watch empires, inventions, trade routes and story-worthy events appear on a map and a density timeline together — then click any event for a **creator-ready story brief** (hook, three-act outline, visual ideas, beats to keep).

> Not a landing page, not a toy demo. It is a working research/storytelling instrument: filters, search, charts, era comparison, custom events, JSON import/export and local persistence all function in the browser.

---

## Why people star and use it

- **A genuinely different angle on history data.** Most timelines list dates; most maps show borders. ChronAtlas couples a time machine, an era-aware map (powers and routes appear and disappear with the year) and a *story generator* — the shortest path from "interesting fact" to "filmable outline".
- **Ideal for** documentary researchers, history YouTubers and podcasters, newsletter writers, teachers, game/narrative designers, journalists building explainers, and anyone who likes cartographic data visualisation.
- **Zero friction.** No account, no signup, no API key, no server, no network calls, no telemetry, no paid service, no map-tile licence. Clone, `npm install`, `npm run dev`, done. The built Vite output is a single self-contained page you can host anywhere or open locally.
- **Hackable data.** A compact, readable TypeScript dataset with 118 built-in events, 15 empire polygons, 11 trade routes and 20 hand-drawn landmasses. Add your own events through the UI or by editing one file; story briefs are generated from small authored "story ingredients", so custom events get the same treatment.
- **Portable work.** Custom events and dashboard settings persist in `localStorage`; export/import JSON moves them between browsers or into your own scripts.
- **Permissive content.** All descriptions are original wording of well-known public historical facts. No copyrighted text, no third-party map tiles, no external imagery.

---

## Features

| Area | What it does |
| --- | --- |
| **Time machine** | Range scrubber from 3000 BCE to 2025 CE, play/pause with 0.5×–10× speed, ±25/50/100/200/400-year focus window, ±100-year jumps, loop back to start. |
| **Timeline histogram** | Events per century, stacked by category, clickable to jump; era bands, focus-window band, current-year needle, epoch tick labels. |
| **Atlas map** | Hand-drawn SVG world plate (equirectangular projection), graticule, era-aware empire territories with labels, animated trade routes (dateline-aware), glowing category-coloured event markers, hover cards, legend, compass. |
| **Filters** | Multi-select eras (7), categories (8), regions (7), map-layer toggles (empires / routes / grid), one-click reset. All views respect the active filters. |
| **Search** | Full-text search across titles, places, summaries, hooks, casts, legacies, motifs, categories, regions and years; multi-term AND matching; result dropdown that jumps the timeline to a match. |
| **Event detail / story brief** | Hook, logline, narrative angle, three-act outline, four visual directions, beats to keep, map coordinates, context tab, related events, "Copy full brief" (plain text), delete custom events. |
| **Insights** | Events-per-century stacked chart (hover + click), category donut with percentages, region bars, era distribution, busiest centuries, most-tagged places, and a browsable full filtered record. |
| **Compare** | Two independent century selectors with twin mini-maps, category breakdowns, event lists, active empires and trade routes per side, plus an at-a-glance delta summary and a swap button. |
| **Curate** | Add events with a form (title, BCE/CE year, category, region, place, lat/lon, summary and optional story ingredients), click-to-place coordinate picker, validation. |
| **Data I/O** | Import a ChronAtlas export, a bare event array, or `{events:[...]}`; export your events + settings or the full corpus; tolerant validation with skipped-row reporting. |
| **Persistence** | Debounced `localStorage` save of custom events and all settings; reset local data button. |
| **Polish** | Responsive layout with mobile filter drawer and detail overlay, keyboard shortcuts (`SPACE`, `←/→`, `SHIFT ←/→`, `/`, `ESC`), toasts, animated markers and routes, dark archival cartography theme. |

---

## Tech stack

- **React 19** + **TypeScript** (strict-ish, no `any` in the data layer)
- **Vite 7** (single-file build via `vite-plugin-singlefile`)
- **Tailwind CSS 4** (via `@tailwindcss/vite`) plus a small custom CSS layer for the cartographic theme
- **Hand-authored SVG** for the map, timeline histogram, charts, icons and donut — no charting library, no mapping library
- Browser `localStorage`, `Blob`/`URL.createObjectURL`, `Clipboard API`, `requestAnimationFrame`

No external APIs, no API keys, no accounts, no paid services, no analytics, no copyrighted text or map tiles. Everything ships in the bundle.

---

## Setup

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # produces dist/index.html (self-contained)
npm run preview  # serve the build locally
```

Node.js 18+ (Vite 7 prefers Node 20+). No environment variables needed. To deploy, upload `dist/` to any static host. To work offline, open the built `dist/index.html` from disk.

---

## Folder structure

```
.
├── index.html                 # page shell + title
├── README.md                  # this file
├── src/
│   ├── main.tsx               # React entry
│   ├── App.tsx                # app shell, state, playback, filters, I/O, shortcuts
│   ├── index.css              # theme, map/chart/range/animation styles
│   ├── types.ts               # types, category/region/era metadata, projection helpers
│   ├── utils/cn.ts            # className helper
│   ├── data/
│   │   ├── events.ts          # ~100 built-in events (compact tuple rows)
│   │   └── world.ts           # landmass outlines, empire polygons, trade routes
│   ├── lib/
│   │   ├── story.ts           # story-brief composer + plain-text export
│   │   └── storage.ts         # localStorage, validation, import/export, download
│   └── components/
│       ├── WorldMap.tsx       # SVG atlas, empire/route layers, markers, hover cards
│       ├── Timeline.tsx       # scrubber, density histogram, era bands, playback
│       ├── Sidebar.tsx        # filters, layers, live "in this window" list
│       ├── Charts.tsx         # insights dashboard
│       ├── Compare.tsx        # side-by-side century comparison
│       ├── EventDetail.tsx    # story brief dossier
│       └── AddEventModal.tsx  # custom event form + coordinate picker
```

---

## Data model

```ts
interface HistoricalEvent {
  id: string;            // "builtin:*" or "user:*"
  title: string;
  year: number;          // negative = BCE, positive = CE (integer, −3000..2025)
  category: Category;    // empire | invention | trade | exploration | conflict | culture | science | catastrophe
  region: Region;        // africa | americas | asia | europe | middle-east | oceania | global
  lat: number; lon: number;
  place: string;
  summary: string;       // original wording of a public historical fact
  hook: string;          // punchy one-liner
  tension: string;       // central conflict / question
  cast: string;          // who is in the scene
  legacy: string;        // what outlasted it
  motif: string;         // recurring visual image
  custom?: boolean;      // true for user-added/imported events
}
```

`Empire` = `{ id, name, start, end, color, center:[lon,lat], note, polygon:[lon,lat][] }`.
`TradeRoute` = `{ id, name, start, end, note, points:[lon,lat][] }` — polylines are split at the antimeridian so Pacific routes wrap properly.
`Settings` = `{ year, window, speed, eras, categories, regions, showEmpires, showRoutes, showGrid }`.

`buildBrief(event)` in `src/lib/story.ts` deterministically composes a `StoryBrief` from an event's authored ingredients plus its category's narrative angle; no network calls, no model, no randomness. `briefToText()` produces the copyable plain-text brief.

**Import/export formats**

```jsonc
// chronatlas-v1 (my events + settings)
{ "format": "chronatlas-v1", "exportedAt": "...", "settings": { ... }, "customEvents": [ ... ] }

// chronatlas-corpus-v1 (full corpus export)
{ "format": "chronatlas-corpus-v1", "events": [ ... ], "settings": { ... } }
```

A plain array of event objects or `{ "events": [...] }` is also accepted by the importer. Each event needs at least `title`, numeric `year`, `lat`, `lon`; missing story fields receive sensible generated fallbacks, invalid rows are skipped and reported.

**Storage key:** `chronatlas.v1` in `localStorage`, holding `{ customEvents, settings, savedAt }`.

---

## Roadmap

- [ ] Edit existing custom events in place (currently add/delete/import).
- [ ] Draw empire polygons and route waypoints with an in-app editor.
- [ ] Shareable URL state (encode year, filters and selection in the hash).
- [ ] Optional CSV and Markdown export of story briefs; print/PDF dossier layout.
- [ ] Richer uncertainty metadata: date ranges, confidence, citations and "approximate" flags.
- [ ] Category/region comparison heatmap and animated "century sweep" GIF-like export.
- [ ] Zoom/pan on the map plate and a second projection (e.g. polar or Pacific-centred).
- [ ] Community dataset packs (validated, attributed, opt-in) with a review checklist.
- [ ] Basic accessibility pass: keyboard-navigable markers, ARIA labels, reduced-motion support.

---

## Limitations

- The map is an **original stylised vector plate**, not geographic data. Continent outlines, empire polygons and routes are hand-drawn approximations in lon/lat; marker positions are approximate city/site locations. The equirectangular projection distorts high latitudes.
- Empire shapes represent **rough spheres of influence**, not borders; overlapping or simultaneous powers are shown as translucent layers, not authoritative boundaries.
- Dates are **conventional rounded years** for widely known events. Many historical dates (especially ancient and medieval ones) are debated, approximate or calendar-dependent; BCE years follow a simple integer convention with no year zero modelling.
- The dataset is **not balanced**: it reflects the available well-known public facts and editorial choices, so chart distributions (e.g. "events per century" or "where history happens") describe *this corpus*, not history itself. More tags in a region mean more tagged entries, not more history.
- Story briefs are **templated from authored ingredients**, not scholarly interpretation or generated prose from a language model. They are creative prompts, not factual analysis.
- Search is simple client-side substring matching; no fuzzy search, stemming or ranking.
- Playback advances ~22 years/second × speed on a single timeline; it is a visualisation, not a synchronous animation of every event.
- `localStorage` is per-browser and per-origin. Clearing site data loses custom events unless exported; private browsing or disabled storage means memory-only use.

---

## Data-accuracy disclaimer

ChronAtlas is a **storytelling and visualisation tool**, not a reference work. Built-in entries are well-known public historical facts rewritten in original wording, with approximate conventional dates and simplified geography. Empires, trade routes, category and region tags are interpretive simplifications created for illustration. Nothing here should be treated as a primary or scholarly source. **Always verify dates, names, locations and context against reliable sources before publishing, teaching or otherwise relying on anything derived from a brief.** Corrections and better-sourced community datasets are welcome via pull request.

---

## Licence

Open source. The code and original dataset text in this repository are released under the MIT License; see `LICENSE` if present in your distribution. Historical facts themselves are not copyrightable, but specific wording, images and map tiles from third parties are deliberately not used.

> Built with AI assistance via Arena, maintained by empirebyyuvi.
