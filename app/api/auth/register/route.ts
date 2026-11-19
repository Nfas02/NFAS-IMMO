import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { localizePath } from '@/lib/i18n'
import { getApiRequestLocale } from '@/lib/i18n-server'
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
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`auth-register:${ip}`, 8, 10 * 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.authRegisterRateLimit(rate.retryAfterSeconds) },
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

    if (!isPublicRegistrableRole(requestedRole)) {
      return NextResponse.json({ error: msg.authRoleNotAllowed }, { status: 403 })
    }

    if (fullName.length < 2) {
      return NextResponse.json({ error: msg.authFullNameRequired }, { status: 400 })
    }

    if (!isRequiredEmailValid(email)) {
      return NextResponse.json({ error: msg.authEmailInvalid }, { status: 400 })
    }

    if (phone && !isValidPhone(phone)) {
      return NextResponse.json({ error: msg.authPhoneInvalid }, { status: 400 })
    }

    const passwordError = validateAuthPassword(password, locale)
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 })
    }

    const env = getSupabaseEnv()
    if (!env.configured) {
      return NextResponse.json({ error: msg.authNotConfigured }, { status: 503 })
    }

    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      return NextResponse.json({ error: msg.authUnavailable }, { status: 503 })
    }

    const origin = resolveRequestOrigin(request)
    const redirectNext = localizePath('/', locale)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirectNext)}`,
        data: {
          full_name: fullName,
          phone,
          whatsapp: whatsapp || phone,
          role: requestedRole,
        },
      },
    })

    if (error) {
      const m = error.message.toLowerCase()
      if (m.includes('already registered') || m.includes('already exists')) {
        return NextResponse.json({ error: msg.authEmailExists }, { status: 409 })
      }
      return NextResponse.json({ error: msg.authRegisterFailed }, { status: 400 })
    }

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
          ? msg.authRegisterConfirmEmail
          : msg.authRegisterSuccess,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error('POST /api/auth/register failed:', error)
    return NextResponse.json({ error: msg.authRegisterError }, { status: 500 })
  }
}
