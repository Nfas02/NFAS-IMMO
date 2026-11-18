import type { NextRequest } from 'next/server'
import { createSupabaseAdminClient, getSupabaseEnv } from './supabase-server'

interface RateBucket {
  count: number
  resetAt: number
}

const rateBuckets = new Map<string, RateBucket>()
let warnedDistributedFallback = false

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  return request.headers.get('x-real-ip') || '127.0.0.1'
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now()
  const existing = rateBuckets.get(key)

  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSeconds: 0 }
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }

  existing.count += 1
  return { allowed: true, retryAfterSeconds: 0 }
}

/**
 * Serverless-safe distributed rate limiting backed by Supabase Postgres (`consume_rate_limit` RPC).
 * Falls back to local in-memory bucket in local-demo mode or if migration 005 has not been applied yet.
 */
export async function checkRateLimitAsync(
  key: string,
  maxRequests: number,
  windowMs: number,
): Promise<{
  allowed: boolean
  retryAfterSeconds: number
  backend: 'supabase-postgres' | 'memory'
}> {
  const env = getSupabaseEnv()
  if (env.configured && env.hasServiceRole) {
    const admin = createSupabaseAdminClient()
    if (admin) {
      try {
        const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000))
        const { data, error } = await admin.rpc('consume_rate_limit', {
          p_bucket_key: key.slice(0, 180),
          p_max_requests: maxRequests,
          p_window_seconds: windowSeconds,
        })

        if (!error && Array.isArray(data) && data.length > 0) {
          const row = data[0] as {
            allowed?: boolean
            retry_after_seconds?: number
          }
          return {
            allowed: Boolean(row.allowed),
            retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds ?? 0)),
            backend: 'supabase-postgres',
          }
        }
        if (error && !warnedDistributedFallback) {
          warnedDistributedFallback = true
          console.warn(
            'Distributed rate limit RPC unavailable; falling back to memory:',
            error.message,
          )
        }
      } catch (err) {
        if (!warnedDistributedFallback) {
          warnedDistributedFallback = true
          console.warn('Distributed rate limit check failed:', err)
        }
      }
    }
  }

  const local = checkRateLimit(key, maxRequests, windowMs)
  return {
    ...local,
    backend: 'memory',
  }
}

export function verifySameOrigin(request: NextRequest): boolean {
  const secFetchSite = request.headers.get('sec-fetch-site')
  if (secFetchSite && secFetchSite !== 'same-origin') {
    return false
  }

  const forwardedHost = request.headers
    .get('x-forwarded-host')
    ?.split(',')[0]
    ?.trim()
  const host = request.headers.get('host')?.trim()
  if (!forwardedHost && !host) {
    return false
  }

  const isAllowedHost = (candidateHost: string): boolean => {
    if (!candidateHost) return false
    return (
      (Boolean(forwardedHost) && candidateHost === forwardedHost) ||
      (Boolean(host) && candidateHost === host)
    )
  }

  const origin = request.headers.get('origin')
  if (origin) {
    try {
      const parsedOrigin = new URL(origin)
      if (
        parsedOrigin.protocol !== 'http:' &&
        parsedOrigin.protocol !== 'https:'
      ) {
        return false
      }
      return isAllowedHost(parsedOrigin.host)
    } catch {
      return false
    }
  }

  const referer = request.headers.get('referer')
  if (referer) {
    try {
      const parsedReferer = new URL(referer)
      if (
        parsedReferer.protocol !== 'http:' &&
        parsedReferer.protocol !== 'https:'
      ) {
        return false
      }
      return isAllowedHost(parsedReferer.host)
    } catch {
      return false
    }
  }

  // Never blindly trust missing Origin + Referer unless browser explicitly confirms same-origin
  return secFetchSite === 'same-origin'
}
