'use client'

import L from '@/lib/leaflet-client'
import 'leaflet.markercluster'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet'
import { Maximize2 } from 'lucide-react'
import {
  isValidCoordinatePair,
  MOROCCO_DEFAULT_CENTER,
  MOROCCO_DEFAULT_ZOOM,
} from '@/lib/geo'
import {
  getDictionary,
  getLocaleDirection,
  localizePath,
  type TranslationDictionary,
} from '@/lib/i18n'
import { resolveTransactionBadgeLabel } from '@/lib/i18n-content'
import { formatPropertyPrice } from '@/lib/morocco'
import type {
  Locale,
  MapPropertyMarker,
  TransactionTypeOption,
} from '@/lib/types'

interface LeafletPropertyMapCanvasProps {
  items: MapPropertyMarker[]
  selectedId: string | null
  locale?: Locale
  transactionTypes?: TransactionTypeOption[]
  onSelectProperty: (id: string) => void
  onNavigateSlug: (slug: string) => void
}

function formatCompactPriceLabel(
  price: number,
  t: TranslationDictionary,
): string {
  if (!Number.isFinite(price) || price <= 0) return t.map.compactOnRequest
  if (price >= 1_000_000) {
    const millions = price / 1_000_000
    const formatted = Number.isInteger(millions)
      ? String(millions)
      : millions.toFixed(2).replace(/\.?0+$/, '')
    return `${formatted} ${t.map.compactMillion}`
  }
  if (price >= 1_000) {
    return `${Math.round(price / 1_000)} ${t.map.compactThousand}`
  }
  return `${Math.round(price)} ${t.map.compactCurrency}`
}

function createPropertyDivIcon(
  item: MapPropertyMarker,
  isSelected: boolean,
  t: TranslationDictionary,
): L.DivIcon {
  const label = formatCompactPriceLabel(item.price, t)
  const el = document.createElement('div')
  el.className = `nfas-marker-pin${isSelected ? ' is-selected' : ''}`
  el.textContent = label

  return L.divIcon({
    html: el.outerHTML,
    className: '',
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  })
}

function buildPopupElement(
  item: MapPropertyMarker,
  locale: Locale,
  t: TranslationDictionary,
  transactionTypes: TransactionTypeOption[],
  onNavigateSlug: (slug: string) => void,
): HTMLElement {
  const root = document.createElement('div')
  root.className = 'bg-white text-[#202923] overflow-hidden'
  root.dir = getLocaleDirection(locale)

  const mediaWrap = document.createElement('div')
  mediaWrap.className = 'relative h-36 w-full bg-[#ECE8DD] overflow-hidden'

  const img = document.createElement('img')
  img.src = item.cover_image || '/images/villa-benslimane.jpg'
  img.alt = item.title
  img.referrerPolicy = 'no-referrer'
  img.className = 'h-full w-full object-cover'
  img.onerror = () => {
    if (!img.src.endsWith('/images/villa-benslimane.jpg')) {
      img.src = '/images/villa-benslimane.jpg'
    }
  }
  mediaWrap.appendChild(img)

  const badge = document.createElement('span')
  badge.className = `absolute top-2.5 ${
    locale === 'ar' ? 'right-2.5' : 'left-2.5'
  } rounded-md bg-[#123D32]/90 px-2 py-0.5 text-[11px] font-bold text-white`
  badge.textContent =
    item.status === 'sold'
      ? t.statuses.sold
      : item.status === 'rented'
        ? t.statuses.rented
        : item.status === 'unavailable'
          ? t.statuses.unavailable
          : resolveTransactionBadgeLabel(
              item.transaction_type,
              item.transaction_type_code,
              transactionTypes,
              locale,
              t.transactions,
            )
  mediaWrap.appendChild(badge)
  root.appendChild(mediaWrap)

  const body = document.createElement('div')
  body.className = 'p-3.5 space-y-2'

  const typeMeta = document.createElement('p')
  typeMeta.className = 'text-[11px] font-medium text-[#58655E]'
  typeMeta.textContent = `${item.property_type} · ${item.surface_area} ${t.common.sqm}`
  body.appendChild(typeMeta)

  const titleEl = document.createElement('h3')
  titleEl.className = 'text-sm font-bold text-[#123D32] leading-snug line-clamp-2'
  titleEl.textContent = item.title
  body.appendChild(titleEl)

  const locEl = document.createElement('p')
  locEl.className = 'text-xs text-[#58655E]'
  locEl.textContent = item.neighborhood
    ? `${item.city} — ${item.neighborhood}`
    : item.city
  body.appendChild(locEl)

  const priceEl = document.createElement('p')
  priceEl.className = 'text-base font-extrabold tabular-nums text-[#123D32]'
  priceEl.textContent = formatPropertyPrice(
    item.price,
    item.transaction_type,
    locale,
  )
  body.appendChild(priceEl)

  const cta = document.createElement('a')
  cta.href = localizePath(`/properties/${encodeURIComponent(item.slug)}`, locale)
  cta.className =
    'mt-1 flex w-full items-center justify-center rounded-lg bg-[#123D32] px-3 py-2 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors'
  cta.style.color = '#FFFFFF'
  cta.textContent = t.map.popupViewDetails
  cta.addEventListener('click', (e) => {
    e.preventDefault()
    onNavigateSlug(item.slug)
  })
  body.appendChild(cta)

  root.appendChild(body)
  return root
}

