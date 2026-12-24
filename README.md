<p align="center">
  <img src="./public/routebongo-logo.png" alt="RouteBongo logo — Howrah Bridge and Kolkata bus" width="160" />
</p>

<h1 align="center">RouteBongo — Kolkata, One Route at a Time.</h1>

<p align="center">
  <strong>রুটবঙ্গ</strong> — A mobile-first Kolkata bus &amp; Metro route guide built for visitors who don't speak or read Bengali.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?logo=leaflet&logoColor=white" alt="Leaflet" />
  <img src="https://img.shields.io/badge/Deploy-Vercel-000000?logo=vercel" alt="Deploy on Vercel" />
</p>

---

## Why RouteBongo?

Navigating Kolkata's public buses as a non-local is tough: most destination boards are written in Bengali, stops have multiple local aliases (*Dharmatala* vs *Esplanade*, *Hudco* vs *Ultadanga*), official open timetables don't exist for most routes, and the network is split across government (WBTC) and private operators.

**RouteBongo** solves this by combining real official WBTC routes, cleaned local private/minibus routes, all 5 operational Kolkata Metro lines, interactive maps, honest time/frequency estimates, and instant **Bengali audio + Show Conductor cards** in one fast web app.

---

## Features

- **Smart Journey Planner (`/`):**
  - Case-insensitive & punctuation-tolerant search across **1,984 unique stops** and local aliases (`s12`, `AC-39`, `dharmatala`, `eden gardens`, etc.).
  - Results sorted strictly **fastest-first** (ascending estimated travel time), using IST (`Asia/Kolkata`) peak/off-peak traffic bands.
  - One-tap **“Only buses starting at `<Origin>`”** filter, clickable full result cards, and a safe **Use my GPS** button (won't overwrite your chosen stop if you're outside Kolkata).
  - Smart nearby-stop matching (e.g., *Howrah Station → Eden Gardens* highlights buses stopping at **Babughat — ~250 m / 3 min walk**).
- **Kolkata Metro Interchanges & Multi-Line Routing:**
  - Official station lists in both directions for all 5 operational lines (**Blue, Green, Orange, Purple, Yellow** — 55 stations).
  - Automatic direct, 1-interchange, and 2-interchange routing (*e.g., Howrah → Kalighat: Green Line → change at **Esplanade** → Blue Line*) with clickable line links and railway interchange badges.
- **Interactive Leaflet + OpenStreetMap Maps:**
  - **416 mapped stops** + all **55 Metro stations** rendered with official line-colored **`M`** badges (split dual-color badges on interchanges: *Esplanade*, *Noapara*, *Kavi Subhash*).
  - Route detail pages plot numbered stop-by-stop polylines, report exact map coverage (`X of Y stops mapped`), and show dashed walking connectors to the nearest Metro station.
  - Click any stop pin on `/` to set **From (A)** / **To (B)**, or on `/stops` to view all buses passing through it.
- **Clear Route Directory (`/routes`):**
  - Mutually exclusive operator tiles summing exactly to **1,330 unique routes**:
    - **Official WBTC (Govt) ✓** — `264` directions (`132` official routes from `wbtconline.in`)
    - **Other Govt Buses** — `338+` community-listed government entries
    - **Private Buses** & **Private Minibuses**
    - **Kolkata Metro** — `5` lines (both directions)
    - Separate **AC / Volvo only** toggle checkbox.
  - Searching a location shows **only routes passing through that stop** with green `Passes through: <Stop>` pills.
- **In-Place Stops & Buses Explorer (`/stops`):**
  - Each stop card shows an inline preview of serving bus numbers, Bengali name, aliases, and **approximate Metro walking distance**.
  - Clicking **See all buses through `<Stop>`** opens an in-place modal with operator filters and bus-number search (no page bounce).
