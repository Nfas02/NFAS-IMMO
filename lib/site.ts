export function getSiteOrigin(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.APP_URL,
    process.env.URL,
    process.env.DEPLOY_PRIME_URL,
    'http://localhost:3000',
  ]

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed) continue
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.origin
      }
    } catch {
      // Ignore malformed candidate and fall through to next valid origin
    }
  }

  return 'http://localhost:3000'
}

/**
 * Resolves the public origin for auth redirects/callbacks safely behind reverse proxies (e.g. Netlify).
 * Never trusts arbitrary unvalidated Host/X-Forwarded-Host headers:
 * - In production when nextUrl points to localhost/internal runtime, falls back to configured site origin.
 * - Upgrades http -> https when x-forwarded-proto is https.
 */
export function resolveRequestOrigin(request: {
  nextUrl: URL
  headers: Headers
}): string {
  const nextUrl = request.nextUrl
  const hostname = nextUrl.hostname.toLowerCase()
  const isLocalInternalHost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname === '::1'

  if (isLocalInternalHost && process.env.NODE_ENV === 'production') {
    const configuredOrigin = getSiteOrigin()
    if (!configuredOrigin.includes('localhost')) {
      return configuredOrigin
    }
  }

  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase()

  if (forwardedProto === 'https' && nextUrl.protocol === 'http:') {
    return `https://${nextUrl.host}`
  }

  return nextUrl.origin
}

export function resolveSiteAssetUrl(assetPath: string): string {
  const trimmed = assetPath.trim()
  if (!trimmed) return getSiteOrigin()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  return `${getSiteOrigin()}${normalizedPath}`
}

/**
 * Safely serializes structured data for an inline <script type="application/ld+json"> block.
 * Escapes `<` (preventing `</script>` breakout / XSS) and JS line/paragraph separators
 * while preserving valid, searchable JSON-LD output.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
