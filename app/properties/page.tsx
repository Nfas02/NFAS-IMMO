import type { Metadata } from 'next'
import { Suspense } from 'react'
import { PropertiesCatalogClient } from '@/components/PropertiesCatalogClient'
import { getDictionary, localizePath } from '@/lib/i18n'
import { getServerLocale } from '@/lib/i18n-server'
import { listPublicProperties } from '@/lib/repository'
import type { PropertySearchParams } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)
  return {
    title: t.seo.catalogTitle,
    description: t.seo.catalogDescription,
    alternates: {
      canonical: localizePath('/properties', locale),
      languages: {
        ar: '/properties',
        fr: '/fr/properties',
        en: '/en/properties',
        'x-default': '/properties',
      },
    },
  }
}

function toNum(v: string | undefined): number | null {
  if (!v) return null
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const sort: PropertySearchParams['sort'] =
    sp.sort === 'price_asc' ||
    sp.sort === 'price_desc' ||
    sp.sort === 'area_desc'
      ? sp.sort
      : 'newest'

  const initialData = await listPublicProperties({
    q: sp.q || '',
    type: sp.type || '',
    usage: sp.usage || '',
    regionId: sp.regionId || '',
    provinceId: sp.provinceId || '',
    cityId: sp.cityId || '',
    neighborhoodId: sp.neighborhoodId || '',
    city: sp.city || '',
    neighborhood: sp.neighborhood || '',
    transaction: sp.transaction || '',
    minPrice: toNum(sp.minPrice),
    maxPrice: toNum(sp.maxPrice),
    minArea: toNum(sp.minArea),
    bedrooms: toNum(sp.bedrooms),
    bathrooms: toNum(sp.bathrooms),
    sort,
    page: Number(sp.page) || 1,
    limit: 9,
  })

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F5EF]" />}>
      <PropertiesCatalogClient initialData={initialData} />
    </Suspense>
  )
}
