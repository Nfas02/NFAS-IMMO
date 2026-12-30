'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft,
  Heart,
  MessageCircle,
  RefreshCw,
  Scale,
  Trash2,
  X,
} from 'lucide-react'
import { localizePath, stripLocalePrefix } from '@/lib/i18n'
import {
  getLocalizedProperty,
  resolveTransactionBadgeLabel,
} from '@/lib/i18n-content'
import {
  buildWhatsappUrl,
  formatCompareCount,
  formatPricePerSqm,
  formatPropertyPrice,
} from '@/lib/morocco'
import { getResolvedMedia } from '@/lib/site-content'
import type { Property } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

export function PlatformOverlays() {
  const pathname = usePathname() || '/'
  const {
    locale,
    t,
    catalog,
    settings,
    favoriteIds,
    pendingFavoriteIds,
    compareIds,
    compareList,
    compareLoading,
    compareError,
    favoritesOpen,
    compareOpen,
    setFavoritesOpen,
    setCompareOpen,
    toggleFavorite,
    reconcileFavoriteIds,
    removeCompare,
    clearCompare,
    refreshCompareProperties,
  } = usePlatform()

  const [favoriteProperties, setFavoriteProperties] = useState<Property[]>([])
  const [loadingFavs, setLoadingFavs] = useState(false)
  const [favError, setFavError] = useState<string | null>(null)

  const favoriteIdsKey = favoriteIds.join(',')
  const { pathname: normalizedPathname } = stripLocalePrefix(pathname)
  const isAdminRoute = normalizedPathname.startsWith('/admin')

  useEffect(() => {
    if (!favoritesOpen && !compareOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFavoritesOpen(false)
        setCompareOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [favoritesOpen, compareOpen, setFavoritesOpen, setCompareOpen])

  const loadFavoriteProperties = useCallback(async () => {
    const ids = favoriteIdsKey ? favoriteIdsKey.split(',').filter(Boolean) : []
    if (ids.length === 0) {
      setFavoriteProperties([])
      setFavError(null)
      setLoadingFavs(false)
      return
    }

    setLoadingFavs(true)
    setFavError(null)

    try {
      const res = await fetch(
        `/api/properties?ids=${encodeURIComponent(ids.join(','))}`,
        { cache: 'no-store' },
      )
      if (!res.ok) {
        throw new Error('fav_load_failed')
      }

      const data = (await res.json()) as {
        items?: Property[]
        missingIds?: string[]
      }
      const items = Array.isArray(data.items) ? data.items : []
      const missingIds = Array.isArray(data.missingIds) ? data.missingIds : []

      setFavoriteProperties(items)

      if (missingIds.length > 0) {
        const validIds = items.map((p) => p.id)
        reconcileFavoriteIds(validIds, missingIds.length)
      }
    } catch {
      setFavError(t.overlays.toastFavSyncError)
    } finally {
      setLoadingFavs(false)
    }
  }, [favoriteIdsKey, reconcileFavoriteIds, t.overlays.toastFavSyncError])

  useEffect(() => {
    if (!favoritesOpen || isAdminRoute) return
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) {
        void loadFavoriteProperties()
      }
    })
    return () => {
      cancelled = true
    }
  }, [favoritesOpen, isAdminRoute, loadFavoriteProperties])

  if (isAdminRoute) {
    return null
  }

  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    t.overlays.whatsappGreeting,
  )

  return (
    <>
      <a
        href={whatsappHref}
        target={whatsappHref.startsWith('http') ? '_blank' : undefined}
        rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
        aria-label={t.overlays.whatsappLabel}
        className="fixed bottom-4 end-4 sm:bottom-5 sm:end-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#123D32] px-4 py-3 text-xs font-bold text-white border border-[#C6A052] shadow-xl hover:bg-[#0C2D26] transition-transform hover:-translate-y-0.5"
      >
        <MessageCircle className="size-4 text-[#C6A052]" />
        <span>{t.overlays.whatsappLabel}</span>
      </a>

      {compareIds.length > 0 && !compareOpen && (
        <div
          data-testid="floating-compare-bar"
          className="fixed bottom-18 start-4 end-4 sm:bottom-5 sm:start-5 sm:end-auto z-40 flex items-center justify-between sm:justify-start gap-3 rounded-xl bg-[#0C2D26] px-4 py-3 text-white border border-[#C6A052]/50 shadow-xl"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Scale className="size-4 text-[#C6A052] shrink-0" />
            <span className="text-xs font-medium tabular-nums truncate">
              {t.overlays.selectedLabel} {formatCompareCount(compareIds.length, locale)}{' '}
              {t.overlays.forComparison}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            className="rounded-lg bg-[#C6A052] px-3 py-1.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] shrink-0 whitespace-nowrap"
          >
            {t.overlays.showComparison}
          </button>
        </div>
      )}

      {favoritesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="favorites-drawer-title"
          className="fixed inset-0 z-50 flex justify-end bg-[#0C2D26]/50 backdrop-blur-xs"
        >
          <div
            className="fixed inset-0"
            onClick={() => setFavoritesOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F7F5EF] border-s border-[#E2DDD0] shadow-2xl">
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#123D32] text-white">
              <div className="flex items-center gap-2">
                <Heart className="size-4 text-[#C6A052]" />
                <h2 id="favorites-drawer-title" className="text-base font-bold">
                  {t.overlays.favoritesTitle}
                </h2>
                {favoriteIds.length > 0 && (
                  <span className="text-xs font-mono tabular-nums text-[#C6A052]">
                    ({favoriteIds.length})
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFavoritesOpen(false)}
                aria-label={t.overlays.closeFavorites}
                className="rounded-lg p-1.5 text-white/80 hover:text-white"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {loadingFavs ? (
                <div className="space-y-3 animate-pulse">
                  {[0, 1].map((n) => (
                    <div
                      key={n}
                      className="h-24 rounded-xl bg-white border border-[#E2DDD0]"
                    />
                  ))}
                </div>
              ) : favError ? (
                <div
                  role="alert"
                  className="rounded-2xl bg-white border border-red-200 p-6 text-center space-y-3"
                >
                  <p className="text-sm font-semibold text-red-700">
                    {favError}
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadFavoriteProperties()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>{t.common.retry}</span>
                  </button>
                </div>
              ) : favoriteProperties.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#E2DDD0] p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-[#202923]">
                    {t.overlays.favoritesEmptyTitle}
                  </p>
                  <p className="text-xs text-[#58655E]">
                    {t.overlays.favoritesEmptyBody}
                  </p>
                  <Link
                    href={localizePath('/properties', locale)}
                    onClick={() => setFavoritesOpen(false)}
                    className="inline-block rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white"
                  >
                    {t.overlays.favoritesBrowse}
                  </Link>
                </div>
              ) : (
                favoriteProperties.map((rawItem) => {
                  const item = getLocalizedProperty(rawItem, locale, catalog)
                  const txLabel = resolveTransactionBadgeLabel(
                    rawItem.transaction_type,
                    rawItem.transaction_type_code,
                    catalog.transactionTypes,
                    locale,
                    t.transactions,
                  )
                  const locationText = item.neighborhood
                    ? `${item.city} · ${item.neighborhood}`
                    : item.city
                  const isPending = pendingFavoriteIds.includes(item.id)
                  const detailHref = localizePath(`/properties/${item.slug}`, locale)

                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 rounded-xl bg-white border border-[#E2DDD0] p-3"
                    >
                      <Link
                        href={detailHref}
                        onClick={() => setFavoritesOpen(false)}
                        className="relative size-22 rounded-lg overflow-hidden shrink-0 bg-[#ECE8DD]"
                      >
                        <Image
                          src={
                            item.images[0] ||
                            getResolvedMedia(settings, 'default_property', locale, item.title).url
                          }
                          alt={item.title}
                          fill
                          unoptimized={!(
                            item.images[0] ||
                            getResolvedMedia(settings, 'default_property', locale, item.title).url
                          ).startsWith('/')}
                          sizes="88px"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      </Link>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="rounded bg-[#123D32] px-2 py-0.5 text-[11px] font-semibold text-white">
                            {txLabel}
                          </span>
                          <span className="text-[11px] text-[#58655E] tabular-nums">
                            {item.surface_area > 0
                              ? `${item.surface_area} ${t.common.sqm}`
                              : '—'}
                          </span>
                        </div>
                        <Link
                          href={detailHref}
                          onClick={() => setFavoritesOpen(false)}
                          className="block text-sm font-bold text-[#202923] hover:text-[#123D32] truncate"
                        >
                          {item.title}
                        </Link>
                        <p className="text-xs text-[#58655E] truncate">
                          {locationText}
                        </p>
                        <p className="text-xs font-bold tabular-nums text-[#123D32]">
                          {formatPropertyPrice(
                            item.price,
                            item.transaction_type,
                            locale,
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => void toggleFavorite(item.id)}
                        aria-label={`${t.overlays.removeFromCompare} ${item.title}`}
                        className="rounded-lg p-2 text-[#58655E] hover:text-red-700 disabled:opacity-40 shrink-0"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </aside>
        </div>
      )}

      {compareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-3 sm:p-4 backdrop-blur-xs"
        >
          <div
            className="fixed inset-0"
            onClick={() => setCompareOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-5xl rounded-2xl bg-white border border-[#E2DDD0] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-[#123D32] text-white">
              <div className="flex items-center gap-2 min-w-0">
                <Scale className="size-4 text-[#C6A052] shrink-0" />
                <h2
                  id="compare-modal-title"
                  className="text-sm sm:text-base font-bold truncate"
                >
                  {t.overlays.compareTitle}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {compareIds.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCompare}
                    className="rounded-lg border border-white/20 px-3 py-1 text-xs text-white/90 hover:text-white whitespace-nowrap"
                  >
                    {t.overlays.clearAll}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCompareOpen(false)}
                  aria-label={t.overlays.closeCompare}
                  className="rounded-lg p-1.5 text-white/80 hover:text-white"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="overflow-auto p-4 sm:p-6">
              {compareLoading && compareList.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#58655E]">
                  {t.map.updatingLocations}
                </div>
              ) : compareError && compareList.length === 0 ? (
                <div role="alert" className="py-8 text-center space-y-3">
                  <p className="text-sm font-semibold text-red-700">
                    {compareError}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      void refreshCompareProperties({ notifyRemoved: true })
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>{t.common.retry}</span>
                  </button>
                </div>
              ) : compareList.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#202923]">
                    {t.overlays.compareEmpty}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {compareError && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900"
                    >
                      <span>{compareError}</span>
                      <button
                        type="button"
                        onClick={() =>
                          void refreshCompareProperties({ notifyRemoved: true })
                        }
                        className="inline-flex items-center gap-1 font-bold underline"
                      >
                        <RefreshCw className="size-3" />
                        <span>{t.common.retry}</span>
                      </button>
                    </div>
                  )}

                  {(() => {
                    const localizedCompare = compareList.map((prop) => ({
                      raw: prop,
                      loc: getLocalizedProperty(prop, locale, catalog),
                    }))
                    return (
                      <table className="w-full text-start border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="border-b border-[#E2DDD0] align-top">
                            <th className="py-3 px-3 sm:px-4 text-xs font-semibold text-[#58655E] w-28 sm:w-40 bg-[#F7F5EF]/80">
                              {t.overlays.compareField}
                            </th>
                            {localizedCompare.map(({ loc: prop }) => (
                              <th
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 min-w-[200px] sm:min-w-[220px] align-top font-normal"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <Link
                                      href={localizePath(
                                        `/properties/${prop.slug}`,
                                        locale,
                                      )}
                                      onClick={() => setCompareOpen(false)}
                                      className="relative block h-28 w-full overflow-hidden rounded-xl border border-[#E2DDD0] bg-[#ECE8DD]"
                                    >
                                      <Image
                                        src={
                                          prop.images[0] ||
                                          getResolvedMedia(settings, 'default_property', locale, prop.title).url
                                        }
                                        alt={prop.title}
                                        fill
                                        unoptimized={!(
                                          prop.images[0] ||
                                          getResolvedMedia(settings, 'default_property', locale, prop.title).url
                                        ).startsWith('/')}
                                        sizes="220px"
                                        referrerPolicy="no-referrer"
                                        className="object-cover"
                                      />
                                    </Link>
                                    <button
                                      type="button"
                                      onClick={() => removeCompare(prop.id)}
                                      aria-label={`${t.overlays.removeFromCompare} ${prop.title}`}
                                      className="rounded-lg p-1 text-[#58655E] hover:text-red-700 shrink-0"
                                    >
                                      <X className="size-4" />
                                    </button>
                                  </div>
                                  <Link
                                    href={localizePath(
                                      `/properties/${prop.slug}`,
                                      locale,
                                    )}
                                    onClick={() => setCompareOpen(false)}
                                    className="block text-sm font-bold text-[#123D32] hover:underline leading-snug"
                                  >
                                    {prop.title}
                                  </Link>
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECE8DD]">
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.comparePrice}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 font-bold tabular-nums text-[#123D32]"
                              >
                                {formatPropertyPrice(
                                  prop.price,
                                  prop.transaction_type,
                                  locale,
                                )}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.comparePricePerSqm}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 tabular-nums text-[#202923]"
                              >
                                {formatPricePerSqm(
                                  prop.price,
                                  prop.surface_area,
                                  prop.transaction_type,
                                  locale,
                                ) ?? '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareTx}
                            </td>
                            {localizedCompare.map(({ raw, loc: prop }) => (
                              <td key={prop.id} className="py-3 px-3 sm:px-4">
                                <span className="inline-block rounded bg-[#123D32]/10 px-2 py-0.5 text-xs font-semibold text-[#123D32]">
                                  {resolveTransactionBadgeLabel(
                                    raw.transaction_type,
                                    raw.transaction_type_code,
                                    catalog.transactionTypes,
                                    locale,
                                    t.transactions,
                                  )}
                                </span>
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareType}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td key={prop.id} className="py-3 px-3 sm:px-4">
                                {prop.property_type || '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareLocation}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td key={prop.id} className="py-3 px-3 sm:px-4">
                                {prop.neighborhood
                                  ? `${prop.city} — ${prop.neighborhood}`
                                  : prop.city || '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareArea}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 tabular-nums"
                              >
                                {prop.surface_area > 0
                                  ? `${prop.surface_area} ${t.common.sqm}`
                                  : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareRooms}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 tabular-nums"
                              >
                                {prop.bedrooms > 0 ? prop.bedrooms : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareBaths}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td
                                key={prop.id}
                                className="py-3 px-3 sm:px-4 tabular-nums"
                              >
                                {prop.bathrooms > 0 ? prop.bathrooms : '—'}
                              </td>
                            ))}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50 align-top">
                              {t.overlays.compareFeatures}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => {
                              const specs = Array.from(
                                new Set([
                                  ...(prop.features || []),
                                  ...(prop.amenities || []),
                                ]),
                              ).filter(Boolean)
                              return (
                                <td
                                  key={prop.id}
                                  className="py-3 px-3 sm:px-4 align-top"
                                >
                                  {specs.length === 0 ? (
                                    <span className="text-[#58655E]">—</span>
                                  ) : (
                                    <ul className="space-y-1 text-xs text-[#202923]">
                                      {specs.map((spec) => (
                                        <li
                                          key={spec}
                                          className="flex items-start gap-1.5"
                                        >
                                          <span
                                            aria-hidden="true"
                                            className="text-[#C6A052] font-bold"
                                          >
                                            •
                                          </span>
                                          <span>{spec}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                          <tr>
                            <td className="py-3 px-3 sm:px-4 font-semibold text-[#58655E] bg-[#F7F5EF]/50">
                              {t.overlays.compareDetails}
                            </td>
                            {localizedCompare.map(({ loc: prop }) => (
                              <td key={prop.id} className="py-3 px-3 sm:px-4">
                                <Link
                                  href={localizePath(
                                    `/properties/${prop.slug}`,
                                    locale,
                                  )}
                                  onClick={() => setCompareOpen(false)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D32] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors whitespace-nowrap"
                                >
                                  <span>{t.overlays.viewProperty}</span>
                                  <ArrowLeft className="size-3.5 ltr:rotate-180" />
                                </Link>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    )
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
