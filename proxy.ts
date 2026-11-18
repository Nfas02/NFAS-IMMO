import { createServerClient } from '@supabase/ssr'
import { type NextRequest, NextResponse } from 'next/server'
import { getSupabaseEnv } from '@/lib/supabase-server'

/**
 * Next.js 16 App Router session refresh proxy for Supabase SSR.
 * Keeps auth cookies synchronized across server components, route handlers, and client navigation.
 * Gracefully no-ops in local-demo mode when Supabase is not configured.
 */
export async function proxy(request: NextRequest) {
  const { url, anonKey, configured } = getSupabaseEnv()
  if (!configured) {
    return NextResponse.next({ request })
  }

  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value)
        }
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options)
        }
      },
    },
  })

  // Refresh session token if expired (never trust unverified getSession on server)
  await supabase.auth.getUser().catch(() => undefined)

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map)$).*)',
  ],
}
