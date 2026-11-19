import { cookies, headers } from 'next/headers'
import type { NextRequest } from 'next/server'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_HEADER_NAME,
  isSupportedLocale,
  normalizeLocale,
  stripLocalePrefix,
} from './i18n'
import type { Locale } from './types'

export async function getServerLocale(): Promise<Locale> {
  try {
    const headerStore = await headers()
    const headerLocale = headerStore.get(LOCALE_HEADER_NAME)
    if (isSupportedLocale(headerLocale)) {
      return headerLocale
    }
  } catch {
    // headers() can throw in static generation contexts
  }

  try {
    const cookieStore = await cookies()
    const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value
    if (isSupportedLocale(cookieLocale)) {
      return cookieLocale
    }
  } catch {
    // cookies() can throw in static generation contexts
  }

  return DEFAULT_LOCALE
}

export function getApiRequestLocale(request: NextRequest): Locale {
  const headerLocale = request.headers.get(LOCALE_HEADER_NAME)
  if (isSupportedLocale(headerLocale)) {
    return headerLocale
  }

  const queryLang = request.nextUrl.searchParams.get('lang')
  if (isSupportedLocale(queryLang)) {
    return queryLang
  }

  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value
  if (isSupportedLocale(cookieLocale)) {
    return cookieLocale
  }

  const referer = request.headers.get('referer')
  if (referer) {
    try {
      const refUrl = new URL(referer)
      const stripped = stripLocalePrefix(refUrl.pathname)
      if (stripped.locale) {
        return stripped.locale
      }
    } catch {
      // Ignore malformed referer
    }
  }

  const acceptLanguage = request.headers.get('accept-language')
  if (acceptLanguage) {
    const primary = acceptLanguage.split(',')[0]?.trim()
    if (primary) {
      return normalizeLocale(primary)
    }
  }

  return DEFAULT_LOCALE
}
