import { NextResponse } from 'next/server'
import { isLocalAdminAuthConfigured } from '@/lib/auth'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getStorageMode,
  getSupabaseEnv,
  isLocalDemoAllowed,
} from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

export async function GET() {
  const supabaseEnv = getSupabaseEnv()
  const localDemoAllowed = isLocalDemoAllowed()

  let databaseReachable = false
  if (supabaseEnv.configured) {
    try {
      const client =
        createSupabaseAdminClient() ?? (await createSupabaseServerClient())
      if (client) {
        const { error } = await client
          .from('site_settings')
          .select('id')
          .limit(1)
        databaseReachable = !error
      }
    } catch {
      databaseReachable = false
    }
  }

  const persistenceReady = supabaseEnv.configured
    ? databaseReachable
    : localDemoAllowed

  return NextResponse.json(
    {
      status: persistenceReady ? 'ok' : 'degraded',
      storageMode: supabaseEnv.configured
        ? 'supabase'
        : localDemoAllowed
          ? getStorageMode()
          : 'unconfigured',
      persistenceReady,
      databaseReachable,
      localDemoAllowed,
      supabaseConfigured: supabaseEnv.configured,
      supabaseServiceRoleConfigured: supabaseEnv.hasServiceRole,
      localAdminAuthConfigured: isLocalAdminAuthConfigured(),
    },
    {
      status: persistenceReady ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}
