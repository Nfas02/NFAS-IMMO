import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedUser, isAccountActive } from '@/lib/auth'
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
import { isRequiredEmailValid, sanitizeText } from '@/lib/validation'

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-login:${ip}`, 10, 5 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.authLoginRateLimit(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json({ error: msg.authNotConfigured }, { status: 503 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160).toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''

    if (!isRequiredEmailValid(email) || !password) {
      return NextResponse.json(
        { error: msg.authInvalidEmailOrPassword },
        { status: 400 },
      )
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json({ error: msg.authUnavailable }, { status: 503 })
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return NextResponse.json(
          { error: msg.authEmailNotConfirmed },
          { status: 403 },
        )
      }
      return NextResponse.json(
        { error: msg.authWrongCredentials },
        { status: 401 },
      )
    }

    const user = await getAuthenticatedUser()
    if (!user) {
      await supabase.auth.signOut()
      return NextResponse.json(
        { error: msg.authProfileCheckFailed },
        { status: 401 },
      )
    }

    if (!isAccountActive(user.accountStatus)) {
      await supabase.auth.signOut()
      const statusMessage =
        user.accountStatus === 'banned'
          ? msg.authBanned
          : user.accountStatus === 'suspended'
            ? msg.authSuspended
            : msg.authPending
      return NextResponse.json({ error: statusMessage }, { status: 403 })
    }

    return NextResponse.json({
      authenticated: true,
      user,
      message: msg.authLoginSuccess,
    })
  } catch (error) {
    console.error('POST /api/auth/login failed:', error)
    return NextResponse.json({ error: msg.authLoginError }, { status: 500 })
  }
}
