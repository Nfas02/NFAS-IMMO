import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { StorageBackendMode } from './types'

export class DatabaseConfigurationError extends Error {
  readonly code = 'DATABASE_NOT_CONFIGURED'
  readonly status = 503

  constructor(
    message = 'قاعدة بيانات Supabase غير مهيأة في بيئة الإنتاج. يرجى ضبط NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_ANON_KEY.',
  ) {
    super(message)
    this.name = 'DatabaseConfigurationError'
  }
}

export function getSupabaseEnv(env: Record<string, string | undefined> = process.env) {
  const url = (env.NEXT_PUBLIC_SUPABASE_URL || '').trim()
  const anonKey = (
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim()
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim()

  return {
    url,
    anonKey,
    serviceRoleKey,
    configured: Boolean(url && anonKey && /^https?:\/\//i.test(url)),
    hasServiceRole: Boolean(url && serviceRoleKey && /^https?:\/\//i.test(url)),
  }
}

export function isBuildPhase(env: Record<string, string | undefined> = process.env): boolean {
  return env.NEXT_PHASE === 'phase-production-build'
}

/**
 * Production runtime MUST NEVER silently fall back to local-demo file persistence.
 * Local demo is strictly allowed only in development/test or when explicitly opted in via ALLOW_LOCAL_DEMO=true
 * (and never on hosted production deployments like Netlify production).
 */
export function isLocalDemoAllowed(
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (env.NODE_ENV !== 'production') return true
  if (isBuildPhase(env)) return true
  const isHostedProduction =
    env.NETLIFY === 'true' ||
    env.CONTEXT === 'production' ||
    env.VERCEL_ENV === 'production'
  if (isHostedProduction) return false
  return env.ALLOW_LOCAL_DEMO === 'true'
}

export function assertPersistenceReady(
  env: Record<string, string | undefined> = process.env,
): StorageBackendMode {
  const supabaseEnv = getSupabaseEnv(env)
  if (supabaseEnv.configured) {
    return 'supabase'
  }
  if (!isLocalDemoAllowed(env)) {
    throw new DatabaseConfigurationError()
  }
  return 'local-demo'
}

export function getStorageMode(
  env: Record<string, string | undefined> = process.env,
): StorageBackendMode {
  return getSupabaseEnv(env).configured ? 'supabase' : 'local-demo'
}

export async function createSupabaseServerClient() {
  const { url, anonKey, configured } = getSupabaseEnv()
  if (!configured) return null

  const cookieStore = await cookies()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options)
          }
        } catch {
          // Server Component read-only cookie context
        }
      },
    },
  })
}

export function createSupabaseAdminClient() {
  const { url, serviceRoleKey, hasServiceRole } = getSupabaseEnv()
  if (!hasServiceRole) return null

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
