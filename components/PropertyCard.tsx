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
import { formatPropertyPrice } from '@/lib/morocco'
import type { Property } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

interface PropertyCardProps {
  property: Property
  layout?: 'grid' | 'list'
}

export function PropertyCard({ property, layout = 'grid' }: PropertyCardProps) {
  const {
    favoriteIds,
    pendingFavoriteIds,
    compareIds,
    toggleFavorite,
    toggleCompare,
  } = usePlatform()
  const isFav = favoriteIds.includes(property.id)
  const isFavPending = pendingFavoriteIds.includes(property.id)
  const isCompared = compareIds.includes(property.id)
  const imageSrc = property.images[0] || '/images/villa-benslimane.jpg'
  const txLabel = property.transaction_type === 'rent' ? 'للكراء' : 'للبيع'
  const locationLabel = property.neighborhood
    ? `${property.city} · ${property.neighborhood}`
    : property.city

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
        <Link
          href={`/properties/${property.slug}`}
          className="relative block size-full"
        >
          <Image
            src={imageSrc}
            alt={property.title}
            fill
            sizes={isList ? '(max-width: 768px) 100vw, 320px' : '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'}
            referrerPolicy="no-referrer"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="rounded-md bg-[#123D32]/90 px-2.5 py-1 text-xs font-semibold text-white">
            {txLabel}
          </span>
          {property.status === 'sold' && (
            <span className="rounded-md bg-red-700/90 px-2.5 py-1 text-xs font-semibold text-white">
              تم البيع
            </span>
          )}
          {property.status === 'rented' && (
            <span className="rounded-md bg-amber-700/90 px-2.5 py-1 text-xs font-semibold text-white">
              تم الكراء
            </span>
          )}
          {property.status === 'unavailable' && (
            <span className="rounded-md bg-[#202923]/90 px-2.5 py-1 text-xs font-semibold text-white">
              غير متاح
            </span>
          )}
          {property.is_demo && (
            <span className="rounded-md bg-[#F7F5EF]/95 px-2.5 py-1 text-xs font-medium text-[#202923] border border-[#E2DDD0]">
              عرض تجريبي
            </span>
          )}
        </div>

        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <button
            type="button"
            disabled={isFavPending}
            aria-busy={isFavPending}
            onClick={() => void toggleFavorite(property.id)}
            aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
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
            aria-label={isCompared ? 'إزالة من المقارنة' : 'إضافة للمقارنة'}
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
            <span>{property.property_type}</span>
            {property.featured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#9B7732]">عقار مميز</span>
              </>
            )}
            {property.verified && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#123D32]">معطيات موثقة</span>
              </>
            )}
          </div>

          <Link href={`/properties/${property.slug}`} className="block mt-2">
            <h3 className="text-lg font-bold text-[#202923] group-hover:text-[#123D32] transition-colors line-clamp-1">
              {property.title}
            </h3>
          </Link>

          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#58655E]">
            <MapPin className="size-4 text-[#C6A052] shrink-0" />
            <span className="truncate">{locationLabel}</span>
          </p>

          {isList && property.description && (
            <p className="mt-3 text-sm text-[#58655E] line-clamp-2 leading-relaxed">
              {property.description}
            </p>
          )}

          <div className="mt-4 pt-3 border-t border-[#ECE8DD] flex flex-wrap items-center gap-4 text-xs text-[#58655E]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Maximize2 className="size-3.5 text-[#123D32]" />
              <span>{property.surface_area} م²</span>
            </span>
            {property.bedrooms > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <BedDouble className="size-3.5 text-[#123D32]" />
                <span>{property.bedrooms} غرف</span>
              </span>
            )}
            {property.bathrooms > 0 && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Bath className="size-3.5 text-[#123D32]" />
                <span>{property.bathrooms} حمامات</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#ECE8DD] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#58655E]">السعر</p>
            <p className="text-lg font-bold tabular-nums text-[#123D32]">
              {formatPropertyPrice(property.price, property.transaction_type)}
            </p>
          </div>
          <Link
            href={`/properties/${property.slug}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors whitespace-nowrap shrink-0"
          >
            <span>عرض التفاصيل</span>
            <ArrowLeft className="size-3.5" />
          </Link>
        </div>
      </div>
    </article>
  )
}
