import { type NextRequest, NextResponse } from 'next/server'
import { isPublicRegistrableRole } from '@/lib/permissions'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import { resolveRequestOrigin } from '@/lib/site'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getSupabaseEnv,
} from '@/lib/supabase-server'
import {
  isRequiredEmailValid,
  isValidPhone,
  sanitizeText,
  validateAuthPassword,
} from '@/lib/validation'

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-register:${ip}`, 8, 10 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تسجيل محاولات متكررة لإنشاء حساب. يرجى الانتظار ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const fullName = sanitizeText(body.full_name ?? body.fullName, 120)
    const email = sanitizeText(body.email, 160).toLowerCase()
    const phone = sanitizeText(body.phone, 40)
    const whatsapp = sanitizeText(body.whatsapp, 40)
    const password = typeof body.password === 'string' ? body.password : ''
    const requestedRole = sanitizeText(body.role, 32).toLowerCase() || 'client'
    const agencyName = sanitizeText(body.agency_name ?? body.agencyName, 140)
    const licenseNumber = sanitizeText(
      body.license_or_rc_number ?? body.licenseNumber,
      80,
    )

    // Strict server-side role guard: admin / super_admin can NEVER self-register
    if (!isPublicRegistrableRole(requestedRole)) {
      return NextResponse.json(
        {
          error:
            'نوع الحساب المختار غير مسموح به عبر التسجيل العام. الأدوار المتاحة هي: عميل، مالك عقار، أو وكيل عقاري.',
        },
        { status: 403 },
      )
    }

    if (fullName.length < 2) {
      return NextResponse.json(
        { error: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).' },
        { status: 400 },
      )
    }

    if (!isRequiredEmailValid(email)) {
      return NextResponse.json(
        { error: 'يرجى إدخال بريد إلكتروني صحيح.' },
        { status: 400 },
      )
    }

    if (phone && !isValidPhone(phone)) {
      return NextResponse.json(
        { error: 'رقم الهاتف المدخل غير صالح.' },
        { status: 400 },
      )
    }

    const passwordError = validateAuthPassword(password)
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 })
    }

    const env = getSupabaseEnv()
    if (!env.configured) {
      return NextResponse.json(
        {
          error:
            'إنشاء الحسابات يتطلب ربط Supabase Auth في إعدادات البيئة أولاً (الوضع الحالي: local-demo).',
        },
        { status: 503 },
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
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/`,
        data: {
          full_name: fullName,
          phone,
          whatsapp: whatsapp || phone,
          role: requestedRole,
        },
      },
    })

    if (error) {
      const msg = error.message.toLowerCase()
      if (msg.includes('already registered') || msg.includes('already exists')) {
        return NextResponse.json(
          { error: 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول أو استعادة كلمة المرور.' },
          { status: 409 },
        )
      }
      return NextResponse.json(
        { error: 'تعذر إنشاء الحساب. يرجى مراجعة البيانات والمحاولة مجدداً.' },
        { status: 400 },
      )
    }

    // Seed initial unverified agent profile when registering as an agent (never verified automatically)
    if (requestedRole === 'agent' && data.user?.id) {
      const adminClient = createSupabaseAdminClient()
      if (adminClient) {
        await adminClient.from('agent_profiles').upsert(
          {
            user_id: data.user.id,
            agency_name: agencyName || fullName,
            license_or_rc_number: licenseNumber || '',
            verification_status: 'unverified',
          },
          { onConflict: 'user_id' },
        )
      }
    }

    const requiresEmailConfirmation = !data.session
    return NextResponse.json(
      {
        registered: true,
        requiresEmailConfirmation,
        role: requestedRole,
        message: requiresEmailConfirmation
          ? 'تم إنشاء حسابك بنجاح. يرجى تفقد بريدك الإلكتروني لتفعيل الحساب قبل تسجيل الدخول.'
          : 'تم إنشاء حسابك وتسجيل الدخول بنجاح.',
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('POST /api/auth/register failed:', error)
    return NextResponse.json(
      { error: 'حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقاً.' },
      { status: 500 },
    )
  }
}
