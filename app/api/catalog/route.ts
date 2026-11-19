import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getPublicCatalog } from '@/lib/catalog-repository'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  try {
    const catalog = await getPublicCatalog()
    return NextResponse.json(catalog, {
      headers: {
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    console.error('GET /api/catalog failed:', error)
    return NextResponse.json(
      { error: msg.catalogLoadFailed },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
