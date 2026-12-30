'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Component,
  type ComponentType,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  AlertCircle,
  ArrowLeft,
  MapPin,
  Maximize2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import {
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
} from '@/lib/catalog-defaults'
import {
  getLocalizedLocationName,
  getLocalizedMapMarker,
  getLocalizedTaxonomyName,
  resolveTransactionBadgeLabel,
} from '@/lib/i18n-content'
import { localizePath } from '@/lib/i18n'
import { formatPropertyPrice } from '@/lib/morocco'
import { getResolvedMedia, getVisiblePropertyTypes } from '@/lib/site-content'
import type {
  Locale,
  MapPropertiesResponse,
  MapPropertyMarker,
  TransactionTypeOption,
} from '@/lib/types'
import { usePlatform } from './PlatformProvider'

interface MapCanvasProps {
  items: MapPropertyMarker[]
  selectedId: string | null
  locale?: Locale
  transactionTypes?: TransactionTypeOption[]
  onSelectProperty: (id: string) => void
  onNavigateSlug: (slug: string) => void
}

interface MapFilterState {
  regionId: string
  provinceId: string
  cityId: string
  city: string
  neighborhoodId: string
  neighborhood: string
  type: string
  transaction: string
  minPrice: string
  maxPrice: string
}

const EMPTY_MAP_FILTERS: MapFilterState = {
  regionId: '',
  provinceId: '',
  cityId: '',
  city: '',
  neighborhoodId: '',
  neighborhood: '',
  type: '',
  transaction: '',
  minPrice: '',
  maxPrice: '',
}

const MAP_LOAD_TIMEOUT_MS = 15000

class MapRenderErrorBoundary extends Component<
  {
    children: ReactNode
    onRetry: () => void
    errorMessage: string
    retryLabel: string
  },
  { hasError: boolean }
> {
  constructor(props: {
    children: ReactNode
    onRetry: () => void
    errorMessage: string
    retryLabel: string
  }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Property map render error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full min-h-[380px] flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#F7F5EF]">
          <AlertCircle className="size-8 text-red-700" />
          <p className="text-sm font-bold text-[#202923]">
            {this.props.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false })
              this.props.onRetry()
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26]"
          >
            <RefreshCw className="size-3.5" />
            <span>{this.props.retryLabel}</span>
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

function buildMapQueryString(filters: MapFilterState): string {
  const params = new URLSearchParams()
  if (filters.regionId) params.set('regionId', filters.regionId)
  if (filters.provinceId) params.set('provinceId', filters.provinceId)
  if (filters.cityId) params.set('cityId', filters.cityId)
  if (filters.city) params.set('city', filters.city)
  if (filters.neighborhoodId) params.set('neighborhoodId', filters.neighborhoodId)
  if (filters.neighborhood) params.set('neighborhood', filters.neighborhood)
  if (filters.type) params.set('type', filters.type)
  if (filters.transaction) params.set('transaction', filters.transaction)
  if (filters.minPrice.trim()) params.set('minPrice', filters.minPrice.trim())
  if (filters.maxPrice.trim()) params.set('maxPrice', filters.maxPrice.trim())
  return params.toString()
}

