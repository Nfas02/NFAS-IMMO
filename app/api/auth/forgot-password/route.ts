import { type NextRequest, NextResponse } from 'next/server'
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
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `auth-forgot:${ip}`,
    5,
    10 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تسجيل محاولات متكررة لاستعادة كلمة المرور. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json(
      {
        error:
          'خدمة استعادة كلمة المرور تتطلب ربط Supabase Auth أولاً (الوضع الحالي: local-demo).',
      },
      { status: 503 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160).toLowerCase()

    if (!isRequiredEmailValid(email)) {
      return NextResponse.json(
        { error: 'يرجى إدخال بريد إلكتروني صحيح.' },
        { status: 400 },
      )
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json(
        { error: 'تعذر تهيئة خدمة المصادقة حالياً.' },
        { status: 503 },
      )
    }

    const origin = resolveRequestOrigin(request)
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/callback?next=/auth/reset-password`,
    })

    // Return uniform response regardless of whether email exists (prevents account enumeration)
    return NextResponse.json({
      sent: true,
      message:
        'إذا كان هذا البريد الإلكتروني مرتبطاً بحساب لدينا، فقد أرسلنا رابط إعادة تعيين كلمة المرور إليه.',
    })
  } catch (error) {
    console.error('POST /api/auth/forgot-password failed:', error)
    return NextResponse.json(
      { error: 'تعذر معالجة طلب استعادة كلمة المرور حالياً.' },
      { status: 500 },
    )
  }
}
