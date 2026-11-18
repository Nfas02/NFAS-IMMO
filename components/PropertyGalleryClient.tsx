'use client'

import Image from 'next/image'
import { useState, useSyncExternalStore } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Scale,
  Share2,
} from 'lucide-react'
import {
  buildPropertyWhatsappMessage,
  buildWhatsappUrl,
} from '@/lib/morocco'
import type { Property } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

export function PropertyGalleryClient({
  images,
  title,
}: {
  images: string[]
  title: string
}) {
  const safeImages = images.length > 0 ? images : ['/images/villa-benslimane.jpg']
  const [index, setIndex] = useState(0)

  const prev = () =>
    setIndex((curr) => (curr - 1 + safeImages.length) % safeImages.length)
  const next = () => setIndex((curr) => (curr + 1) % safeImages.length)

  return (
    <div className="space-y-3">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#E2DDD0] bg-[#ECE8DD]">
        <Image
          src={safeImages[index]}
          alt={`${title} — صورة ${index + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 65vw"
          referrerPolicy="no-referrer"
          className="object-cover"
        />

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="الصورة السابقة"
              className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-[#0C2D26]/80 text-white hover:bg-[#0C2D26] transition-colors"
            >
              <ChevronRight className="size-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="الصورة التالية"
              className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-[#0C2D26]/80 text-white hover:bg-[#0C2D26] transition-colors"
            >
              <ChevronLeft className="size-5" />
            </button>
            <div className="absolute bottom-3 left-3 rounded-lg bg-[#0C2D26]/80 px-3 py-1 text-xs font-medium tabular-nums text-white">
              {index + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {safeImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {safeImages.map((src, i) => (
            <button
              key={`${src}-${i}`}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`عرض الصورة ${i + 1}`}
              className={`relative h-18 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                i === index
                  ? 'border-[#C6A052]'
                  : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <Image
                src={src}
                alt={`${title} مصغرة ${i + 1}`}
                fill
                sizes="96px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function PropertyDetailActions({ property }: { property: Property }) {
  const {
    settings,
    favoriteIds,
    pendingFavoriteIds,
    compareIds,
    toggleFavorite,
    toggleCompare,
    showToast,
  } = usePlatform()

  const isFav = favoriteIds.includes(property.id)
  const isFavPending = pendingFavoriteIds.includes(property.id)
  const isCompared = compareIds.includes(property.id)
  const currentUrl = useSyncExternalStore(
    () => () => {},
    () => window.location.href,
    () => undefined,
  )

  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    buildPropertyWhatsappMessage({
      title: property.title,
      city: property.city,
      neighborhood: property.neighborhood,
      price: property.price,
      transactionType: property.transaction_type,
      url: currentUrl,
    }),
  )

  async function handleShare() {
    const shareUrl = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({
          title: property.title,
          text: `${property.title} — ${property.city}`,
          url: shareUrl,
        })
        return
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      showToast('تم نسخ رابط العقار للمشاركة')
    } catch {
      showToast('تعذر نسخ الرابط')
    }
  }

  return (
    <div className="space-y-3">
      <a
        href={whatsappHref}
        target={whatsappHref.startsWith('http') ? '_blank' : undefined}
        rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D32] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#0C2D26] transition-colors"
      >
        <MessageCircle className="size-4 text-[#C6A052]" />
        <span>استفسار مباشر عبر واتساب</span>
      </a>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={isFavPending}
          aria-busy={isFavPending}
          onClick={() => void toggleFavorite(property.id)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors disabled:opacity-70 ${
            isFav
              ? 'bg-[#C6A052]/20 border-[#C6A052] text-[#123D32]'
              : 'bg-[#F7F5EF] border-[#E2DDD0] text-[#202923] hover:bg-[#ECE8DD]'
          }`}
        >
          <Heart className={`size-3.5 ${isFav ? 'fill-current text-[#C6A052]' : ''}`} />
          <span>{isFav ? 'محفوظ' : 'مفضلة'}</span>
        </button>

        <button
          type="button"
          onClick={() => toggleCompare(property)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
            isCompared
              ? 'bg-[#123D32] border-[#123D32] text-white'
              : 'bg-[#F7F5EF] border-[#E2DDD0] text-[#202923] hover:bg-[#ECE8DD]'
          }`}
        >
          <Scale className="size-3.5" />
          <span>مقارنة</span>
        </button>

        <button
          type="button"
          onClick={() => void handleShare()}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2.5 text-xs font-semibold text-[#202923] hover:bg-[#ECE8DD] transition-colors"
        >
          <Share2 className="size-3.5" />
          <span>مشاركة</span>
        </button>
      </div>
    </div>
  )
}
