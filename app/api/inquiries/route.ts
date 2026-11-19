import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { buildDefaultCatalog } from '@/lib/catalog-defaults'
import { getPublicCatalog } from '@/lib/catalog-repository'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { createInquiry } from '@/lib/repository'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { validateInquiryPayload } from '@/lib/validation'

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`inquiry:${ip}`, 10, 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.inquiryRateLimit(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const catalog = await getPublicCatalog().catch(() =>
      buildDefaultCatalog('local-demo'),
    )
    const validated = validateInquiryPayload(body, locale, catalog.locations)
    if ('error' in validated) {
      return NextResponse.json({ error: validated.error }, { status: 400 })
    }

    const inquiry = await createInquiry(validated.data)
    const isOwnerOffer =
      validated.data.inquiry_type === 'sell' ||
      validated.data.inquiry_type === 'lease_out'
    return NextResponse.json(
      {
        inquiry,
        message: isOwnerOffer ? msg.inquirySuccessOwner : msg.inquirySuccessGeneral,
      },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('POST /api/inquiries failed:', error)
    return NextResponse.json({ error: msg.inquirySaveFailed }, { status: 500 })
  }
}
