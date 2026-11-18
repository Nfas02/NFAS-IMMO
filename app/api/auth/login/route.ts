import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedUser, isAccountActive } from '@/lib/auth'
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
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-login:${ip}`, 10, 5 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تسجيل محاولات دخول متكررة. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  if (!getSupabaseEnv().configured) {
    return NextResponse.json(
      {
        error:
          'تسجيل دخول المستخدمين يتطلب ربط Supabase Auth في إعدادات البيئة أولاً (الوضع الحالي: local-demo).',
      },
      { status: 503 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160).toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''

    if (!isRequiredEmailValid(email) || !password) {
      return NextResponse.json(
        { error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور بشكل صحيح.' },
        { status: 400 },
      )
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json(
        { error: 'تعذر تهيئة خدمة المصادقة.' },
        { status: 503 },
      )
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      if (error.message.toLowerCase().includes('email not confirmed')) {
        return NextResponse.json(
          {
            error:
              'يرجى تأكيد بريدك الإلكتروني عبر رابط التفعيل المرسل إليك قبل تسجيل الدخول.',
          },
          { status: 403 },
        )
      }
      return NextResponse.json(
        { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' },
        { status: 401 },
      )
    }

    const user = await getAuthenticatedUser()
    if (!user) {
      await supabase.auth.signOut()
      return NextResponse.json(
        { error: 'تعذر التحقق من ملف الحساب. يرجى المحاولة لاحقاً.' },
        { status: 401 },
      )
    }

    if (!isAccountActive(user.accountStatus)) {
      await supabase.auth.signOut()
      const statusMessage =
        user.accountStatus === 'banned'
          ? 'تم حظر هذا الحساب من الوصول إلى المنصة.'
          : user.accountStatus === 'suspended'
            ? 'تم تعليق هذا الحساب مؤقتاً. يرجى التواصل مع إدارة NFAS IMMO.'
            : 'حسابك قيد المراجعة ولم يتم تفعيله بعد.'
      return NextResponse.json({ error: statusMessage }, { status: 403 })
    }

    return NextResponse.json({
      authenticated: true,
      user,
      message: 'تم تسجيل الدخول بنجاح.',
    })
  } catch (error) {
    console.error('POST /api/auth/login failed:', error)
    return NextResponse.json(
      { error: 'تعذر إتمام تسجيل الدخول حالياً.' },
      { status: 500 },
    )
  }
}
