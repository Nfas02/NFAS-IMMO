'use client'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import { Compass, ExternalLink, Trash2 } from 'lucide-react'
import {
  isValidCoordinatePair,
  MOROCCO_CITY_VIEWPORT_CENTERS,
  MOROCCO_DEFAULT_CENTER,
} from '@/lib/geo'
import { getDictionary } from '@/lib/i18n'
import type { Locale } from '@/lib/types'

interface AdminLocationPickerProps {
  latitude: string
  longitude: string
  city: string
  cityCenter?: [number, number] | null
  locale?: Locale
  onChangeCoordinates: (lat: string, lng: string) => void
}

function createPickerIcon(label: string): L.DivIcon {
  const el = document.createElement('div')
  el.className = 'nfas-marker-pin is-selected'
  el.textContent = label
  return L.divIcon({
    html: el.outerHTML,
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function PickerEvents({
  lat,
  lng,
  hasValidCoords,
  cityCenter,
  onPick,
}: {
  lat: number | null
  lng: number | null
  hasValidCoords: boolean
  cityCenter?: [number, number] | null
  onPick: (nextLat: number, nextLng: number) => void
}) {
  const map = useMap()

  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng)
    },
  })

  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize({ animate: false }), 150)
    return () => clearTimeout(t)
  }, [map])

  useEffect(() => {
    if (hasValidCoords && lat !== null && lng !== null) {
      map.setView([lat, lng], Math.max(map.getZoom(), 13), { animate: true })
    }
  }, [hasValidCoords, lat, lng, map])

  useEffect(() => {
    if (!hasValidCoords && cityCenter) {
      map.setView(cityCenter, 12, { animate: true })
    }
  }, [hasValidCoords, cityCenter, map])

  return null
}

function CityViewportControl({
  city,
  cityCenter,
  label,
}: {
  city: string
  cityCenter?: [number, number] | null
  label: string
}) {
  const map = useMap()
  const center =
    cityCenter || (city ? MOROCCO_CITY_VIEWPORT_CENTERS[city] : null)
  if (!center) return null

  return (
    <button
      type="button"
      onClick={() => map.setView(center, 12, { animate: true })}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#123D32] hover:bg-[#F7F5EF]"
    >
      <Compass className="size-3.5 text-[#C6A052]" />
      <span>{label}</span>
    </button>
  )
}

export function AdminLocationPicker({
  latitude,
  longitude,
  city,
  cityCenter = null,
  locale = 'ar',
  onChangeCoordinates,
}: AdminLocationPickerProps) {
  const t = useMemo(() => getDictionary(locale), [locale])
  const parsedLat = latitude.trim() ? Number(latitude) : null
  const parsedLng = longitude.trim() ? Number(longitude) : null
  const hasValidCoords = isValidCoordinatePair(parsedLat, parsedLng)

  const initialCenter: [number, number] = useMemo(() => {
    if (hasValidCoords && parsedLat !== null && parsedLng !== null) {
      return [parsedLat, parsedLng]
    }
    return (
      cityCenter || MOROCCO_CITY_VIEWPORT_CENTERS[city] || MOROCCO_DEFAULT_CENTER
    )
  }, [hasValidCoords, parsedLat, parsedLng, cityCenter, city])

  const pinText = locale === 'fr' ? 'Repère' : locale === 'en' ? 'Pin' : 'الموقع'
  const pickerIcon = useMemo(() => createPickerIcon(pinText), [pinText])

  const centerBtnLabel = city
    ? t.admin.picker.centerOnCity.replace('{city}', city)
    : t.admin.picker.centerDefault

  const openGoogleMapsLabel =
    locale === 'fr'
      ? 'Ouvrir sur Google Maps'
      : locale === 'en'
        ? 'Open in Google Maps'
        : 'فتح في خرائط جوجل'

  const handlePick = (nextLat: number, nextLng: number) => {
    onChangeCoordinates(nextLat.toFixed(6), nextLng.toFixed(6))
  }

  return (
    <div className="space-y-2.5 rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#123D32]">
          {hasValidCoords
            ? t.admin.picker.hintWithCoords
            : t.admin.picker.hintWithoutCoords}
        </p>
        {hasValidCoords && parsedLat !== null && parsedLng !== null && (
          <div className="flex items-center gap-2">
            <a
              href={`https://www.google.com/maps?q=${parsedLat},${parsedLng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#123D32] hover:bg-[#ECE8DD]"
            >
              <ExternalLink className="size-3" />
              <span>{openGoogleMapsLabel}</span>
            </a>
            <button
              type="button"
              onClick={() => onChangeCoordinates('', '')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="size-3" />
              <span>{t.admin.form.clearCoords}</span>
            </button>
          </div>
        )}
      </div>

      <div className="relative h-60 w-full overflow-hidden rounded-xl border border-[#E2DDD0] bg-[#ECE8DD]">
        <MapContainer
          center={initialCenter}
          zoom={hasValidCoords ? 13 : cityCenter ? 12 : 10}
          minZoom={5}
          maxZoom={18}
          className="nfas-leaflet-map h-full w-full"
          aria-label={t.admin.picker.defined}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          />
          <PickerEvents
            lat={parsedLat}
            lng={parsedLng}
            hasValidCoords={hasValidCoords}
            cityCenter={cityCenter}
            onPick={handlePick}
          />
          {hasValidCoords && parsedLat !== null && parsedLng !== null && (
            <Marker
              position={[parsedLat, parsedLng]}
              icon={pickerIcon}
              draggable
              eventHandlers={{
                dragend(e) {
                  const pos = e.target.getLatLng()
                  handlePick(pos.lat, pos.lng)
                },
              }}
            />
          )}
          <div className="absolute top-2.5 end-2.5 z-20">
            <CityViewportControl
              city={city}
              cityCenter={cityCenter}
              label={centerBtnLabel}
            />
          </div>
        </MapContainer>
      </div>
    </div>
  )
}
