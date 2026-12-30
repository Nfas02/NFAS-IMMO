'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Heart,
  MapPin,
  Maximize2,
  Scale,
} from 'lucide-react'
import {
  getLocalizedProperty,
  resolveTransactionBadgeLabel,
} from '@/lib/i18n-content'
import { localizePath } from '@/lib/i18n'
import { formatPropertyPrice } from '@/lib/morocco'
import { getResolvedMedia } from '@/lib/site-content'
import type { Property } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

interface PropertyCardProps {
  property: Property
  layout?: 'grid' | 'list'
}

export function PropertyCard({ property, layout = 'grid' }: PropertyCardProps) {
  const {
    locale,
    t,
    catalog,
    settings,
    favoriteIds,
    pendingFavoriteIds,
    compareIds,
    toggleFavorite,
    toggleCompare,
  } = usePlatform()
  const localized = getLocalizedProperty(property, locale, catalog)
  const isFav = favoriteIds.includes(property.id)
  const isFavPending = pendingFavoriteIds.includes(property.id)
  const isCompared = compareIds.includes(property.id)
  const defaultMedia = getResolvedMedia(settings, 'default_property', locale, localized.title)
  const imageSrc = property.images[0] || defaultMedia.url
  const txLabel = resolveTransactionBadgeLabel(
    property.transaction_type,
    property.transaction_type_code,
    catalog.transactionTypes,
    locale,
    t.transactions,
  )
  const locationLabel = localized.neighborhood
    ? `${localized.city} · ${localized.neighborhood}`
    : localized.city
  const detailHref = localizePath(`/properties/${property.slug}`, locale)

  const isList = layout === 'list'

  return (
    <article
      className={`group bg-white border border-[#E2DDD0] rounded-2xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 ${
        isList ? 'flex flex-col md:flex-row' : 'flex flex-col'
      }`}
    >
      <div
        className={`relative bg-[#ECE8DD] overflow-hidden shrink-0 ${
          isList ? 'w-full md:w-80 aspect-[4/3]' : 'w-full aspect-[4/3]'
        }`}
      >
        <Link href={detailHref} className="relative block size-full">
          <Image
            src={imageSrc}
            alt={localized.title}
            fill
            unoptimized={!imageSrc.startsWith('/')}
            sizes={
              isList
                ? '(max-width: 768px) 100vw, 320px'
                : '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
            }
            referrerPolicy="no-referrer"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute top-3 start-3 flex items-center gap-1.5">
          <span className="rounded-md bg-[#123D32]/90 px-2.5 py-1 text-xs font-semibold text-white">
            {txLabel}
          </span>
          {property.status === 'sold' && (
            <span className="rounded-md bg-red-700/90 px-2.5 py-1 text-xs font-semibold text-white">
              {t.statuses.sold}
            </span>
          )}
          {property.status === 'rented' && (
            <span className="rounded-md bg-amber-700/90 px-2.5 py-1 text-xs font-semibold text-white">
              {t.statuses.rented}
            </span>
          )}
          {property.status === 'unavailable' && (
            <span className="rounded-md bg-[#202923]/90 px-2.5 py-1 text-xs font-semibold text-white">
              {t.statuses.unavailable}
            </span>
          )}
          {property.is_demo && (
            <span className="rounded-md bg-[#F7F5EF]/95 px-2.5 py-1 text-xs font-medium text-[#202923] border border-[#E2DDD0]">
              {t.common.demoBadge}
            </span>
          )}
        </div>

        <div className="absolute top-3 end-3 flex items-center gap-1.5">
          <button
            type="button"
            disabled={isFavPending}
            aria-busy={isFavPending}
            onClick={() => void toggleFavorite(property.id)}
            aria-label={isFav ? t.common.removeFromFavorites : t.common.addToFavorites}
            className={`inline-flex size-9 items-center justify-center rounded-lg border transition-colors disabled:opacity-70 ${
              isFav
                ? 'bg-[#C6A052] border-[#C6A052] text-[#0C2D26]'
                : 'bg-white/95 border-[#E2DDD0] text-[#202923] hover:text-[#123D32]'
            }`}
          >
            <Heart className={`size-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(property)}
            aria-label={
              isCompared ? t.common.removeFromCompare : t.common.addToCompare
            }
            className={`inline-flex size-9 items-center justify-center rounded-lg border transition-colors ${
              isCompared
                ? 'bg-[#123D32] border-[#123D32] text-white'
                : 'bg-white/95 border-[#E2DDD0] text-[#202923] hover:text-[#123D32]'
            }`}
          >
            <Scale className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#58655E]">
            <span>{localized.property_type}</span>
            {property.featured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#9B7732]">
                  {t.common.featuredBadge}
                </span>
              </>
            )}
            {property.verified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#123D32]">
                  {t.common.verifiedBadge}
                </span>
              </>
            )}
          </div>

          <Link href={detailHref} className="block mt-2">
            <h3 className="text-lg font-bold text-[#202923] group-hover:text-[#123D32] transition-colors line-clamp-1">
              {localized.title}
            </h3>
          </Link>

          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#58655E]">
            <MapPin className="size-4 text-[#C6A052] shrink-0" />
            <span className="truncate">{locationLabel}</span>
          </p>

          {isList && localized.description && (
            <p className="mt-3 text-sm text-[#58655E] line-clamp-2 leading-relaxed">
              {localized.description}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-[#ECE8DD] flex flex-wrap items-center gap-4 text-xs text-[#58655E]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Maximize2 className="size-3.5 text-[#123D32]" />
              <span>
                {property.surface_area} {t.common.sqm}
              </span>
            </span>
            {property.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <BedDouble className="size-3.5 text-[#123D32]" />
                <span>
                  {property.bedrooms}{' '}
                  {property.bedrooms === 1 ? t.common.roomSingular : t.common.rooms}
                </span>
              </span>
            )}
            {property.bathrooms > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Bath className="size-3.5 text-[#123D32]" />
                <span>
                  {property.bathrooms}{' '}
                  {property.bathrooms === 1
                    ? t.common.bathroomSingular
                    : t.common.bathrooms}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#ECE8DD] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#58655E]">{t.common.priceLabel}</p>
            <p className="text-lg font-bold tabular-nums text-[#123D32]">
              {formatPropertyPrice(
                property.price,
                property.transaction_type,
                locale,
              )}
            </p>
          </div>
          <Link
            href={detailHref}
            className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.common.viewDetails}</span>
            <ArrowLeft className="size-3.5 ltr:rotate-180" />
          </Link>
        </div>
      </div>
    </article>
  )
}
