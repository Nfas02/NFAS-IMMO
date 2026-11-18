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
import { getLocationsByType } from '@/lib/catalog-defaults'
import { formatPropertyPrice } from '@/lib/morocco'
import type { MapPropertiesResponse, MapPropertyMarker } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

interface MapCanvasProps {
  items: MapPropertyMarker[]
  selectedId: string | null
  onSelectProperty: (id: string) => void
  onNavigateSlug: (slug: string) => void
}

interface MapFilterState {
  city: string
  type: string
  transaction: string
  minPrice: string
  maxPrice: string
}

const EMPTY_MAP_FILTERS: MapFilterState = {
  city: '',
  type: '',
  transaction: '',
  minPrice: '',
  maxPrice: '',
}

const MAP_LOAD_TIMEOUT_MS = 15000

class MapRenderErrorBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onRetry: () => void }) {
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
            تعذر تهيئة الخريطة التفاعلية في المتصفح.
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
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

function buildMapQueryString(filters: MapFilterState): string {
  const params = new URLSearchParams()
  if (filters.city) params.set('city', filters.city)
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
  const { catalog } = usePlatform()
  const [filters, setFilters] = useState<MapFilterState>(EMPTY_MAP_FILTERS)
  const [data, setData] = useState<MapPropertiesResponse>(initialData)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const mapCities = useMemo(
    () => getLocationsByType(catalog.locations, 'city_commune'),
    [catalog.locations],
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
    filters.city ||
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
          { signal: controller.signal },
        )
        const payload = (await res.json()) as MapPropertiesResponse & {
          error?: string
        }
        if (!res.ok) {
          throw new Error(payload.error || 'تعذر تحميل بيانات الخريطة.')
        }
        setData(payload)
        setSelectedId((prev) =>
          prev && payload.items.some((item) => item.id === prev) ? prev : null,
        )
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return
        setError(
          err instanceof Error
            ? err.message
            : 'حدث خطأ أثناء تحديث مواقع العقارات.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    },
    [],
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
            <p className="text-xs font-bold text-[#9B7732]">الاستكشاف الجغرافي</p>
            <h2
              id="property-map-heading"
              className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#123D32] text-balance"
            >
              اكتشف العقارات على الخريطة
            </h2>
            <p className="text-sm sm:text-base text-[#58655E] max-w-2xl">
              استكشف مواقع العقارات واكتشف الفرص العقارية في مختلف مدن المغرب.
            </p>
          </div>

          <Link
            href="/properties"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#123D32] hover:text-[#C6A052] transition-colors whitespace-nowrap shrink-0"
          >
            <span>عرض الكتالوج الكامل</span>
            <ArrowLeft className="size-4" />
          </Link>
        </div>

        {/* Synchronized Map Filter Bar */}
        <div className="rounded-2xl bg-[#F7F5EF] border border-[#E2DDD0] p-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>المدينة</span>
              <select
                aria-label="تصفية الخريطة حسب المدينة"
                value={filters.city}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, city: e.target.value }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">جميع المدن</option>
                {mapCities.map((city) => (
                  <option key={city.id} value={city.name_ar}>
                    {city.name_ar}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>نوع العقار</span>
              <select
                aria-label="تصفية الخريطة حسب نوع العقار"
                value={filters.type}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, type: e.target.value }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">جميع الأنواع</option>
                {catalog.propertyTypes.map((pt) => (
                  <option key={pt.id} value={pt.code}>
                    {pt.name_ar}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>نوع المعاملة</span>
              <select
                aria-label="تصفية الخريطة حسب نوع المعاملة"
                value={filters.transaction}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    transaction: e.target.value,
                  }))
                }
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">بيع أو كراء</option>
                {catalog.transactionTypes.map((tx) => (
                  <option key={tx.id} value={tx.code}>
                    {tx.name_ar}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>الحد الأدنى للسعر (د.م.)</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label="الحد الأدنى للسعر على الخريطة"
                value={filters.minPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, minPrice: e.target.value }))
                }
                placeholder="مثال: 500000"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-white border border-[#E2DDD0] px-3.5 py-2 text-xs text-[#58655E]">
              <span>الحد الأقصى للسعر (د.م.)</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                aria-label="الحد الأقصى للسعر على الخريطة"
                value={filters.maxPrice}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
                }
                placeholder="مثال: 3500000"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#58655E]">
              <span>
                العقارات الظاهرة على الخريطة:{' '}
                <strong className="font-bold tabular-nums text-[#123D32]">
                  {data.total}
                </strong>
              </span>
              {data.totalWithoutCoordinates > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    توجد{' '}
                    <span className="font-semibold tabular-nums">
                      {data.totalWithoutCoordinates}
                    </span>{' '}
                    عقارات إضافية في{' '}
                    <Link
                      href="/properties"
                      className="font-semibold text-[#123D32] underline underline-offset-4 hover:text-[#C6A052]"
                    >
                      القائمة الكاملة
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
              <span>إعادة تعيين الفلاتر</span>
            </button>
          </div>
        </div>

        {/* Map Canvas + Synchronized Sidebar List */}
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 relative h-[380px] sm:h-[460px] lg:h-[560px] min-h-[380px] w-full overflow-hidden rounded-2xl border border-[#E2DDD0] bg-[#ECE8DD]">
            {loading && (
              <div
                aria-live="polite"
                className="absolute top-3 right-3 z-30 rounded-lg bg-[#0C2D26]/90 px-3 py-1.5 text-xs font-medium text-white shadow-md"
              >
                جاري تحديث المواقع...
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
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            ) : mapLoadStatus === 'error' ? (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#F7F5EF]">
                <AlertCircle className="size-8 text-red-700" />
                <p className="text-sm font-bold text-[#202923]">
                  تعذر تحميل الخريطة التفاعلية.
                </p>
                <button
                  type="button"
                  onClick={handleRetryMapLoad}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26]"
                >
                  <RefreshCw className="size-3.5" />
                  <span>إعادة تحميل الخريطة</span>
                </button>
              </div>
            ) : mapLoadStatus === 'ready' && MapCanvas ? (
              <MapRenderErrorBoundary onRetry={handleRetryMapLoad}>
                <MapCanvas
                  items={data.items}
                  selectedId={selectedId}
                  onSelectProperty={(id) => setSelectedId(id)}
                  onNavigateSlug={(slug) =>
                    router.push(`/properties/${encodeURIComponent(slug)}`)
                  }
                />
              </MapRenderErrorBoundary>
            ) : (
              <div
                aria-label="جاري تحميل الخريطة التفاعلية"
                className="h-full w-full animate-pulse bg-[#ECE8DD] flex items-center justify-center text-sm font-medium text-[#58655E]"
              >
                جاري تحميل الخريطة التفاعلية...
              </div>
            )}
          </div>

          <aside
            aria-label="قائمة العقارات المعروضة على الخريطة"
            className="lg:col-span-4 flex flex-col rounded-2xl border border-[#E2DDD0] bg-[#F7F5EF] overflow-hidden lg:h-[560px]"
          >
            <div className="px-4 py-3.5 bg-[#123D32] text-white flex items-center justify-between gap-2">
              <span className="text-sm font-bold">العقارات المحددة جغرافياً</span>
              <span className="text-xs tabular-nums text-[#C6A052] font-bold">
                {data.items.length}
              </span>
            </div>

            {loading && data.items.length === 0 ? (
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
                  إعادة التحميل
                </button>
              </div>
            ) : data.items.length === 0 ? (
              <div className="p-8 text-center space-y-3 my-auto">
                <MapPin className="size-7 mx-auto text-[#C6A052]" />
                <h3 className="text-sm font-bold text-[#123D32]">
                  لا توجد عقارات مطابقة بإحداثيات على الخريطة
                </h3>
                <p className="text-xs text-[#58655E] leading-6">
                  {hasActiveFilters
                    ? 'جرّب تعديل المدينة أو توسيع نطاق السعر لإظهار المزيد من المواقع.'
                    : 'يمكنك تصفح جميع العقارات المنشورة في صفحة الكتالوج.'}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    إعادة تعيين الفلاتر
                  </button>
                ) : (
                  <Link
                    href="/properties"
                    className="inline-block rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    تصفح العقارات
                  </Link>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {data.items.map((item) => {
                  const isSelected = item.id === selectedId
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
                        className="w-full text-right p-3 flex items-start gap-3"
                      >
                        <div className="relative size-18 rounded-lg overflow-hidden shrink-0 bg-[#ECE8DD]">
                          <Image
                            src={item.cover_image || '/images/villa-benslimane.jpg'}
                            alt={item.title}
                            fill
                            sizes="72px"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] text-[#58655E]">
                            <span className="font-semibold text-[#123D32]">
                              {item.transaction_type_code === 'seasonal_rent'
                                ? 'للكراء الموسمي'
                                : item.transaction_type === 'rent'
                                  ? 'للكراء'
                                  : 'للبيع'}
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
                              {formatPropertyPrice(item.price, item.transaction_type)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#58655E] tabular-nums">
                              <Maximize2 className="size-3" />
                              {item.surface_area} م²
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="px-3 pb-2.5 flex items-center justify-end">
                        <Link
                          href={`/properties/${item.slug}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123D32] hover:text-[#C6A052] transition-colors"
                        >
                          <span>عرض التفاصيل</span>
                          <ArrowLeft className="size-3" />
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
