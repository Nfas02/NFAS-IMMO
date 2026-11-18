import { type NextRequest, NextResponse } from 'next/server'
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
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-reset:${ip}`, 8, 10 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تسجيل محاولات متكررة. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json(
      {
        error:
          'إعادة تعيين كلمة المرور تتطلب ربط Supabase Auth أولاً (الوضع الحالي: local-demo).',
      },
      { status: 503 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const password = typeof body.password === 'string' ? body.password : ''
    const passwordError = validateAuthPassword(password)
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json(
        { error: 'تعذر تهيئة خدمة المصادقة حالياً.' },
        { status: 503 },
      )
    }

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        {
          error:
            'جلسة إعادة التعيين غير صالحة أو منتهية الصلاحية. يرجى طلب رابط جديد.',
        },
        { status: 401 },
      )
    }

    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      return NextResponse.json(
        { error: 'تعذر تحديث كلمة المرور. يرجى طلب رابط جديد والمحاولة مجدداً.' },
        { status: 400 },
      )
    }

    return NextResponse.json({
      updated: true,
      message: 'تم تحديث كلمة المرور بنجاح. يمكنك الآن متابعة استخدام حسابك.',
    })
  } catch (error) {
    console.error('POST /api/auth/reset-password failed:', error)
    return NextResponse.json(
      { error: 'حدث خطأ أثناء تحديث كلمة المرور.' },
      { status: 500 },
    )
  }
}
