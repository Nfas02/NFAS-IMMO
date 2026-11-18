import { describe, expect, it } from 'vitest'
import {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} from '@/lib/security-headers.mjs'

describe('lib/security-headers — CSP & HSTS policies', () => {
  it('produces hardened CSP and HSTS for Netlify HTTPS production without breaking OSM/Leaflet/Google Fonts/Supabase', () => {
    const prodEnv = {
      NODE_ENV: 'production',
      NETLIFY: 'true',
      CONTEXT: 'production',
      NEXT_PUBLIC_SITE_URL: 'https://nfasimmo.ma',
      NEXT_PUBLIC_SUPABASE_URL: 'https://demo-project.supabase.co',
    }

    const csp = buildContentSecurityPolicy(prodEnv)
    expect(csp).toContain("default-src 'self'")
    expect(csp).toContain("object-src 'none'")
    expect(csp).toContain("base-uri 'self'")
    expect(csp).toContain("form-action 'self'")
    expect(csp).toContain("frame-ancestors 'self'")
    expect(csp).toContain("script-src 'self' 'unsafe-inline'")
    expect(csp).not.toContain("'unsafe-eval'")
    expect(csp).toContain('https://*.tile.openstreetmap.org')
    expect(csp).toContain("frame-src 'self' https://www.openstreetmap.org")
    expect(csp).toContain('https://fonts.googleapis.com')
    expect(csp).toContain('https://fonts.gstatic.com')
    expect(csp).toContain('https://*.supabase.co')
    expect(csp).toContain('https://demo-project.supabase.co')
    expect(csp).toContain('upgrade-insecure-requests')

    const headers = buildSecurityHeaders(prodEnv)
    const map = Object.fromEntries(headers.map((h) => [h.key, h.value]))
    expect(map['Content-Security-Policy']).toBe(csp)
    expect(map['Strict-Transport-Security']).toBe(
      'max-age=31536000; includeSubDomains',
    )
    expect(map['X-Content-Type-Options']).toBe('nosniff')
    expect(map['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(map['X-Frame-Options']).toBe('SAMEORIGIN')
    expect(map['Cross-Origin-Opener-Policy']).toBe('same-origin-allow-popups')
  })

  it('preserves AI Studio preview framing and avoids upgrade-insecure-requests on local HTTP', () => {
    const devEnv = {
      NODE_ENV: 'development',
      APP_URL: 'https://ais-dev-example.europe-west2.run.app',
    }

    const csp = buildContentSecurityPolicy(devEnv)
    expect(csp).toContain('https://aistudio.google.com')
    expect(csp).not.toContain('upgrade-insecure-requests')

    const headers = buildSecurityHeaders(devEnv)
    const map = Object.fromEntries(headers.map((h) => [h.key, h.value]))
    expect(map['Strict-Transport-Security']).toBeUndefined()
    expect(map['X-Frame-Options']).toBeUndefined()
  })
})
