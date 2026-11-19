import { type NextRequest, NextResponse } from 'next/server'
import { sanitizeNextRedirect } from '@/lib/auth'
import { localizePath } from '@/lib/i18n'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { resolveRequestOrigin } from '@/lib/site'
import { createSupabaseServerClient, getSupabaseEnv } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const locale = getApiRequestLocale(request)
  const origin = resolveRequestOrigin(request)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as
    | 'signup'
    | 'recovery'
    | 'invite'
    | 'magiclink'
    | 'email_change'
    | 'email'
    | null
  const nextPath = sanitizeNextRedirect(
    searchParams.get('next'),
    localizePath('/', locale),
  )

  const loginPath = localizePath('/auth/login', locale)

  if (!getSupabaseEnv().configured) {
    return NextResponse.redirect(
      new URL(`${loginPath}?error=auth_not_configured`, origin),
    )
  }

  const supabase = await createSupabaseServerClient()
  if (!supabase) {
    return NextResponse.redirect(
      new URL(`${loginPath}?error=auth_unavailable`, origin),
    )
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, origin))
    }
    return NextResponse.redirect(
      new URL(`${loginPath}?error=verification_failed`, origin),
    )
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
    if (!error) {
      const target =
        type === 'recovery'
          ? localizePath('/auth/reset-password', locale)
          : nextPath
      return NextResponse.redirect(new URL(target, origin))
    }
    return NextResponse.redirect(
      new URL(`${loginPath}?error=verification_failed`, origin),
    )
  }

  return NextResponse.redirect(new URL(loginPath, origin))
}
