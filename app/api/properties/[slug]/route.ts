import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { getPublicPropertyBySlug } from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const msg = getApiMessages(getApiRequestLocale(request))
  try {
    const { slug } = await context.params
    const result = await getPublicPropertyBySlug(slug)
    if (!result.property) {
      return NextResponse.json(
        { error: msg.propertyPublicNotFound },
        { status: 404 },
      )
    }
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('GET /api/properties/[slug] failed:', error)
    return NextResponse.json(
      { error: msg.propertyDetailFailed },
      { status: 500 },
    )
  }
}