function MapInteractionController({
  items,
  selectedId,
  locale,
  t,
  transactionTypes,
  onSelectProperty,
  onNavigateSlug,
  registerFitAll,
}: {
  items: MapPropertyMarker[]
  selectedId: string | null
  locale: Locale
  t: TranslationDictionary
  transactionTypes: TransactionTypeOption[]
  onSelectProperty: (id: string) => void
  onNavigateSlug: (slug: string) => void
  registerFitAll: (fn: () => void) => void
}) {
  const map = useMap()
  const layerGroupRef = useRef<L.LayerGroup | null>(null)
  const markersByIdRef = useRef<Map<string, L.Marker>>(new Map())
  const itemsByIdRef = useRef<Map<string, MapPropertyMarker>>(new Map())
  const selectedIdRef = useRef<string | null>(selectedId)
  const onSelectRef = useRef(onSelectProperty)
  const onNavigateRef = useRef(onNavigateSlug)

  useEffect(() => {
    selectedIdRef.current = selectedId
    onSelectRef.current = onSelectProperty
    onNavigateRef.current = onNavigateSlug
  }, [selectedId, onSelectProperty, onNavigateSlug])

  const fitBoundsToItems = useCallback(
    (targetItems: MapPropertyMarker[], animate = true) => {
      map.invalidateSize({ animate: false })
      if (targetItems.length === 0) {
        map.setView(MOROCCO_DEFAULT_CENTER, MOROCCO_DEFAULT_ZOOM, { animate })
        return
      }
      if (targetItems.length === 1) {
        map.setView(
          [targetItems[0].latitude, targetItems[0].longitude],
          13,
          { animate },
        )
        return
      }
      const bounds = L.latLngBounds(
        targetItems.map((p) => [p.latitude, p.longitude] as [number, number]),
      )
      map.fitBounds(bounds, {
        padding: [48, 48],
        maxZoom: 14,
        animate,
      })
    },
    [map],
  )

  useEffect(() => {
    registerFitAll(() => fitBoundsToItems(items, true))
  }, [registerFitAll, fitBoundsToItems, items])

  // Keep Leaflet container size synced on mobile/responsive layout shifts
  useEffect(() => {
    const container = map.getContainer()
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false })
    })
    ro.observe(container)
    const timer = setTimeout(() => map.invalidateSize({ animate: false }), 150)
    return () => {
      clearTimeout(timer)
      ro.disconnect()
    }
  }, [map])

  // Rebuild clustered markers when property dataset or locale changes
  useEffect(() => {
    if (layerGroupRef.current) {
      map.removeLayer(layerGroupRef.current)
      layerGroupRef.current.clearLayers()
      layerGroupRef.current = null
    }

    const markerMap = new Map<string, L.Marker>()
    const itemMap = new Map<string, MapPropertyMarker>()

    const supportsClustering = typeof L.markerClusterGroup === 'function'
    const layerGroup: L.LayerGroup = supportsClustering
      ? L.markerClusterGroup({
          showCoverageOnHover: false,
          spiderfyOnMaxZoom: true,
          maxClusterRadius: 48,
          chunkedLoading: true,
          iconCreateFunction: (cluster) => {
            const count = cluster.getChildCount()
            return L.divIcon({
              html: `<div class="nfas-cluster-badge">${count}</div>`,
              className: '',
              iconSize: [42, 42],
              iconAnchor: [21, 21],
            })
          },
        })
      : L.featureGroup()

    for (const item of items) {
      const marker = L.marker([item.latitude, item.longitude], {
        icon: createPropertyDivIcon(item, item.id === selectedIdRef.current, t),
        title: item.title,
        alt: item.title,
      })

      marker.bindPopup(
        () =>
          buildPopupElement(item, locale, t, transactionTypes, (slug) =>
            onNavigateRef.current(slug),
          ),
        {
          className: 'nfas-leaflet-popup',
          maxWidth: 280,
          minWidth: 260,
          autoPanPadding: [24, 24],
        },
      )

      marker.on('click', () => {
        onSelectRef.current(item.id)
      })

      markerMap.set(item.id, marker)
      itemMap.set(item.id, item)
      layerGroup.addLayer(marker)
    }

    layerGroup.addTo(map)
    layerGroupRef.current = layerGroup
    markersByIdRef.current = markerMap
    itemsByIdRef.current = itemMap

    fitBoundsToItems(items, false)

    return () => {
      if (map.hasLayer(layerGroup)) {
        map.removeLayer(layerGroup)
      }
      layerGroup.clearLayers()
    }
  }, [items, map, fitBoundsToItems, locale, t, transactionTypes])

  // Highlight selected marker & open its popup without tearing down clusters
  useEffect(() => {
    markersByIdRef.current.forEach((marker, id) => {
      const item = itemsByIdRef.current.get(id)
      if (!item) return
      marker.setIcon(createPropertyDivIcon(item, id === selectedId, t))
      marker.setZIndexOffset(id === selectedId ? 1000 : 0)
    })

    if (!selectedId) return
    const targetMarker = markersByIdRef.current.get(selectedId)
    const layerGroup = layerGroupRef.current
    if (!targetMarker || !layerGroup) return

    const clusterGroup = layerGroup as L.MarkerClusterGroup
    if (typeof clusterGroup.zoomToShowLayer === 'function') {
      clusterGroup.zoomToShowLayer(targetMarker, () => {
        if (!targetMarker.isPopupOpen()) {
          targetMarker.openPopup()
        }
      })
    } else {
      map.panTo(targetMarker.getLatLng(), { animate: true })
      if (!targetMarker.isPopupOpen()) {
        targetMarker.openPopup()
      }
    }
  }, [selectedId, map, t])

  return null
}

