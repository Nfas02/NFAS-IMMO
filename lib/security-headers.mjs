/**
 * Shared HTTP security header & Content-Security-Policy builder for NFAS IMMO.
 * Imported by next.config.mjs and covered by Vitest regression tests.
 */

/**
 * @param {string | undefined} rawUrl
 * @returns {string | null}
 */
function extractOrigin(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin
    }
    return null
  } catch {
    return null
  }
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {boolean}
 */
function isAiStudioPreviewHost(env = process.env) {
  const appUrl = (env.APP_URL || '').toLowerCase()
  return (
    appUrl.includes('.run.app') ||
    appUrl.includes('aistudio.google.com') ||
    appUrl.includes('googleusercontent.com')
  )
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function buildContentSecurityPolicy(env = process.env) {
  const isProd = env.NODE_ENV === 'production'
  const isPreviewIframe = !isProd || isAiStudioPreviewHost(env)
  const isHttpsDeployment =
    isProd &&
    (env.NETLIFY === 'true' ||
      env.CONTEXT === 'production' ||
      env.CONTEXT === 'deploy-preview' ||
      env.CONTEXT === 'branch-deploy' ||
      (env.NEXT_PUBLIC_SITE_URL || '').trim().startsWith('https://'))

  const supabaseOrigin = extractOrigin(env.NEXT_PUBLIC_SUPABASE_URL)
  const supabaseWsOrigin = supabaseOrigin
    ? supabaseOrigin.replace(/^http/i, 'ws')
    : null

  const scriptSrc = ["'self'", "'unsafe-inline'"]
  if (!isProd) {
    // Next.js React Fast Refresh & dev stack tooling require unsafe-eval in development only
    scriptSrc.push("'unsafe-eval'")
  }

  const styleSrc = ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com']
  const fontSrc = ["'self'", 'https://fonts.gstatic.com', 'data:']

  const imgSrc = [
    "'self'",
    'data:',
    'blob:',
    'https://*.tile.openstreetmap.org',
    'https://tile.openstreetmap.org',
    'https://*.supabase.co',
  ]
  if (supabaseOrigin && !imgSrc.includes(supabaseOrigin)) {
    imgSrc.push(supabaseOrigin)
  }

  const connectSrc = [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://*.tile.openstreetmap.org',
    'https://tile.openstreetmap.org',
  ]
  if (supabaseOrigin && !connectSrc.includes(supabaseOrigin)) {
    connectSrc.push(supabaseOrigin)
  }
  if (supabaseWsOrigin && !connectSrc.includes(supabaseWsOrigin)) {
    connectSrc.push(supabaseWsOrigin)
  }
  if (!isProd) {
    connectSrc.push('ws:', 'wss:')
  }

  const frameAncestors = isPreviewIframe
    ? [
        "'self'",
        'https://aistudio.google.com',
        'https://*.google.com',
        'https://*.googleusercontent.com',
      ]
    : ["'self'"]

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    `frame-ancestors ${frameAncestors.join(' ')}`,
    `script-src ${scriptSrc.join(' ')}`,
    `style-src ${styleSrc.join(' ')}`,
    `font-src ${fontSrc.join(' ')}`,
    `img-src ${imgSrc.join(' ')}`,
    `connect-src ${connectSrc.join(' ')}`,
    "frame-src 'self' https://www.openstreetmap.org",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "media-src 'self'",
  ]

  if (isHttpsDeployment) {
    directives.push('upgrade-insecure-requests')
  }

  return directives.join('; ')
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @returns {Array<{ key: string; value: string }>}
 */
export function buildSecurityHeaders(env = process.env) {
  const isProd = env.NODE_ENV === 'production'
  const isPreviewIframe = !isProd || isAiStudioPreviewHost(env)

  const headers = [
    {
      key: 'Content-Security-Policy',
      value: buildContentSecurityPolicy(env),
    },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    },
    { key: 'X-DNS-Prefetch-Control', value: 'on' },
    {
      key: 'Cross-Origin-Opener-Policy',
      value: 'same-origin-allow-popups',
    },
    {
      key: 'Cross-Origin-Resource-Policy',
      value: 'same-site',
    },
  ]

  if (!isPreviewIframe) {
    headers.push({ key: 'X-Frame-Options', value: 'SAMEORIGIN' })
  }

  if (isProd) {
    headers.push({
      key: 'Strict-Transport-Security',
      value: 'max-age=31536000; includeSubDomains',
    })
  }

  return headers
}