- **Bengali Conductor Cards & Real Audio (`/phrases` + modal):**
  - High-contrast full-screen Bengali text cards to show bus conductors (*"Please tell me when `<Stop>` arrives"*), customizable for any stop.
  - Real Bengali MP3 pronunciation via `/api/tts` (works on Windows, Mac, Android, and iOS with zero OS Bengali voice pack required), with automatic offline browser-speech / phonetic fallbacks.
- **Community Check-Ins & Reports:**
  - One-tap **`Just Saw It`**, **`I'm On This Bus`**, **`Waited 20+ Min`**, and diversion/update reporting on every route page (stored in `localStorage` for MVP; PostgreSQL + PostGIS schema included in [`sql/schema.sql`](./sql/schema.sql) for shared live sightings).
- **Accessibility & PWA:**
  - Native `<dialog>` modals (`showModal()`, `closedby="any"` + Safari fallback, scroll containment), IME-safe `Enter` handling for Bengali input, and `manifest.json` PWA support.

---

## Dataset Summary

| Metric | Count | Source / Notes |
| :--- | :---: | :--- |
| **Total Unique Routes** | **1,330** | Verified `0` duplicate stops & `0` duplicate routes |
| **Official WBTC (Govt)** | **264 directions** *(132 routes)* | Imported from [`wbtconline.in/wbtc-city-bus-routes`](https://wbtconline.in/wbtc-city-bus-routes) |
| **Local Private / Minibus / Other Govt** | **1,056** | Cleaned local Kolkata/Howrah directory (bogus codes like `"C"` & out-of-city intercity dumps removed) |
| **Kolkata Metro** | **10 directions** *(5 lines)* | Official station lists (Blue, Green, Orange, Purple, Yellow) |
| **Unique Stops** | **1,984** | Deduplicated across spacing, casing & PDF variants (e.g., `Dumdum` → `Dum Dum`) |
| **Mapped Stops (lat/lng)** | **416** | Real coordinates + **55 Metro stations** |

> **Honest timing disclaimer:** Because Kolkata bus authorities do not publish open live timetables for most city routes, frequencies, operating windows, and cash fares are clearly labeled as **estimates**, computed from route stop count and Kolkata peak/off-peak traffic speeds. For live GPS on supported WBTC buses, RouteBongo links out to **Yatri Sathi**.

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack, Cache Components)
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4 + `Plus Jakarta Sans`, `Noto Sans Bengali`, and `JetBrains Mono`
- **Maps:** Leaflet + OpenStreetMap tiles
- **Icons:** Lucide React
- **Audio:** Next.js Route Handler (`/api/tts`) streaming Bengali MP3 + Web Speech API offline fallback
- **Future Backend Schema:** PostgreSQL + PostGIS ([`sql/schema.sql`](./sql/schema.sql))

---

## Project Structure

