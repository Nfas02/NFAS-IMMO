import { readFileSync } from 'node:fs'
import path from 'node:path'
import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  AdminSessionConfigurationError,
  signLocalAdminToken,
  verifyLocalAdminToken,
} from '@/lib/auth'
import { isLocalPublicPropertyVisible } from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'

describe('Phase 1 security stabilization checks', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('calls consume_rate_limit RPC with p_bucket_key matching migration 005', () => {
    const securitySrc = readFileSync(
      path.join(process.cwd(), 'lib', 'security.ts'),
      'utf8',
    )
    expect(securitySrc).toContain("admin.rpc('consume_rate_limit'")
    expect(securitySrc).toContain('p_bucket_key:')
    expect(securitySrc).not.toContain('p_key:')
  })

  it('rejects missing Origin/Referer and cross-site requests in verifySameOrigin while allowing valid same-origin', () => {
    const reqAllowedOrigin = new NextRequest('https://nfasimmo.ma/api/inquiries', {
      method: 'POST',
      headers: {
        host: 'nfasimmo.ma',
        origin: 'https://nfasimmo.ma',
        'sec-fetch-site': 'same-origin',
      },
    })
    expect(verifySameOrigin(reqAllowedOrigin)).toBe(true)

    const reqAllowedRefererOnly = new NextRequest(
      'https://nfasimmo.ma/api/inquiries',
      {
        method: 'POST',
        headers: {
          host: 'nfasimmo.ma',
          referer: 'https://nfasimmo.ma/properties',
        },
      },
    )
    expect(verifySameOrigin(reqAllowedRefererOnly)).toBe(true)

    const reqMissingBoth = new NextRequest('https://nfasimmo.ma/api/admin/auth', {
      method: 'POST',
      headers: {
        host: 'nfasimmo.ma',
      },
    })
    expect(verifySameOrigin(reqMissingBoth)).toBe(false)

    const reqCrossSite = new NextRequest('https://nfasimmo.ma/api/admin/auth', {
      method: 'POST',
      headers: {
        host: 'nfasimmo.ma',
        origin: 'https://nfasimmo.ma',
        'sec-fetch-site': 'cross-site',
      },
    })
    expect(verifySameOrigin(reqCrossSite)).toBe(false)

    const reqMismatchedOrigin = new NextRequest(
      'https://nfasimmo.ma/api/admin/auth',
      {
        method: 'POST',
        headers: {
          host: 'nfasimmo.ma',
          origin: 'https://evil.example',
        },
      },
    )
    expect(verifySameOrigin(reqMismatchedOrigin)).toBe(false)
  })

  it('requires ADMIN_SESSION_SECRET in production and fails closed without ephemeral secrets', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('ADMIN_SESSION_SECRET', '')

    expect(() => signLocalAdminToken('admin@nfas-immo.ma')).toThrow(
      AdminSessionConfigurationError,
    )
    expect(verifyLocalAdminToken('payload.signature')).toBeNull()

    vi.stubEnv('ADMIN_SESSION_SECRET', 'test-production-secret-32-bytes-minimum')
    const token = signLocalAdminToken('admin@nfas-immo.ma')
    expect(verifyLocalAdminToken(token)).toEqual({ email: 'admin@nfas-immo.ma' })
  })

  it('hides expired published listings in local-demo mode while keeping active & terminal notices visible', () => {
    const now = new Date('2026-11-17T12:00:00.000Z').getTime()

    expect(
      isLocalPublicPropertyVisible(
        { status: 'published', expires_at: '2026-12-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(true)

    expect(
      isLocalPublicPropertyVisible(
        { status: 'published', expires_at: '2026-11-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(false)

    expect(
      isLocalPublicPropertyVisible(
        { status: 'expired', expires_at: '2026-12-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(false)

    expect(
      isLocalPublicPropertyVisible(
        { status: 'sold', expires_at: '2026-10-01T00:00:00.000Z' },
        now,
      ),
    ).toBe(true)
  })

  it('resolves public request origin safely behind Netlify HTTPS reverse proxies', async () => {
    const { resolveRequestOrigin } = await import('@/lib/site')

    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://nfasimmo.ma')
    const internalReq = new NextRequest('http://localhost:3000/auth/callback', {
      headers: { host: 'localhost:3000' },
    })
    expect(resolveRequestOrigin(internalReq)).toBe('https://nfasimmo.ma')

    const netlifyHttpsProxyReq = new NextRequest(
      'http://deploy-preview-4--nfasimmo.netlify.app/api/auth/register',
      {
        headers: {
          host: 'deploy-preview-4--nfasimmo.netlify.app',
          'x-forwarded-proto': 'https',
        },
      },
    )
    expect(resolveRequestOrigin(netlifyHttpsProxyReq)).toBe(
      'https://deploy-preview-4--nfasimmo.netlify.app',
    )
  })

  it('handles DatabaseConfigurationError with HTTP 503 in settings and property slug API routes', () => {
    for (const relPath of [
      path.join('app', 'api', 'settings', 'route.ts'),
      path.join('app', 'api', 'properties', '[slug]', 'route.ts'),
    ]) {
      const src = readFileSync(path.join(process.cwd(), relPath), 'utf8')
      expect(src).toContain('DatabaseConfigurationError')
      expect(src).toContain('status: 503')
    }
  })
})
