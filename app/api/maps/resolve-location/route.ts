import dns from 'node:dns/promises'
import net from 'node:net'
import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { findNearestCatalogLocation } from '@/lib/catalog-defaults'
import { getAdminCatalog } from '@/lib/catalog-repository'
import { isAllowedMapUrl, parseLocationLinkOrCoords } from '@/lib/geo'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { checkRateLimitAsync, getClientIp, verifySameOrigin } from '@/lib/security'
import type { Locale, SuggestedLocation } from '@/lib/types'
import { sanitizeText } from '@/lib/validation'

const MAX_REDIRECT_HOPS = 6
const FETCH_TIMEOUT_MS = 6000

const RESOLVE_ERRORS = {
  ar: {
    forbidden: 'طلب غير مصرح به.',
    unauthorized: 'غير مصرح بالوصول.',
    rateLimited: (s: number) =>
      `تم تجاوز الحد المؤقت لطلبات استخراج المواقع. حاول بعد ${s} ثانية.`,
    emptyInput: 'يرجى لصق رابط خرائط جوجل أو الإحداثيات.',
    unsupportedUrl:
      'الرابط المدخل غير مدعوم أو غير مسموح به. يرجى لصق رابط خرائط جوجل صالح (مثل maps.app.goo.gl أو google.com/maps) أو إدخال الإحداثيات مثل: 33.7798961, -7.1591167',
    invalidCoords:
      'تعذر قراءة الموقع المدخل. يرجى لصق رابط خرائط جوجل صالح أو إدخال الإحداثيات مثل: 33.7798961, -7.1591167',
    consentNoCoords:
      'تم الوصول لصفحة الموافقة من جوجل بدون إحداثيات ظاهرة. يرجى فتح الرابط في خرائط جوجل ونسخ الرابط الكامل من شريط المتصفح.',
    notFoundInUrl:
      'تعذر العثور على إحداثيات صالحة داخل هذا الرابط. تأكد من نسخ رابط موقع محدد بدبوس في خرائط جوجل أو انقر مباشرة على الخريطة أدناه.',
    timeout:
      'انتهت مهلة الاتصال أثناء فك الرابط المختصر. يرجى المحاولة مجدداً أو نسخ الرابط الكامل.',
    genericError:
      'تعذر فك رابط الموقع حالياً. يمكنك لصق الرابط الكامل لخرائط جوجل أو النقر مباشرة على الخريطة.',
  },
  fr: {
    forbidden: 'Requête non autorisée.',
    unauthorized: 'Accès non autorisé.',
    rateLimited: (s: number) =>
      `Trop de requêtes d’extraction de localisation. Réessayez dans ${s} secondes.`,
    emptyInput: 'Veuillez coller un lien Google Maps ou des coordonnées.',
    unsupportedUrl:
      'Lien non pris en charge. Collez un lien Google Maps valide (maps.app.goo.gl ou google.com/maps) ou des coordonnées (ex. : 33.7798961, -7.1591167).',
    invalidCoords:
      'Impossible de lire ces coordonnées. Collez un lien Google Maps valide ou des coordonnées telles que : 33.7798961, -7.1591167.',
    consentNoCoords:
      'Redirigé vers la page de consentement Google sans coordonnées visibles. Ouvrez le lien dans Google Maps et copiez l’URL complète.',
    notFoundInUrl:
      'Aucune coordonnée valide trouvée dans ce lien. Copiez un lien avec repère Google Maps ou cliquez directement sur la carte ci-dessous.',
    timeout:
      'Délai d’attente dépassé lors de la résolution du lien court. Veuillez réessayer ou copier le lien complet.',
    genericError:
      'Impossible de résoudre le lien pour le moment. Collez l’URL Google Maps complète ou cliquez sur la carte.',
  },
  en: {
    forbidden: 'Forbidden request.',
    unauthorized: 'Unauthorized.',
    rateLimited: (s: number) =>
      `Too many location resolution requests. Try again in ${s} seconds.`,
    emptyInput: 'Please paste a Google Maps link or coordinates.',
    unsupportedUrl:
      'Unsupported URL. Please paste a valid Google Maps link (e.g., maps.app.goo.gl or google.com/maps) or enter coordinates such as: 33.7798961, -7.1591167',
    invalidCoords:
      'Unable to parse the location input. Please paste a valid Google Maps link or coordinates such as: 33.7798961, -7.1591167',
    consentNoCoords:
      'Google consent screen reached without visible coordinates. Please open the link in Google Maps and copy the full URL from your browser.',
    notFoundInUrl:
      'No valid coordinates were found in this link. Ensure you copied a pinned Google Maps link or click directly on the map below.',
    timeout:
      'Timed out while expanding the short link. Please try again or paste the full Google Maps URL.',
    genericError:
      'Unable to resolve the location link right now. Paste the full Google Maps URL or click on the map.',
  },
} as const

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase()
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7))
  }

  const version = net.isIP(normalized)
  if (version === 4) {
    const parts = normalized.split('.').map(Number)
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true
    const [a, b] = parts
    if (a === 0) return true
    if (a === 10) return true
    if (a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    if (a >= 224) return true
    return false
  }

  if (version === 6) {
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fe80:') ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('ff')
    ) {
      return true
    }
    return false
  }

  return true
}

