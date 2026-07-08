/**
 * Serverless proxy for live departures at a stop.
 *
 * Talks to the 511 StopMonitoring endpoint (SIRI/JSON realtime feed)
 * server-side so the API token never reaches the browser, and normalizes
 * the response into our slim Departure[] shape.
 *
 * Deployed as a Cloudflare Pages Function at /api/departures.
 * Set the API_511_KEY secret:  npx wrangler pages secret put API_511_KEY
 * For local dev, put it in .dev.vars (see .env.example).
 *
 * Query params:  ?operator=CT&stop=70012
 */

interface Env {
  API_511_KEY: string
}

interface Departure {
  operator: string
  line: string
  destination: string
  expected: string | null
  scheduled: string | null
  minutes: null
}

// Minimal shape of the bits of the 511 SIRI response we consume.
interface MonitoredStopVisit {
  MonitoredVehicleJourney?: {
    LineRef?: string
    PublishedLineName?: string
    DestinationName?: string
    MonitoredCall?: {
      ExpectedDepartureTime?: string | null
      AimedDepartureTime?: string | null
    }
  }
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
  const stop = url.searchParams.get('stop')
  if (!operator || !stop) {
    return json({ error: 'operator and stop query params are required' }, 400)
  }

  const upstream = new URL('https://api.511.org/transit/StopMonitoring')
  upstream.searchParams.set('api_key', env.API_511_KEY)
  upstream.searchParams.set('agency', operator)
  upstream.searchParams.set('stopCode', stop)
  upstream.searchParams.set('format', 'json')

  const res = await fetch(upstream, {
    headers: { accept: 'application/json' },
    signal: request.signal,
  })
  if (!res.ok) {
    return json(
      { error: `511 upstream returned ${res.status}`, departures: [] },
      502,
    )
  }

  // 511 responses are UTF-8 with a BOM; strip it before parsing.
  const text = (await res.text()).replace(/^﻿/, '')
  const data = JSON.parse(text)

  const visits: MonitoredStopVisit[] =
    data?.ServiceDelivery?.StopMonitoringDelivery?.MonitoredStopVisit ?? []

  const departures: Departure[] = visits.map((v) => {
    const j = v.MonitoredVehicleJourney ?? {}
    const call = j.MonitoredCall ?? {}
    return {
      operator,
      line: j.PublishedLineName || j.LineRef || '',
      destination: j.DestinationName || '',
      expected: call.ExpectedDepartureTime ?? null,
      scheduled: call.AimedDepartureTime ?? null,
      minutes: null,
    }
  })

  return new Response(JSON.stringify({ departures }), {
    status: 200,
    headers: {
      'content-type': 'application/json',
      // Small edge cache to stay well under 511's rate limit.
      'cache-control': 'public, max-age=20',
    },
  })
}
