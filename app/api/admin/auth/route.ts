import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import {
  ADMIN_COOKIE_NAME,
  AdminSessionConfigurationError,
  getAuthenticatedAdmin,
  isLocalAdminAuthConfigured,
  signLocalAdminToken,
  verifyLocalAdminCredentials,
} from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import {
  createSupabaseServerClient,
  getStorageMode,
  getSupabaseEnv,
} from '@/lib/supabase-server'
import { sanitizeText } from '@/lib/validation'

export async function GET() {
  const user = await getAuthenticatedAdmin()
  const supabaseEnv = getSupabaseEnv()
  const authConfigured = supabaseEnv.configured || isLocalAdminAuthConfigured()

  return NextResponse.json(
    {
      authenticated: Boolean(user),
      user,
      storageMode: getStorageMode(),
      authConfigured,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `admin-login:${ip}`,
    8,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.adminLoginRateLimit(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160)
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: msg.adminMissingCreds },
        { status: 400 },
      )
    }

    const supabaseEnv = getSupabaseEnv()
    if (supabaseEnv.configured) {
      const supabase = await createSupabaseServerClient()
      if (!supabase) {
        return NextResponse.json(
          { error: msg.adminAuthInitError },
          { status: 500 },
        )
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        return NextResponse.json({ error: msg.adminBadCreds }, { status: 401 })
      }

      const adminUser = await getAuthenticatedAdmin()
      if (!adminUser) {
        await supabase.auth.signOut()
        return NextResponse.json(
          { error: msg.adminNoPrivileges },
          { status: 403 },
        )
      }

      return NextResponse.json({
        authenticated: true,
        user: adminUser,
      })
    }

    if (!isLocalAdminAuthConfigured()) {
      return NextResponse.json(
        { error: msg.adminUnconfigured },
        { status: 503 },
      )
    }

    if (!verifyLocalAdminCredentials(email, password)) {
      return NextResponse.json({ error: msg.adminBadCreds }, { status: 401 })
    }

    const token = signLocalAdminToken(email)
    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: 'local-admin',
        email,
        fullName: msg.adminRoleName,
        role: 'admin',
        mode: 'local-env',
      },
    })

    const isHttps =
      request.headers.get('x-forwarded-proto') === 'https' ||
      request.nextUrl.protocol === 'https:'

    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 12,
    })

    return response
  } catch (error) {
    if (error instanceof AdminSessionConfigurationError) {
      console.error('POST /api/admin/auth configuration error:', error.message)
      return NextResponse.json(
        { error: msg.adminMissingSecret },
        { status: 503 },
      )
    }
    console.error('POST /api/admin/auth failed:', error)
    return NextResponse.json({ error: msg.adminLoginFailed }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const supabase = await createSupabaseServerClient()
  if (supabase) {
    await supabase.auth.signOut()
  }

  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.nextUrl.protocol === 'https:'

  const response = NextResponse.json({ authenticated: false })
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 0,
  })
  return response
}
