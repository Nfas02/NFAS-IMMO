'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
} from 'lucide-react'
import { inspectAndRepairPropertyLocation } from '@/lib/catalog-defaults'
import { localizePath } from '@/lib/i18n'
import type {
  LocationNode,
  PaginatedPropertiesResponse,
  PropertySearchParams,
} from '@/lib/types'
import { Footer } from './Footer'
import { Navbar } from './Navbar'
import { usePlatform } from './PlatformProvider'
import { PropertyCard } from './PropertyCard'
import {
  EMPTY_FILTER_VALUES,
  SearchFilterBar,
  type FilterValues,
} from './SearchFilterBar'

function readFiltersFromSearchParams(
  sp: URLSearchParams,
  locations: LocationNode[] = [],
): FilterValues {
  const rawRegionId = sp.get('regionId') || ''
  const rawProvinceId = sp.get('provinceId') || ''
  const rawCityId = sp.get('cityId') || ''
  const rawCity = sp.get('city') || ''
  const rawNeighborhoodId = sp.get('neighborhoodId') || ''
  const rawNeighborhood = sp.get('neighborhood') || ''

  let regionId = rawRegionId
  let provinceId = rawProvinceId
  let cityId = rawCityId
  let city = rawCity
  let neighborhoodId = rawNeighborhoodId
  let neighborhood = rawNeighborhood

  if (
    locations.length > 0 &&
    (rawRegionId ||
      rawProvinceId ||
      rawCityId ||
      rawCity ||
      rawNeighborhoodId ||
      rawNeighborhood)
  ) {
    const repaired = inspectAndRepairPropertyLocation(locations, {
      region_id: rawRegionId || null,
      province_id: rawProvinceId || null,
      city_id: rawCityId || null,
      neighborhood_id: rawNeighborhoodId || null,
      city: rawCity,
      neighborhood: rawNeighborhood,
    })
    regionId = repaired.region_id
    provinceId = repaired.province_id
    cityId = repaired.city_id
    city = repaired.city
    neighborhoodId = repaired.neighborhood_id
    neighborhood = repaired.neighborhood
  }

  return {
    q: sp.get('q') || '',
    type: sp.get('type') || '',
    regionId,
    provinceId,
    cityId,
    city,
    neighborhoodId,
    neighborhood,
    transaction: sp.get('transaction') || '',
    minPrice: sp.get('minPrice') || '',
    maxPrice: sp.get('maxPrice') || '',
    minArea: sp.get('minArea') || '',
    bedrooms: sp.get('bedrooms') || '',
    bathrooms: sp.get('bathrooms') || '',
  }
}