```text
kolkata-bus-guide/
├── public/
│   ├── data/routebongo-data.json     # Unified generated dataset (1,330 routes, 1,984 stops)
│   ├── manifest.json                 # PWA manifest
│   └── routebongo-logo.png           # Trimmed RouteBongo Howrah Bridge logo
├── scripts/
│   ├── build-unified-dataset.mjs     # Merges official WBTC + Metro + cleaned local data & runs uniqueness checks
│   ├── geocode-missing-stops.mjs     # Verified coordinates + optional OpenStreetMap Nominatim geocoder
│   └── fetch-osm-data.mjs            # Helper to query OpenStreetMap Overpass API
├── sql/
│   └── schema.sql                    # PostgreSQL + PostGIS schema for shared cloud check-ins
└── src/
    ├── app/
    │   ├── api/tts/route.ts          # Bengali MP3 audio endpoint
    │   ├── page.tsx                  # Home journey planner & interactive map
    │   ├── routes/page.tsx           # All routes directory with operator tiles & AC filter
    │   ├── route/[slug]/page.tsx     # Full route detail, map, Metro distances & check-ins
    │   ├── stops/page.tsx            # Stops & Map explorer with in-place route modals
    │   └── phrases/page.tsx          # Personalized Bengali conductor phrasebook
    ├── components/
    │   ├── JourneyPlanner.tsx        # Search, ranking, Metro interchange cards & quick lookup
    │   ├── RoutesDirectoryClient.tsx # Non-overlapping operator tiles & stop-list filtering
    │   ├── RouteDetailClient.tsx     # Route hero, map coverage, stop timeline & interchanges
    │   ├── StopsDirectoryClient.tsx  # Stop cards, inline route badges & <dialog> route modal
    │   ├── KolkataMap.tsx / Inner    # Dynamic SSR-safe Leaflet map with colored Metro 'M' pins
    │   ├── ConductorCardModal.tsx    # High-contrast Bengali card modal + audio playback
    │   ├── CrowdCheckIn.tsx          # One-tap sighting check-ins & diversion reporting
    │   ├── StopAutocomplete.tsx      # Case-insensitive, IME-safe 1,984-stop picker
    │   ├── PhrasesClient.tsx         # Audio phrasebook UI
    │   ├── Header.tsx / Footer.tsx   # Navigation bar with live IST traffic badge
    └── lib/
        ├── unifiedData.ts            # Data loader, routing, Metro interchanges & IST estimates
        ├── search.ts                 # Case-insensitive & punctuation-tolerant matching
        ├── speech.ts                 # Bengali MP3 player + offline Speech Synthesis fallback
        ├── sightings.ts              # localStorage check-ins & community report store
        └── clientHooks.ts            # React 19 useSyncExternalStore hooks
```

---

## Getting Started Locally

### Prerequisites
- **Node.js 20+** (22 or 24 recommended)
- **npm**

### Install & Run
```bash
git clone https://github.com/<your-username>/routebongo.git
cd routebongo
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build & Lint
```bash
npm run lint
npm run build
npm run start
```

---

## Refreshing & Expanding the Dataset

Rebuild the unified JSON dataset (enforces **0 duplicate stops** and **0 duplicate routes**):
```bash
node scripts/build-unified-dataset.mjs
```

Geocode additional minor stops using OpenStreetMap Nominatim (bounded to the West Bengal / Kolkata area), then rebuild:
```bash
node scripts/geocode-missing-stops.mjs --nominatim
node scripts/build-unified-dataset.mjs
```

> When updating `routebongo-data.json`, bump `DATA_VERSION` in `src/lib/unifiedData.ts` so returning browsers immediately fetch the fresh dataset.

---

## Deploy for Free on Vercel

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com) → **Sign in with GitHub** → **Add New → Project**.
3. Import your `routebongo` repository.
4. Keep the default **Next.js** build settings (no environment variables required).
5. Click **Deploy**.

Every future `git push` to `main` automatically rebuilds and updates your live site.

---

## Roadmap

- [ ] Wire **Supabase (PostgreSQL + PostGIS)** using [`sql/schema.sql`](./sql/schema.sql) for shared real-time sightings & moderated route reports
- [ ] Add **1-transfer bus routing** between non-direct stops
- [ ] Expand stop coordinates toward full coverage of all 1,984 stops
- [ ] Add **Hindi** conductor phrase cards alongside English & Bengali
- [ ] Add festival / Durga Puja diversion alert banners
- [ ] Explore official open-mobility / GTFS feeds via [Yatri Sathi Open](https://www.yatrisathi.in/open)

---

## Data Attribution & Disclaimer

- Official government bus route tables & stoppages: [West Bengal Transport Corporation (WBTC)](https://wbtconline.in/wbtc-city-bus-routes).
- Map tiles & geographic data: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Community-listed private/minibus route data originates from public Kolkata transit community directories and is clearly labeled as **Community Listed** inside the app.
- RouteBongo is an independent community project and is **not** officially affiliated with WBTC, Kolkata Metro Rail, or the Government of West Bengal.

---

## License

Add your preferred license (e.g., [MIT](https://choosealicense.com/licenses/mit/)) before publishing publicly.
