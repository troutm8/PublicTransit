import { useEffect, useRef } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import type { StopWithDistance } from '../types'
import { operatorColor } from '../lib/operators'

interface Props {
  center: { lat: number; lon: number } | null
  stops: StopWithDistance[]
  selectedId: string | null
  onSelect: (stop: StopWithDistance) => void
}

// Free, no-token raster style (OpenStreetMap tiles via the demo style).
// Swap for a MapTiler / Protomaps style + key for production polish.
const STYLE_URL = 'https://demotiles.maplibre.org/style.json'

export function Map({ center, stops, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])

  // Initialize the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    mapRef.current = new maplibregl.Map({
      container: containerRef.current,
      style: STYLE_URL,
      center: center ? [center.lon, center.lat] : [-122.27, 37.66],
      zoom: 12,
    })
    mapRef.current.addControl(new maplibregl.NavigationControl(), 'top-right')
    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // Recenter when we learn the user's location.
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.flyTo({ center: [center.lon, center.lat], zoom: 13 })
    }
  }, [center])

  // Render stop markers.
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = stops.map((stop) => {
      const el = document.createElement('button')
      el.className = 'map-marker' + (stop.id === selectedId ? ' selected' : '')
      el.style.setProperty('--op-color', operatorColor(stop.operator))
      el.setAttribute('aria-label', stop.name)
      el.addEventListener('click', (e) => {
        e.stopPropagation()
        onSelect(stop)
      })
      return new maplibregl.Marker({ element: el })
        .setLngLat([stop.lon, stop.lat])
        .addTo(map)
    })
  }, [stops, selectedId, onSelect])

  return <div ref={containerRef} className="map" />
}
