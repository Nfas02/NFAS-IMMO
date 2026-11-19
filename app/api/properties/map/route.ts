import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { listMapProperties } from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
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
    const transaction = sanitizeText(sp.get('transaction'), 40)

    const data = await listMapProperties({
      regionId: sanitizeText(sp.get('regionId'), 100),
      provinceId: sanitizeText(sp.get('provinceId'), 100),
      cityId: sanitizeText(sp.get('cityId'), 100),
      neighborhoodId: sanitizeText(sp.get('neighborhoodId'), 100),
      city: sanitizeText(sp.get('city'), 80),
      neighborhood: sanitizeText(sp.get('neighborhood'), 100),
      type: sanitizeText(sp.get('type'), 80),
      transaction,
      minPrice: parseNum(sp.get('minPrice')),
      maxPrice: parseNum(sp.get('maxPrice')),
    })

    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('GET /api/properties/map failed:', error)
    return NextResponse.json({ error: msg.mapLoadFailed }, { status: 500 })
  }
}