async function assertPublicAllowedMapUrl(rawUrl: string): Promise<URL> {
  if (!isAllowedMapUrl(rawUrl)) {
    throw new Error('UNTRUSTED_DOMAIN')
  }
  const parsed = new URL(rawUrl.trim())
  const hostname = parsed.hostname.toLowerCase()

  if (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal')
  ) {
    throw new Error('PRIVATE_ADDRESS')
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('PRIVATE_ADDRESS')
    }
    return parsed
  }

  const records = await dns.lookup(hostname, { all: true })
  if (!records || records.length === 0) {
    throw new Error('DNS_FAILED')
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('PRIVATE_ADDRESS')
    }
  }
  return parsed
}

function extractContinueUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.hostname.toLowerCase() === 'consent.google.com') {
      const cont = parsed.searchParams.get('continue')
      if (cont && isAllowedMapUrl(cont)) {
        return cont
      }
    }
  } catch {
    return null
  }
  return null
}

function extractPlaceHintsFromUrl(rawUrl: string): string[] {
  const hints: string[] = []
  try {
    const parsed = new URL(rawUrl)
    const q = parsed.searchParams.get('q') || parsed.searchParams.get('query')
    if (q) hints.push(q)
    const placeMatch = parsed.pathname.match(/\/place\/([^/]+)/i)
    if (placeMatch?.[1]) {
      hints.push(decodeURIComponent(placeMatch[1]).replace(/\+/g, ' '))
    }
  } catch {
    // ignore malformed URL
  }
  return hints
}

