import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  FavoritePropertyUnavailableError,
  getFavoritesForSession,
  toggleFavoriteForSession,
} from '@/lib/repository'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { sanitizeText } from '@/lib/validation'

const FAV_COOKIE = 'nfas_fav_token'

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get(FAV_COOKIE)?.value ?? null
    const { favorites, migratedGuestSession } =
      await getFavoritesForSession(token)
    const response = NextResponse.json(
      { favorites },
      { headers: { 'Cache-Control': 'no-store' } },
    )
    if (migratedGuestSession) {
      response.cookies.delete(FAV_COOKIE)
    }
    return response
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    console.error('GET /api/favorites failed:', error)
    return NextResponse.json(
      { error: msg.favLoadFailed },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function POST(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`fav:${ip}`, 40, 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json({ error: msg.favRateLimit }, { status: 429 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const propertyId = sanitizeText(body.propertyId, 100)
    if (!propertyId) {
      return NextResponse.json({ error: msg.favInvalidId }, { status: 400 })
    }

    const cookieStore = await cookies()
    let token = cookieStore.get(FAV_COOKIE)?.value
    let isNewToken = false
    if (!token) {
      token = crypto.randomUUID()
      isNewToken = true
    }

    const result = await toggleFavoriteForSession(token, propertyId)
    const response = NextResponse.json(
      { favorites: result.favorites, isFavorite: result.isFavorite },
      { headers: { 'Cache-Control': 'no-store' } },
    )

    if (result.migratedGuestSession) {
      response.cookies.delete(FAV_COOKIE)
    } else if (isNewToken) {
      const isHttps =
        request.headers.get('x-forwarded-proto') === 'https' ||
        request.nextUrl.protocol === 'https:'
      response.cookies.set(FAV_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        path: '/',
        maxAge: 60 * 60 * 24 * 180,
      })
    }

    return response
  } catch (error) {
    if (error instanceof FavoritePropertyUnavailableError) {
      return NextResponse.json(
        { error: msg.propertyPublicNotFound },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    console.error('POST /api/favorites failed:', error)
    return NextResponse.json(
      { error: msg.favUpdateFailed },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