export function PropertyMapSection({
  initialData,
}: {
  initialData: MapPropertiesResponse
}) {
  const router = useRouter()
  const { locale, t, catalog, settings } = usePlatform()
  const visiblePropertyTypes = useMemo(
    () => getVisiblePropertyTypes(catalog.propertyTypes, settings),
    [catalog.propertyTypes, settings],
  )
  const defaultPropertyImage = getResolvedMedia(settings, 'default_property', locale, '').url
  const [filters, setFilters] = useState<MapFilterState>(EMPTY_MAP_FILTERS)
  const [data, setData] = useState<MapPropertiesResponse>(initialData)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const propertiesPath = localizePath('/properties', locale)

  const mapRegions = useMemo(
    () => getLocationsByType(catalog.locations, 'region'),
    [catalog.locations],
  )
  const mapProvinces = useMemo(
    () =>
      getFilteredProvinces(catalog.locations, filters.regionId || null, {
        requireParent: true,
      }),
    [catalog.locations, filters.regionId],
  )
  const mapCities = useMemo(
    () =>
      getFilteredCities(
        catalog.locations,
        {
          regionId: filters.regionId || null,
          provinceId: filters.provinceId || null,
          requireParent: true,
        },
      ),
    [catalog.locations, filters.regionId, filters.provinceId],
  )
  const mapNeighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        regionId: filters.regionId || null,
        provinceId: filters.provinceId || null,
        cityId: filters.cityId || null,
        requireParent: true,
      }),
    [catalog.locations, filters.regionId, filters.provinceId, filters.cityId],
  )

  const localizedItems = useMemo(
    () =>
      data.items.map((item) => getLocalizedMapMarker(item, locale, catalog)),
    [data.items, locale, catalog],
  )

  const [MapCanvas, setMapCanvas] =
    useState<ComponentType<MapCanvasProps> | null>(null)
  const [mapLoadStatus, setMapLoadStatus] = useState<
    'loading' | 'ready' | 'error'
  >('loading')
  const [mapLoadAttempt, setMapLoadAttempt] = useState(0)

  const lastQueryRef = useRef<string>('')
  const abortRef = useRef<AbortController | null>(null)

  const queryString = useMemo(() => buildMapQueryString(filters), [filters])

  const hasActiveFilters = Boolean(
    filters.regionId ||
      filters.provinceId ||
      filters.cityId ||
      filters.city ||
      filters.neighborhoodId ||
      filters.neighborhood ||
      filters.type ||
      filters.transaction ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim(),
  )

  useEffect(() => {
    let active = true

    const timeoutId = setTimeout(() => {
      if (active) {
        setMapLoadStatus((current) =>
          current === 'ready' ? 'ready' : 'error',
        )
      }
    }, MAP_LOAD_TIMEOUT_MS)

    import('./LeafletPropertyMapCanvas')
      .then((mod) => {
        if (!active) return
        clearTimeout(timeoutId)
        setMapCanvas(() => mod.LeafletPropertyMapCanvas)
        setMapLoadStatus('ready')
      })
      .catch((err) => {
        if (!active) return
        clearTimeout(timeoutId)
        console.error('Failed to load LeafletPropertyMapCanvas:', err)
        setMapLoadStatus('error')
      })

    return () => {
      active = false
      clearTimeout(timeoutId)
    }
  }, [mapLoadAttempt])

  const fetchMapItems = useCallback(
    async (qs: string, force = false) => {
      if (!force && qs === lastQueryRef.current) return
      lastQueryRef.current = qs

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)

      try {
        const res = await fetch(
          qs ? `/api/properties/map?${qs}` : '/api/properties/map',
          {
            signal: controller.signal,
            headers: { 'x-nfas-locale': locale },
          },
        )
        const payload = (await res.json()) as MapPropertiesResponse & {
          error?: string
        }
        if (!res.ok) {
          throw new Error(payload.error || t.map.fetchError)
        }
        setData(payload)
        setSelectedId((prev) =>
          prev && payload.items.some((item) => item.id === prev) ? prev : null,
        )
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : t.map.updateError)
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    },
    [locale, t.map.fetchError, t.map.updateError],
  )

  useEffect(() => {
    if (queryString === lastQueryRef.current) return
    const timer = setTimeout(() => {
      void fetchMapItems(queryString)
    }, 250)
    return () => clearTimeout(timer)
  }, [queryString, fetchMapItems])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  function handleReset() {
    setFilters(EMPTY_MAP_FILTERS)
    if (lastQueryRef.current !== '') {
      void fetchMapItems('', true)
    }
  }

  function handleRetryMapLoad() {
    setMapCanvas(null)
    setMapLoadStatus('loading')
    setMapLoadAttempt((prev) => prev + 1)
  }

  return (
    <section
      id="property-map"
      aria-labelledby="property-map-heading"
      className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pb-20"
    >
      <div className="rounded-3xl bg-white border border-[#E2DDD0] p-5 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold text-[#9B7732]">{t.map.eyebrow}</p>
            <h2
              id="property-map-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#123D32] text-balance"
            >
              {t.map.title}
            </h2>
            <p className="text-sm sm:text-base text-[#58655E] max-w-2xl">
              {t.map.subtitle}
            </p>
          </div>

          <Link
            href={propertiesPath}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#123D32] hover:text-[#C6A052] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.map.viewFullCatalog}</span>
            <ArrowLeft className="size-4 ltr:rotate-180" />
          </Link>
        </div>

        {/* Synchronized Map Filter Bar */}
        <div className="rounded-2xl bg-[#F7F5EF] border border-[#E2DDD0] p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.regionLabel}</span>
              <select
                aria-label={t.map.regionAria}
                value={filters.regionId}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    regionId: e.target.value,
                    provinceId: '',
                    cityId: '',
                    city: '',
                    neighborhoodId: '',
                    neighborhood: '',
                  }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">{t.map.allRegions}</option>
                {mapRegions.map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {getLocalizedLocationName(reg, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.provinceLabel}</span>
              <select
                aria-label={t.map.provinceAria}
                value={filters.provinceId}
                disabled={!filters.regionId || mapProvinces.length === 0}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    provinceId: e.target.value,
                    cityId: '',
                    city: '',
                    neighborhoodId: '',
                    neighborhood: '',
                  }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!filters.regionId
                    ? t.map.selectRegionFirst
                    : mapProvinces.length === 0
                      ? t.map.noProvinces
                      : t.map.allProvinces}
                </option>
                {mapProvinces.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {getLocalizedLocationName(prov, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.cityLabel}</span>
              <select
                aria-label={t.map.cityAria}
                value={filters.cityId}
                disabled={
                  (!filters.provinceId && mapCities.length === 0) ||
                  mapCities.length === 0
                }
                onChange={(e) => {
                  const chosenId = e.target.value
                  const chosenCity = mapCities.find((c) => c.id === chosenId)
                  setFilters((prev) => ({
                    ...prev,
                    cityId: chosenId,
                    city: chosenCity ? chosenCity.name_ar : '',
                    neighborhoodId: '',
                    neighborhood: '',
                  }))
                }}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!filters.regionId
                    ? t.map.selectRegionFirst
                    : !filters.provinceId && mapCities.length === 0
                      ? t.map.selectProvinceFirst
                      : mapCities.length === 0
                        ? t.map.noCities
                        : t.map.allCities}
                </option>
                {mapCities.map((city) => (
                  <option key={city.id} value={city.id}>
                    {getLocalizedLocationName(city, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.neighborhoodLabel}</span>
              <select
                aria-label={t.map.neighborhoodAria}
                value={filters.neighborhoodId}
                disabled={!filters.cityId || mapNeighborhoods.length === 0}
                onChange={(e) => {
                  const chosenId = e.target.value
                  const chosenNh = mapNeighborhoods.find(
                    (n) => n.id === chosenId,
                  )
                  setFilters((prev) => ({
                    ...prev,
                    neighborhoodId: chosenId,
                    neighborhood: chosenNh ? chosenNh.name_ar : '',
                  }))
                }}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!filters.cityId
                    ? t.map.selectCityFirst
                    : mapNeighborhoods.length === 0
                      ? t.map.noNeighborhoods
                      : t.map.allNeighborhoods}
                </option>
                {mapNeighborhoods.map((nh) => (
                  <option key={nh.id} value={nh.id}>
                    {getLocalizedLocationName(nh, locale)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.typeLabel}</span>
              <select
                aria-label={t.map.typeAria}
                value={filters.type}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, type: e.target.value }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">{t.map.allTypes}</option>
                {visiblePropertyTypes.map((pt) => (
                  <option key={pt.id} value={pt.code}>
                    {getLocalizedTaxonomyName(pt, 'property_types', locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.transactionLabel}</span>
              <select
                aria-label={t.map.transactionAria}
                value={filters.transaction}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    transaction: e.target.value,
                  }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">{t.map.allTransactions}</option>
                {catalog.transactionTypes.map((tx) => (
                  <option key={tx.id} value={tx.code}>
                    {getLocalizedTaxonomyName(tx, 'transaction_types', locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.minPriceLabel}</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label={t.map.minPriceAria}
                value={filters.minPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                }
                placeholder={t.map.minPlaceholder}
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>{t.map.maxPriceLabel}</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label={t.map.maxPriceAria}
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                }
                placeholder={t.map.maxPlaceholder}
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#58655E]">
              <span>
                {t.map.visibleCount}{' '}
                <strong className="font-bold tabular-nums text-[#123D32]">
                  {data.total}
                </strong>
              </span>
              {data.totalWithoutCoordinates > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.map.additionalPrefix}{' '}
                    <span className="font-semibold tabular-nums">
                      {data.totalWithoutCoordinates}
                    </span>{' '}
                    {t.map.additionalMiddle}{' '}
                    <Link
                      href={propertiesPath}
                      className="font-semibold text-[#123D32] underline underline-offset-4 hover:text-[#C6A052]"
                    >
                      {t.map.fullListLink}
                    </Link>
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleReset}
              disabled={!hasActiveFilters && !error}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] bg-white px-4 py-2 text-xs font-medium text-[#202923] hover:bg-[#ECE8DD] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="size-3.5" />
              <span>{t.map.resetFilters}</span>
            </button>
          </div>
        </div>

        {/* Map Canvas + Synchronized Sidebar List */}
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 relative h-[380px] sm:h-[460px] lg:h-[560px] min-h-[380px] w-full overflow-hidden rounded-2xl border border-[#E2DDD0] bg-[#ECE8DD]">
            {loading && (
              <div
                aria-live="polite"
                className="absolute top-3 end-3 z-30 rounded-lg bg-[#0C2D26]/90 px-3 py-1.5 text-xs font-medium text-white shadow-md"
              >
                {t.map.updatingLocations}
              </div>
            )}

            {error ? (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#F7F5EF]">
                <AlertCircle className="size-8 text-red-700" />
                <p className="text-sm font-bold text-[#202923]">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchMapItems(queryString, true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26]"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t.common.retry}</span>
                </button>
              </div>
            ) : mapLoadStatus === 'error' ? (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#F7F5EF]">
                <AlertCircle className="size-8 text-red-700" />
                <p className="text-sm font-bold text-[#202923]">
                  {t.map.loadError}
                </p>
                <button
                  type="button"
                  onClick={handleRetryMapLoad}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26]"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t.map.reloadMap}</span>
                </button>
              </div>
            ) : mapLoadStatus === 'ready' && MapCanvas ? (
              <MapRenderErrorBoundary
                onRetry={handleRetryMapLoad}
                errorMessage={t.map.initError}
                retryLabel={t.common.retry}
              >
                <MapCanvas
                  items={localizedItems}
                  selectedId={selectedId}
                  locale={locale}
                  transactionTypes={catalog.transactionTypes}
                  onSelectProperty={(id) => setSelectedId(id)}
                  onNavigateSlug={(slug) =>
                    router.push(
                      localizePath(
                        `/properties/${encodeURIComponent(slug)}`,
                        locale,
                      ),
                    )
                  }
                />
              </MapRenderErrorBoundary>
            ) : (
              <div
                aria-label={t.map.loadingAria}
                className="h-full w-full animate-pulse bg-[#ECE8DD] flex items-center justify-center text-sm font-medium text-[#58655E]"
              >
                {t.map.loadingText}
              </div>
            )}
          </div>

          <aside
            aria-label={t.map.sidebarAria}
            className="lg:col-span-4 flex flex-col rounded-2xl border border-[#E2DDD0] bg-[#F7F5EF] overflow-hidden lg:h-[560px]"
          >
            <div className="px-4 py-3.5 bg-[#123D32] text-white flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{t.map.sidebarTitle}</span>
              <span className="text-xs tabular-nums text-[#C6A052] font-bold">
                {localizedItems.length}
              </span>
            </div>

            {loading && localizedItems.length === 0 ? (
              <div className="p-4 space-y-3 animate-pulse">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-xl bg-white border border-[#E2DDD0]"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="p-6 text-center space-y-3 my-auto">
                <p className="text-xs font-medium text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={() => void fetchMapItems(queryString, true)}
                  className="rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white"
                >
                  {t.common.reload}
                </button>
              </div>
            ) : localizedItems.length === 0 ? (
              <div className="p-8 text-center space-y-3 my-auto">
                <MapPin className="size-7 mx-auto text-[#C6A052]" />
                <h3 className="text-sm font-bold text-[#123D32]">
                  {t.map.noResultsTitle}
                </h3>
                <p className="text-xs text-[#58655E] leading-6">
                  {hasActiveFilters
                    ? t.map.noResultsFiltered
                    : t.map.noResultsDefault}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    {t.map.resetFilters}
                  </button>
                ) : (
                  <Link
                    href={propertiesPath}
                    className="inline-block rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    {t.map.browseProperties}
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {localizedItems.map((item) => {
                  const isSelected = item.id === selectedId
                  const txLabel = resolveTransactionBadgeLabel(
                    item.transaction_type,
                    item.transaction_type_code,
                    catalog.transactionTypes,
                    locale,
                    t.transactions,
                  )
                  const detailHref = localizePath(
                    `/properties/${item.slug}`,
                    locale,
                  )

                  return (
                    <article
                      key={item.id}
                      className={`rounded-xl border transition-colors bg-white overflow-hidden ${
                        isSelected
                          ? 'border-[#C6A052] ring-1 ring-[#C6A052]'
                          : 'border-[#E2DDD0] hover:border-[#123D32]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className="w-full text-start p-3 flex items-start gap-3"
                      >
                        <div className="relative size-18 rounded-lg overflow-hidden shrink-0 bg-[#ECE8DD]">
                          <Image
                            src={
                              item.cover_image || defaultPropertyImage
                            }
                            alt={item.title}
                            fill
                            unoptimized={!(item.cover_image || defaultPropertyImage).startsWith('/')}
                            sizes="72px"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#58655E]">
                            <span className="font-semibold text-[#123D32]">
                              {txLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.property_type}</span>
                          </div>
                          <h3 className="text-xs sm:text-sm font-bold text-[#202923] line-clamp-1">
                            {item.title}
                          </h3>
                          <p className="flex items-center gap-1 text-[11px] text-[#58655E] truncate">
                            <MapPin className="size-3 text-[#C6A052] shrink-0" />
                            <span>
                              {item.neighborhood
                                ? `${item.city} — ${item.neighborhood}`
                                : item.city}
                            </span>
                          </p>
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <span className="text-xs font-extrabold tabular-nums text-[#123D32]">
                              {formatPropertyPrice(
                                item.price,
                                item.transaction_type,
                                locale,
                              )}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#58655E] tabular-nums">
                              <Maximize2 className="size-3" />
                              {item.surface_area} {t.common.sqm}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="px-3 pb-2.5 flex items-center justify-end">
                        <Link
                          href={detailHref}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123D32] hover:text-[#C6A052] transition-colors"
                        >
                          <span>{t.common.viewDetails}</span>
                          <ArrowLeft className="size-3 ltr:rotate-180" />
                        </Link>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}
