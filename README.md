# Bay Area Transit

A personal-use progressive web app (PWA) for tracking **Caltrain, BART, VTA, and Muni**
in the San Francisco Bay Area. It shows nearby stops on a map and live departures,
powered by the [511 SF Bay Area Open Data](https://511.org/open-data) GTFS feed.

- **Web app / PWA** — runs in any browser, installs to your phone's home screen, no App Store.
- **One API for all four operators** — 511 unifies Caltrain (`CT`), BART (`BA`), VTA (`SC`), and Muni (`SF`).
- **Static GTFS** builds the stop/route catalog; **realtime** powers live departures.

## Architecture

```
scripts/build-gtfs.ts   Downloads each operator's GTFS zip from 511 → SQLite
                        (data/gtfs.sqlite) + compact public/stops.json for the client.

functions/api/          Serverless proxies (Cloudflare Pages Functions). Keep the
  departures.ts         511 token server-side. departures.ts uses 511 StopMonitoring
  tripupdates.ts        (SIRI JSON) for live per-stop times; tripupdates.ts is a raw
                        GTFS-Realtime protobuf reference proxy.

src/                    Vite + React + PWA client: MapLibre map, geolocation-based
                        nearby stops, live departures panel.
```

**Why two realtime paths?** 511 exposes both a SIRI `StopMonitoring` JSON feed
(already joined to the schedule, easy per-stop departures) and raw GTFS-Realtime
protobuf feeds. The app uses `StopMonitoring` for departures because it's the
least-effort working path; `tripupdates.ts` is included for anyone who wants to
work directly with GTFS-RT (you'd join it against `data/gtfs.sqlite`).

## Setup

### 1. Get a 511 API token (free, instant)

Request one at **https://511.org/open-data/token** — it arrives by email.

### 2. Install dependencies

```bash
npm install
```

### 3. Build the static stop catalog

```bash
GTFS_511_API_KEY=your-token npm run build:gtfs
```

This downloads all four operators' GTFS feeds, builds `data/gtfs.sqlite`, and
writes `public/stops.json` (what the client loads). Re-run every few weeks when
schedules change. Both outputs are gitignored.

### 4. Configure the realtime proxy secret

For local dev with the serverless functions, copy `.dev.vars.example` to
`.dev.vars` and set `API_511_KEY` (same token).

## Running

### Client only (fast UI iteration)

```bash
npm run dev            # http://localhost:5173
```

The map and nearby-stops work, but `/api/departures` won't respond because Vite
doesn't run the serverless functions. Use the command below for full behavior.

### Full app (client + serverless functions)

```bash
npm run build
npx wrangler pages dev dist         # serves the app + functions/ locally
```

## Deploy (Cloudflare Pages)

1. Push this repo to GitHub and connect it in the Cloudflare Pages dashboard.
2. Build command: `npm run build:gtfs && npm run build` (needs `GTFS_511_API_KEY`
   as a build-time env var). Output directory: `dist`.
3. Add the runtime secret so the functions can call 511:
   ```bash
   npx wrangler pages secret put API_511_KEY
   ```

> Prefer Vercel/Netlify? The client is standard Vite output. You'd port the two
> files in `functions/api/` to that platform's function format (they're plain
> `fetch`-based handlers, so it's a light rewrite).

## Install to your phone

Open the deployed URL in Safari (iOS) or Chrome (Android) → **Share → Add to
Home Screen**. It launches full-screen like a native app and caches the stop
catalog for offline opening.

## App icon

`public/icons/icon.svg` is a placeholder. For the best iOS home-screen result,
add real PNGs (`icon-192.png`, `icon-512.png`) and an `apple-touch-icon.png`,
then point the manifest in `vite.config.ts` at them.

## Tech

Vite · React · TypeScript · MapLibre GL · vite-plugin-pwa · better-sqlite3 ·
Cloudflare Pages Functions · 511 SF Bay Area Open Data (GTFS + GTFS-Realtime).

---

*Personal-use project. Transit data © their respective agencies via 511.org;
review the [511 Open Data terms](https://511.org/open-data/terms-of-use) before
redistributing.*