function extractPlaceHintsFromHtml(html: string): string[] {
  const hints: string[] = []
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
  if (titleMatch?.[1]) hints.push(titleMatch[1])
  const ogTitle = html.match(
    /property=["']og:title["'][^>]*content=["']([^"']+)["']/i,
  )
  if (ogTitle?.[1]) hints.push(ogTitle[1])
  const ogDesc = html.match(
    /property=["']og:description["'][^>]*content=["']([^"']+)["']/i,
  )
  if (ogDesc?.[1]) hints.push(ogDesc[1])
  return hints
}

function extractCoordsFromHtml(html: string): {
  latitude: number
  longitude: number
  resolvedUrl?: string
} | null {
  const urlMatches = Array.from(
    html.matchAll(
      /(?:content|href)=["'](https:\/\/(?:www\.|maps\.)?google\.[^"']+)["']/gi,
    ),
  )
  for (const m of urlMatches) {
    const candidateUrl = m[1].replace(/&amp;/g, '&')
    const coords = parseLocationLinkOrCoords(candidateUrl)
    if (coords) {
      return { ...coords, resolvedUrl: candidateUrl }
    }
  }

  const pinCoords = parseLocationLinkOrCoords(html)
  if (pinCoords) {
    return pinCoords
  }

  return null
}

async function resolveWithSuggestion(
  latitude: number,
  longitude: number,
  resolvedUrl: string | undefined,
  placeHints: string[],
): Promise<{
  latitude: number
  longitude: number
  resolvedUrl?: string
  suggestedLocation: SuggestedLocation | null
}> {
  let suggestedLocation: SuggestedLocation | null = null
  try {
    const catalog = await getAdminCatalog()
    const hints = [
      ...placeHints,
      ...(resolvedUrl ? extractPlaceHintsFromUrl(resolvedUrl) : []),
    ]
    suggestedLocation = findNearestCatalogLocation(
      catalog.locations,
      latitude,
      longitude,
      hints,
    )
  } catch {
    suggestedLocation = null
  }
  return {
    latitude,
    longitude,
    resolvedUrl,
    suggestedLocation,
  }
}

export async function POST(request: NextRequest) {
  const locale: Locale = getApiRequestLocale(request)
  const msg = RESOLVE_ERRORS[locale] || RESOLVE_ERRORS.ar

  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `resolve-location:${ip}`,
    40,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      { error: msg.rateLimited(rate.retryAfterSeconds) },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >
    const input = sanitizeText(body.url ?? body.input, 1500)

    if (!input) {
      return NextResponse.json({ error: msg.emptyInput }, { status: 400 })
    }

    const isHttpUrl = /^https?:\/\//i.test(input)

    let currentUrl = input
    if (isHttpUrl) {
      try {
        const safeUrl = await assertPublicAllowedMapUrl(input)
        currentUrl = safeUrl.toString()
      } catch {
        return NextResponse.json({ error: msg.unsupportedUrl }, { status: 400 })
      }
    }

    const direct = parseLocationLinkOrCoords(currentUrl)
    if (direct) {
      const payload = await resolveWithSuggestion(
        direct.latitude,
        direct.longitude,
        isHttpUrl ? currentUrl : undefined,
        isHttpUrl ? extractPlaceHintsFromUrl(currentUrl) : [],
      )
      return NextResponse.json(payload)
    }

    if (!isHttpUrl) {
      return NextResponse.json({ error: msg.invalidCoords }, { status: 400 })
    }

    let sawConsentRedirect = false
    for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
      await assertPublicAllowedMapUrl(currentUrl)

      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)

      let res: Response
      try {
        res = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Accept:
              'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ar,fr;q=0.9,en;q=0.8',
          },
        })
      } finally {
        clearTimeout(timeout)
      }

      const locationHeader = res.headers.get('location')
      if (locationHeader) {
        const nextUrl = new URL(locationHeader, currentUrl).toString()

        const fromLocation = parseLocationLinkOrCoords(nextUrl)
        if (fromLocation) {
          const payload = await resolveWithSuggestion(
            fromLocation.latitude,
            fromLocation.longitude,
            nextUrl,
            extractPlaceHintsFromUrl(nextUrl),
          )
          return NextResponse.json(payload)
        }

        const unwrapped = extractContinueUrl(nextUrl)
        if (unwrapped) {
          sawConsentRedirect = true
          const fromUnwrapped = parseLocationLinkOrCoords(unwrapped)
          if (fromUnwrapped) {
            const payload = await resolveWithSuggestion(
              fromUnwrapped.latitude,
              fromUnwrapped.longitude,
              unwrapped,
              extractPlaceHintsFromUrl(unwrapped),
            )
            return NextResponse.json(payload)
          }
          currentUrl = unwrapped
          continue
        }

        if (!isAllowedMapUrl(nextUrl)) {
          break
        }
        currentUrl = nextUrl
        continue
      }

      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('text/html')) {
        const html = (await res.text()).slice(0, 160_000)
        const extracted = extractCoordsFromHtml(html)
        if (extracted) {
          const payload = await resolveWithSuggestion(
            extracted.latitude,
            extracted.longitude,
            extracted.resolvedUrl || currentUrl,
            extractPlaceHintsFromHtml(html),
          )
          return NextResponse.json(payload)
        }
      }

      break
    }

    return NextResponse.json(
      {
        error: sawConsentRedirect ? msg.consentNoCoords : msg.notFoundInUrl,
      },
      { status: 422 },
    )
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    return NextResponse.json(
      { error: isAbort ? msg.timeout : msg.genericError },
      { status: isAbort ? 504 : 500 },
    )
  }
}
