import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { localizePath } from '@/lib/i18n'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import { resolveRequestOrigin } from '@/lib/site'
import {
  createSupabaseServerClient,
  getSupabaseEnv,
} from '@/lib/supabase-server'
import { isRequiredEmailValid, sanitizeText } from '@/lib/validation'

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `auth-forgot:${ip}`,
    5,
    10 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.authForgotRateLimit(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ error: msg.authNotConfigured }, { status: 503 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160).toLowerCase()

    if (!isRequiredEmailValid(email)) {
      return NextResponse.json({ error: msg.authEmailInvalid }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json({ error: msg.authUnavailable }, { status: 503 })
    }

    const origin = resolveRequestOrigin(request)
    const nextReset = localizePath('/auth/reset-password', locale)
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextReset)}`,
    })

    return NextResponse.json({
      sent: true,
      message: msg.authForgotSent,
    })
  } catch (error) {
    console.error('POST /api/auth/forgot-password failed:', error)
    return NextResponse.json({ error: msg.authForgotError }, { status: 500 })
  }
}
