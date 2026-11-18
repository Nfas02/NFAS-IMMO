'use client'

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Compass, ExternalLink, Trash2 } from 'lucide-react'
import {
  isValidCoordinatePair,
  MOROCCO_CITY_VIEWPORT_CENTERS,
  MOROCCO_DEFAULT_CENTER,
} from '@/lib/geo'

interface AdminLocationPickerProps {
  latitude: string
  longitude: string
  city: string
  onChangeCoordinates: (lat: string, lng: string) => void
}

function createPickerIcon(): L.DivIcon {
  return L.divIcon({
    html: '<div class="nfas-marker-pin is-selected">الموقع</div>',
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function PickerEvents({
  lat,
  lng,
  hasValidCoords,
  onPick,
}: {
  lat: number | null
  lng: number | null
  hasValidCoords: boolean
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

  return null
}

function CityViewportControl({ city }: { city: string }) {
  const map = useMap()
  const center = MOROCCO_CITY_VIEWPORT_CENTERS[city]
  if (!center) return null

  return (
    <button
      type="button"
      onClick={() => map.setView(center, 12, { animate: true })}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs font-medium text-[#123D32] hover:bg-[#F7F5EF]"
    >
      <Compass className="size-3.5 text-[#C6A052]" />
      <span>توسيط الخريطة على {city}</span>
    </button>
  )
}

export function AdminLocationPicker({
  latitude,
  longitude,
  city,
  onChangeCoordinates,
}: AdminLocationPickerProps) {
  const parsedLat = latitude.trim() ? Number(latitude) : null
  const parsedLng = longitude.trim() ? Number(longitude) : null
  const hasValidCoords = isValidCoordinatePair(parsedLat, parsedLng)

  const initialCenter: [number, number] = useMemo(() => {
    if (hasValidCoords && parsedLat !== null && parsedLng !== null) {
      return [parsedLat, parsedLng]
    }
    return MOROCCO_CITY_VIEWPORT_CENTERS[city] || MOROCCO_DEFAULT_CENTER
  }, [hasValidCoords, parsedLat, parsedLng, city])

  const pickerIcon = useMemo(() => createPickerIcon(), [])

  const handlePick = (nextLat: number, nextLng: number) => {
    onChangeCoordinates(nextLat.toFixed(6), nextLng.toFixed(6))
  }

  return (
    <div className="space-y-2.5 rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#123D32]">
          تحديد الموقع على الخريطة (اختياري — انقر على الخريطة أو اسحب العلامة)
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
              <span>فتح في خرائط جوجل</span>
            </a>
            <button
              type="button"
              onClick={() => onChangeCoordinates('', '')}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50"
            >
              <Trash2 className="size-3" />
              <span>مسح الإحداثيات</span>
            </button>
          </div>
        )}
      </div>

      <div className="relative h-60 w-full overflow-hidden rounded-xl border border-[#E2DDD0] bg-[#ECE8DD]">
        <MapContainer
          center={initialCenter}
          zoom={hasValidCoords ? 13 : 10}
          minZoom={5}
          maxZoom={18}
          className="nfas-leaflet-map h-full w-full"
          aria-label="اختيار موقع العقار على الخريطة"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          />
          <PickerEvents
            lat={parsedLat}
            lng={parsedLng}
            hasValidCoords={hasValidCoords}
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
          <div className="absolute top-2.5 right-2.5 z-20">
            <CityViewportControl city={city} />
          </div>
        </MapContainer>
      </div>
    </div>
  )
}
