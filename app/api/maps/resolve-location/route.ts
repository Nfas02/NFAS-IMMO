import dns from 'node:dns/promises'
import net from 'node:net'
import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { isAllowedMapUrl, parseLocationLinkOrCoords } from '@/lib/geo'
import { checkRateLimitAsync, getClientIp, verifySameOrigin } from '@/lib/security'
import { sanitizeText } from '@/lib/validation'

const MAX_REDIRECT_HOPS = 6
const FETCH_TIMEOUT_MS = 6000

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
    if (a === 0) return true // 0.0.0.0/8
    if (a === 10) return true // 10.0.0.0/8
    if (a === 127) return true // 127.0.0.0/8 loopback
    if (a === 169 && b === 254) return true // 169.254.0.0/16 link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true // 172.16.0.0/12
    if (a === 192 && b === 168) return true // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true // 100.64.0.0/10 CGNAT
    if (a >= 224) return true // multicast & reserved
    return false
  }

  if (version === 6) {
    if (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fe80:') || // link-local
      normalized.startsWith('fc') || // ULA fc00::/7
      normalized.startsWith('fd') || // ULA fd00::/8
      normalized.startsWith('ff') // multicast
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

function extractCoordsFromHtml(html: string): {
  latitude: number
  longitude: number
  resolvedUrl?: string
} | null {
  // Check canonical / og:url / og:image meta URLs first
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

  // Check embedded Google Maps pin coordinates (!3dLAT!4dLNG) in page scripts
  const pinCoords = parseLocationLinkOrCoords(html)
  if (pinCoords) {
    return pinCoords
  }

  return null
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `resolve-location:${ip}`,
    40,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم تجاوز الحد المؤقت لطلبات استخراج المواقع. حاول بعد ${rate.retryAfterSeconds} ثانية.`,
      },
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
      return NextResponse.json(
        { error: 'يرجى لصق رابط خرائط جوجل أو الإحداثيات.' },
        { status: 400 },
      )
    }

    const isHttpUrl = /^https?:\/\//i.test(input)

    // 1. If input is a URL, strictly validate allowlisted domain & non-private IP before any handling
    let currentUrl = input
    if (isHttpUrl) {
      try {
        const safeUrl = await assertPublicAllowedMapUrl(input)
        currentUrl = safeUrl.toString()
      } catch {
        return NextResponse.json(
          {
            error:
              'الرابط المدخل غير مدعوم أو غير مسموح به. يرجى لصق رابط خرائط جوجل صالح (مثل maps.app.goo.gl أو google.com/maps) أو إدخال الإحداثيات مثل: 33.7798961, -7.1591167',
          },
          { status: 400 },
        )
      }
    }

    // 2. Direct extraction (full allowlisted URLs or direct coordinate strings)
    const direct = parseLocationLinkOrCoords(currentUrl)
    if (direct) {
      return NextResponse.json({
        latitude: direct.latitude,
        longitude: direct.longitude,
        resolvedUrl: isHttpUrl ? currentUrl : undefined,
      })
    }

    if (!isHttpUrl) {
      return NextResponse.json(
        {
          error:
            'تعذر قراءة الموقع المدخل. يرجى لصق رابط خرائط جوجل صالح أو إدخال الإحداثيات مثل: 33.7798961, -7.1591167',
        },
        { status: 400 },
      )
    }

    // 3. Follow HTTP redirect chain safely up to MAX_REDIRECT_HOPS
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
          return NextResponse.json({
            latitude: fromLocation.latitude,
            longitude: fromLocation.longitude,
            resolvedUrl: nextUrl,
          })
        }

        const unwrapped = extractContinueUrl(nextUrl)
        if (unwrapped) {
          sawConsentRedirect = true
          const fromUnwrapped = parseLocationLinkOrCoords(unwrapped)
          if (fromUnwrapped) {
            return NextResponse.json({
              latitude: fromUnwrapped.latitude,
              longitude: fromUnwrapped.longitude,
              resolvedUrl: unwrapped,
            })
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
          return NextResponse.json({
            latitude: extracted.latitude,
            longitude: extracted.longitude,
            resolvedUrl: extracted.resolvedUrl || currentUrl,
          })
        }
      }

      break
    }

    return NextResponse.json(
      {
        error: sawConsentRedirect
          ? 'تم الوصول لصفحة الموافقة من جوجل بدون إحداثيات ظاهرة. يرجى فتح الرابط في خرائط جوجل ونسخ الرابط الكامل من شريط المتصفح.'
          : 'تعذر العثور على إحداثيات صالحة داخل هذا الرابط. تأكد من نسخ رابط موقع محدد بدبوس في خرائط جوجل أو انقر مباشرة على الخريطة أدناه.',
      },
      { status: 422 },
    )
  } catch (err: unknown) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    return NextResponse.json(
      {
        error: isAbort
          ? 'انتهت مهلة الاتصال أثناء فك الرابط المختصر. يرجى المحاولة مجدداً أو نسخ الرابط الكامل.'
          : 'تعذر فك رابط الموقع حالياً. يمكنك لصق الرابط الكامل لخرائط جوجل أو النقر مباشرة على الخريطة.',
      },
      { status: isAbort ? 504 : 500 },
    )
  }
}
