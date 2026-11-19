import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import {
  createSupabaseServerClient,
  getSupabaseEnv,
} from '@/lib/supabase-server'
import { validateAuthPassword } from '@/lib/validation'

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-reset:${ip}`, 8, 10 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.authResetRateLimit(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ error: msg.authNotConfigured }, { status: 503 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const password = typeof body.password === 'string' ? body.password : ''
    const passwordError = validateAuthPassword(password, locale)
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json({ error: msg.authUnavailable }, { status: 503 })
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: msg.authResetSessionInvalid },
        { status: 401 },
      )
    }

    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      return NextResponse.json({ error: msg.authResetFailed }, { status: 400 })
    }

    return NextResponse.json({
      updated: true,
      message: msg.authResetSuccess,
    })
  } catch (error) {
    console.error('POST /api/auth/reset-password failed:', error)
    return NextResponse.json({ error: msg.authResetError }, { status: 500 })
  }
}
