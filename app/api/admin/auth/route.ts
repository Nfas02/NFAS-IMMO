import { type NextRequest, NextResponse } from 'next/server'
import {
  ADMIN_COOKIE_NAME,
  AdminSessionConfigurationError,
  getAuthenticatedAdmin,
  isLocalAdminAuthConfigured,
  signLocalAdminToken,
  verifyLocalAdminCredentials,
} from '@/lib/auth'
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
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `admin-login:${ip}`,
    8,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تسجيل محاولات دخول متكررة. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160)
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' },
        { status: 400 },
      )
    }

    const supabaseEnv = getSupabaseEnv()
    if (supabaseEnv.configured) {
      const supabase = await createSupabaseServerClient()
      if (!supabase) {
        return NextResponse.json(
          { error: 'تعذر تهيئة اتصال المصادقة.' },
          { status: 500 },
        )
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        return NextResponse.json(
          { error: 'بيانات الدخول غير صحيحة.' },
          { status: 401 },
        )
      }

      const adminUser = await getAuthenticatedAdmin()
      if (!adminUser) {
        await supabase.auth.signOut()
        return NextResponse.json(
          {
            error:
              'هذا الحساب لا يملك صلاحيات إدارية نشطة (admin أو super_admin).',
          },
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
        {
          error:
            'المصادقة غير مهيأة بعد: يرجى ضبط Supabase أو متغيرات ADMIN_EMAIL و ADMIN_PASSWORD في ملف البيئة.',
        },
        { status: 503 },
      )
    }

    if (!verifyLocalAdminCredentials(email, password)) {
      return NextResponse.json(
        { error: 'بيانات الدخول غير صحيحة.' },
        { status: 401 },
      )
    }

    const token = signLocalAdminToken(email)
    const response = NextResponse.json({
      authenticated: true,
      user: {
        id: 'local-admin',
        email,
        fullName: 'مسؤول المنصة',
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
        {
          error:
            'إعدادات جلسة الإدارة غير مكتملة في الإنتاج: يرجى ضبط ADMIN_SESSION_SECRET في متغيرات البيئة.',
        },
        { status: 503 },
      )
    }
    console.error('POST /api/admin/auth failed:', error)
    return NextResponse.json(
      { error: 'تعذر إتمام تسجيل الدخول.' },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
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
