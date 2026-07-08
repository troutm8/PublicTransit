/**
 * Downloads the static GTFS feed for each Bay Area operator from the 511
 * Open Data API, loads it into a local SQLite database, and emits a compact
 * public/stops.json used by the client for nearby-stop search and the map.
 *
 * Usage:
 *   GTFS_511_API_KEY=xxxx npm run build:gtfs
 *
 * Get a free token at https://511.org/open-data/token
 *
 * Re-run this whenever the schedule changes (feeds update every few weeks).
 * The SQLite DB (data/gtfs.sqlite) holds the full schedule if you later want
 * to compute scheduled departures offline; stops.json is what ships to the app.
 */
import { createWriteStream } from 'node:fs'
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'
import AdmZip from 'adm-zip'
import { parse } from 'csv-parse/sync'
import Database from 'better-sqlite3'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DATA_DIR = join(ROOT, 'data')
const PUBLIC_DIR = join(ROOT, 'public')

const API_KEY = process.env.GTFS_511_API_KEY ?? process.env.API_511_KEY
const OPERATORS = ['CT', 'BA', 'SC', 'SF'] as const
type OperatorId = (typeof OPERATORS)[number]

interface StopRow {
  id: string
  code: string
  name: string
  lat: number
  lon: number
  operator: OperatorId
}

function feedUrl(operator: OperatorId): string {
  return `https://api.511.org/transit/datafeeds?api_key=${API_KEY}&operator_id=${operator}`
}

async function downloadFeed(operator: OperatorId): Promise<string> {
  const zipPath = join(DATA_DIR, `${operator}.zip`)
  process.stdout.write(`  ↓ ${operator} … `)
  const res = await fetch(feedUrl(operator))
  if (!res.ok || !res.body) {
    throw new Error(`511 returned ${res.status} for operator ${operator}`)
  }
  await pipeline(Readable.fromWeb(res.body as any), createWriteStream(zipPath))
  console.log('done')
  return zipPath
}

/** Read one .txt member from a GTFS zip as parsed CSV records. */
function readCsv(zip: AdmZip, name: string): Record<string, string>[] {
  const entry = zip.getEntry(name)
  if (!entry) return []
  // Strip a UTF-8 BOM if present (511 feeds sometimes include one).
  const text = entry.getData().toString('utf8').replace(/^﻿/, '')
  return parse(text, { columns: true, skip_empty_lines: true, relax_quotes: true })
}

function createSchema(db: Database.Database) {
  db.exec(`
    DROP TABLE IF EXISTS stops;
    DROP TABLE IF EXISTS routes;
    CREATE TABLE stops (
      id TEXT PRIMARY KEY, code TEXT, name TEXT,
      lat REAL, lon REAL, operator TEXT
    );
    CREATE TABLE routes (
      id TEXT PRIMARY KEY, operator TEXT,
      short_name TEXT, long_name TEXT, type INTEGER
    );
    CREATE INDEX idx_stops_operator ON stops(operator);
  `)
}

async function main() {
  if (!API_KEY) {
    console.error(
      '\n✖ Missing 511 API key.\n' +
        '  Set GTFS_511_API_KEY (get a free token at https://511.org/open-data/token):\n' +
        '    GTFS_511_API_KEY=xxxx npm run build:gtfs\n',
    )
    process.exit(1)
  }

  await mkdir(DATA_DIR, { recursive: true })
  await mkdir(PUBLIC_DIR, { recursive: true })

  const db = new Database(join(DATA_DIR, 'gtfs.sqlite'))
  db.pragma('journal_mode = WAL')
  createSchema(db)

  const insertStop = db.prepare(
    `INSERT OR REPLACE INTO stops (id, code, name, lat, lon, operator)
     VALUES (@id, @code, @name, @lat, @lon, @operator)`,
  )
  const insertRoute = db.prepare(
    `INSERT OR REPLACE INTO routes (id, operator, short_name, long_name, type)
     VALUES (@id, @operator, @short_name, @long_name, @type)`,
  )

  const allStops: StopRow[] = []

  console.log('Building Bay Area GTFS catalog…')
  for (const operator of OPERATORS) {
    const zipPath = await downloadFeed(operator)
    const zip = new AdmZip(await readFile(zipPath))

    const stops = readCsv(zip, 'stops.txt')
    const routes = readCsv(zip, 'routes.txt')

    const insertStops = db.transaction((rows: Record<string, string>[]) => {
      for (const r of rows) {
        const lat = Number(r.stop_lat)
        const lon = Number(r.stop_lon)
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue
        // Prefer stop_code (what the realtime API expects); fall back to id.
        const code = r.stop_code?.trim() || r.stop_id
        const row: StopRow = {
          id: `${operator}:${r.stop_id}`,
          code,
          name: r.stop_name?.trim() ?? '',
          lat,
          lon,
          operator,
        }
        insertStop.run(row)
        allStops.push(row)
      }
    })
    insertStops(stops)

    const insertRoutes = db.transaction((rows: Record<string, string>[]) => {
      for (const r of rows) {
        insertRoute.run({
          id: `${operator}:${r.route_id}`,
          operator,
          short_name: r.route_short_name ?? '',
          long_name: r.route_long_name ?? '',
          type: Number(r.route_type) || 0,
        })
      }
    })
    insertRoutes(routes)

    console.log(`  ${operator}: ${stops.length} stops, ${routes.length} routes`)
    await rm(zipPath, { force: true })
  }

  db.close()

  // Emit the compact client catalog.
  const outPath = join(PUBLIC_DIR, 'stops.json')
  await writeFile(outPath, JSON.stringify(allStops))
  console.log(
    `\n✔ Wrote ${allStops.length} stops → ${outPath}\n` +
      `  SQLite schedule DB → ${join(DATA_DIR, 'gtfs.sqlite')}\n`,
  )
}

main().catch((err) => {
  console.error('\n✖ build:gtfs failed:', err.message)
  process.exit(1)
})