export function PropertiesCatalogClient({
  initialData,
}: {
  initialData: PaginatedPropertiesResponse
}) {
  const router = useRouter()
  const { catalog, locale, t } = usePlatform()
  const searchParams = useSearchParams()
  const searchParamsKey = searchParams.toString()
  const lastAppliedQueryRef = useRef<string>(searchParamsKey)
  const abortRef = useRef<AbortController | null>(null)

  const [filters, setFilters] = useState<FilterValues>(() =>
    readFiltersFromSearchParams(searchParams, catalog.locations),
  )
  const [sort, setSort] = useState<NonNullable<PropertySearchParams['sort']>>(
    () => {
      const s = searchParams.get('sort')
      return s === 'price_asc' || s === 'price_desc' || s === 'area_desc'
        ? s
        : 'newest'
    },
  )
  const [page, setPage] = useState<number>(
    () => Number(searchParams.get('page')) || 1,
  )
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [data, setData] = useState<PaginatedPropertiesResponse>(initialData)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const propertiesBasePath = localizePath('/properties', locale)

  const fetchProperties = useCallback(
    async (
      nextFilters: FilterValues,
      nextSort: NonNullable<PropertySearchParams['sort']>,
      nextPage: number,
      syncUrl = true,
    ) => {
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setLoading(true)
      setError(null)
      const params = new URLSearchParams()
      Object.entries(nextFilters).forEach(([k, v]) => {
        if (typeof v === 'string' && v.trim()) {
          params.set(k, v.trim())
        }
      })
      if (nextSort !== 'newest') params.set('sort', nextSort)
      if (nextPage > 1) params.set('page', String(nextPage))
      params.set('limit', '9')

      const urlQuery = new URLSearchParams(params)
      urlQuery.delete('limit')
      const qsUrl = urlQuery.toString()
      lastAppliedQueryRef.current = qsUrl
      if (syncUrl) {
        router.replace(qsUrl ? `${propertiesBasePath}?${qsUrl}` : propertiesBasePath, {
          scroll: false,
        })
      }

      try {
        const res = await fetch(`/api/properties?${params.toString()}`, {
          headers: { 'x-nfas-locale': locale },
          signal: controller.signal,
        })
        const payload = (await res.json()) as PaginatedPropertiesResponse & {
          error?: string
        }
        if (!res.ok) {
          throw new Error(payload.error || t.catalog.loadError)
        }
        if (!controller.signal.aborted) {
          setData(payload)
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(
          err instanceof Error ? err.message : t.catalog.loadGenericError,
        )
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
        }
      }
    },
    [router, propertiesBasePath, locale, t.catalog.loadError, t.catalog.loadGenericError],
  )

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (searchParamsKey === lastAppliedQueryRef.current) return
    lastAppliedQueryRef.current = searchParamsKey
    const nextParams = new URLSearchParams(searchParamsKey)
    const synced = readFiltersFromSearchParams(nextParams, catalog.locations)
    const s = nextParams.get('sort')
    const syncedSort: NonNullable<PropertySearchParams['sort']> =
      s === 'price_asc' || s === 'price_desc' || s === 'area_desc'
        ? s
        : 'newest'
    const syncedPage = Number(nextParams.get('page')) || 1
    setFilters(synced)
    setSort(syncedSort)
    setPage(syncedPage)
    void fetchProperties(synced, syncedSort, syncedPage, false)
  }, [searchParamsKey, catalog.locations, fetchProperties])

  function handleSearch(next: FilterValues) {
    setPage(1)
    void fetchProperties(next, sort, 1)
  }

  function handleReset() {
    setFilters(EMPTY_FILTER_VALUES)
    setSort('newest')
    setPage(1)
    void fetchProperties(EMPTY_FILTER_VALUES, 'newest', 1)
  }

  function handleSortChange(nextSort: NonNullable<PropertySearchParams['sort']>) {
    setSort(nextSort)
    setPage(1)
    void fetchProperties(filters, nextSort, 1)
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage)
    void fetchProperties(filters, sort, nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10 py-10 space-y-8">
        <section className="space-y-2">
          <p className="text-xs font-bold text-[#9B7732]">{t.catalog.eyebrow}</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#123D32]">
            {t.catalog.title}
          </h1>
          <p className="text-sm text-[#58655E]">{t.catalog.subtitle}</p>
        </section>

        <SearchFilterBar
          values={filters}
          onChange={setFilters}
          onSubmit={handleSearch}
          onReset={handleReset}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DDD0] pb-4">
          <p className="text-sm text-[#58655E]">
            {t.catalog.resultsShown}{' '}
            <span className="font-bold tabular-nums text-[#123D32]">
              {data.total}
            </span>{' '}
            {t.catalog.propertyUnit}
          </p>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-[#58655E]">
              <span>{t.catalog.sortLabel}</span>
              <select
                value={sort}
                onChange={(e) =>
                  handleSortChange(
                    e.target.value as NonNullable<PropertySearchParams['sort']>,
                  )
                }
                className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs font-medium text-[#202923] outline-none focus:border-[#123D32]"
              >
                <option value="newest">{t.catalog.sortNewest}</option>
                <option value="price_asc">{t.catalog.sortPriceAsc}</option>
                <option value="price_desc">{t.catalog.sortPriceDesc}</option>
                <option value="area_desc">{t.catalog.sortAreaDesc}</option>
              </select>
            </label>

            <div className="flex items-center rounded-lg border border-[#E2DDD0] bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label={t.catalog.gridViewLabel}
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#123D32] text-white'
                    : 'text-[#58655E] hover:text-[#202923]'
                }`}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label={t.catalog.listViewLabel}
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[#123D32] text-white'
                    : 'text-[#58655E] hover:text-[#202923]'
                }`}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-pulse">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-96 rounded-2xl bg-white border border-[#E2DDD0]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white border border-red-200 p-8 text-center space-y-3">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={() => void fetchProperties(filters, sort, page)}
              className="rounded-lg bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white"
            >
              {t.common.retry}
            </button>
          </div>
        ) : data.items.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#E2DDD0] p-12 text-center space-y-4">
            <h2 className="text-lg font-bold text-[#123D32]">
              {t.catalog.emptyTitle}
            </h2>
            <p className="text-sm text-[#58655E]">{t.catalog.emptySubtitle}</p>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg bg-[#123D32] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26]"
            >
              {t.catalog.clearFilters}
            </button>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid gap-6 md:grid-cols-2 lg:grid-cols-3'
                : 'space-y-5'
            }
          >
            {data.items.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                layout={viewMode}
              />
            ))}
          </div>
        )}

        {data.totalPages > 1 && (
          <nav
            aria-label={t.catalog.paginationAria}
            className="flex items-center justify-center gap-2 pt-4"
          >
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => handlePageChange(data.page - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs font-medium text-[#202923] disabled:opacity-40 hover:bg-[#ECE8DD]"
            >
              <ChevronRight className="size-4 ltr:rotate-180" />
              <span>{t.catalog.previous}</span>
            </button>

            <span className="px-3 text-xs font-medium tabular-nums text-[#58655E]">
              {t.catalog.pageLabel} {data.page} {t.catalog.ofLabel}{' '}
              {data.totalPages}
            </span>

            <button
              type="button"
              disabled={data.page >= data.totalPages}
              onClick={() => handlePageChange(data.page + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs font-medium text-[#202923] disabled:opacity-40 hover:bg-[#ECE8DD]"
            >
              <span>{t.catalog.next}</span>
              <ChevronLeft className="size-4 ltr:rotate-180" />
            </button>
          </nav>
        )}
      </main>

      <Footer />
    </div>
  )
}