export function LeafletPropertyMapCanvas({
  items,
  selectedId,
  locale = 'ar',
  transactionTypes = [],
  onSelectProperty,
  onNavigateSlug,
}: LeafletPropertyMapCanvasProps) {
  const fitAllFnRef = useRef<(() => void) | null>(null)
  const [tileIssue, setTileIssue] = useState(false)
  const t = useMemo(() => getDictionary(locale), [locale])

  const registerFitAll = useCallback((fn: () => void) => {
    fitAllFnRef.current = fn
  }, [])

  const validItems = useMemo(
    () =>
      items
        .map((item) => ({
          ...item,
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
        }))
        .filter((item) => isValidCoordinatePair(item.latitude, item.longitude)),
    [items],
  )

  return (
    <div className="relative h-full w-full min-h-[380px]">
      <MapContainer
        center={MOROCCO_DEFAULT_CENTER}
        zoom={MOROCCO_DEFAULT_ZOOM}
        minZoom={5}
        maxZoom={18}
        scrollWheelZoom={false}
        zoomControl={false}
        className="nfas-leaflet-map h-full w-full"
        aria-label={t.map.mapAria}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          maxZoom={18}
          eventHandlers={{
            tileerror: () => setTileIssue(true),
            tileload: () => setTileIssue(false),
          }}
        />
        <ZoomControl position={locale === 'ar' ? 'bottomleft' : 'bottomright'} />
        <MapInteractionController
          items={validItems}
          selectedId={selectedId}
          locale={locale}
          t={t}
          transactionTypes={transactionTypes}
          onSelectProperty={onSelectProperty}
          onNavigateSlug={onNavigateSlug}
          registerFitAll={registerFitAll}
        />
      </MapContainer>

      {tileIssue && (
        <div
          role="status"
          className="absolute bottom-3 start-3 z-20 rounded-lg bg-[#0C2D26]/90 px-3 py-1.5 text-[11px] font-medium text-white shadow-md"
        >
          {t.map.tileIssue}
        </div>
      )}

      {validItems.length > 0 && (
        <button
          type="button"
          onClick={() => fitAllFnRef.current?.()}
          aria-label={t.map.fitAllAria}
          className="absolute top-3 end-3 z-20 inline-flex items-center gap-1.5 rounded-lg bg-white/95 border border-[#E2DDD0] px-3 py-2 text-xs font-bold text-[#123D32] shadow-md hover:bg-[#F7F5EF] transition-colors"
        >
          <Maximize2 className="size-3.5 text-[#C6A052]" />
          <span>{t.map.fitAllLabel}</span>
        </button>
      )}
    </div>
  )
}
