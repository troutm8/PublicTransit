/**
 * Serverless proxy for raw GTFS-Realtime TripUpdates (Protocol Buffers).
 *
 * This is the standards-purist alternative to /api/departures: it fetches
 * 511's GTFS-RT `tripupdates` protobuf, decodes it, and returns JSON. To turn
 * these trip-level delays into per-stop departure times you must join against
 * the static schedule in data/gtfs.sqlite — /api/departures uses 511's
 * StopMonitoring feed instead, which does that join for you.
 *
 * Kept as a reference for anyone who wants to work directly with GTFS-RT.
 *
 * Deployed as a Cloudflare Pages Function at /api/tripupdates.
 * Query params:  ?operator=BA
 */
import GtfsRealtimeBindings from 'gtfs-realtime-bindings'

interface Env {
  API_511_KEY: string
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

export const onRequestGet: (ctx: {
  request: Request
  env: Env
}) => Promise<Response> = async ({ request, env }) => {
  if (!env.API_511_KEY) {
    return json({ error: 'API_511_KEY is not configured on the server' }, 500)
  }

  const url = new URL(request.url)
  const operator = url.searchParams.get('operator')
  if (!operator) {
    return json({ error: 'operator query param is required' }, 400)
  }

  const upstream = new URL('https://api.511.org/transit/tripupdates')
  upstream.searchParams.set('api_key', env.API_511_KEY)
  upstream.searchParams.set('agency', operator)

  const res = await fetch(upstream, { signal: request.signal })
  if (!res.ok) {
    return json({ error: `511 upstream returned ${res.status}` }, 502)
  }

  const buffer = new Uint8Array(await res.arrayBuffer())
  const feed =
    GtfsRealtimeBindings.transit_realtime.FeedMessage.decode(buffer)

  // Return the decoded feed as plain JSON.
  const message =
    GtfsRealtimeBindings.transit_realtime.FeedMessage.toObject(feed, {
      longs: String,
      enums: String,
      defaults: false,
    })

  return json({ operator, feed: message })
}
