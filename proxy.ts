import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_HEADER_NAME,
  PATHNAME_HEADER_NAME,
  isSupportedLocale,
  stripLocalePrefix,
} from '@/lib/i18n'
import { getSupabaseEnv } from '@/lib/supabase-server'

/**
 * Next.js 16 App Router proxy for:
 * 1) Multilingual routing (/ar, /fr, /en prefix rewrites + NEXT_LOCALE cookie + headers)
 * 2) Supabase SSR session token refresh when configured
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const stripped = stripLocalePrefix(pathname)
  const isApiOrCallback =
    stripped.pathname.startsWith('/api/') ||
    stripped.pathname === '/auth/callback'

  const queryLang = request.nextUrl.searchParams.get('lang')
  const cookieLang = request.cookies.get(LOCALE_COOKIE_NAME)?.value

  const resolvedLocale = stripped.locale
    ? stripped.locale
    : isSupportedLocale(queryLang)
      ? queryLang
      : isSupportedLocale(cookieLang)
        ? cookieLang
        : DEFAULT_LOCALE

  const shouldRewrite = Boolean(stripped.locale) && !isApiOrCallback
  const shouldPersistCookie = Boolean(stripped.locale || isSupportedLocale(queryLang))

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set(LOCALE_HEADER_NAME, resolvedLocale)
  requestHeaders.set(PATHNAME_HEADER_NAME, stripped.pathname)

  const rewriteUrl = request.nextUrl.clone()
  if (shouldRewrite) {
    rewriteUrl.pathname = stripped.pathname
  }

  const buildBaseResponse = () => {
    const res = shouldRewrite
      ? NextResponse.rewrite(rewriteUrl, {
          request: { headers: requestHeaders },
        })
      : NextResponse.next({
          request: { headers: requestHeaders },
        })
    if (shouldPersistCookie) {
      res.cookies.set(LOCALE_COOKIE_NAME, resolvedLocale, {
        path: '/',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      })
    }
    return res
  }

  let response = buildBaseResponse()

  const { url, anonKey, configured } = getSupabaseEnv()
  if (!configured) {
    return response
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        response = buildBaseResponse()
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  // Refresh session token if expired (never trust unverified getSession on server)
  await supabase.auth.getUser().catch(() => undefined)

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)',
  ],
}
