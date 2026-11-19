import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  listPublicProperties,
  listPublicPropertiesByIds,
} from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import type { PropertySearchParams } from '@/lib/types'
import { sanitizeText } from '@/lib/validation'

function parseNum(val: string | null): number | null {
  if (!val) return null
  const num = Number(val)
  return Number.isFinite(num) && num >= 0 ? num : null
}

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  try {
    const sp = request.nextUrl.searchParams
    const rawIds = sp.get('ids')
    if (rawIds !== null) {
      const ids = rawIds
        .split(',')
        .map((id) => sanitizeText(id, 100))
        .filter(Boolean)
      const batch = await listPublicPropertiesByIds(ids)
      return NextResponse.json(
        {
          items: batch.items,
          missingIds: batch.missingIds,
          total: batch.items.length,
          mode: batch.mode,
        },
        {
          headers: { 'Cache-Control': 'no-store' },
        },
      )
    }

    const tx = sanitizeText(sp.get('transaction'), 40)
    const sortParam = sp.get('sort')
    const sort: PropertySearchParams['sort'] =
      sortParam === 'price_asc' ||
      sortParam === 'price_desc' ||
      sortParam === 'area_desc'
        ? sortParam
        : 'newest'

    const data = await listPublicProperties({
      q: sp.get('q') || '',
      type: sanitizeText(sp.get('type'), 80),
      usage: sanitizeText(sp.get('usage'), 64),
      regionId: sanitizeText(sp.get('regionId'), 100),
      provinceId: sanitizeText(sp.get('provinceId'), 100),
      cityId: sanitizeText(sp.get('cityId'), 100),
      neighborhoodId: sanitizeText(sp.get('neighborhoodId'), 100),
      city: sanitizeText(sp.get('city'), 80),
      neighborhood: sanitizeText(sp.get('neighborhood'), 100),
      transaction: tx,
      minPrice: parseNum(sp.get('minPrice')),
      maxPrice: parseNum(sp.get('maxPrice')),
      minArea: parseNum(sp.get('minArea')),
      bedrooms: parseNum(sp.get('bedrooms')),
      bathrooms: parseNum(sp.get('bathrooms')),
      featured: sp.get('featured') === 'true',
      sort,
      page: Number(sp.get('page')) || 1,
      limit: Number(sp.get('limit')) || 12,
    })

    return NextResponse.json(data)
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('GET /api/properties failed:', error)
    return NextResponse.json(
      { error: msg.propertiesLoadFailed },
      { status: 500 },
    )
  }
}
