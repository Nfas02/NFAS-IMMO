import { NextResponse } from 'next/server'
import { getAuthenticatedUser, isAccountActive } from '@/lib/auth'
import { getStorageMode, getSupabaseEnv } from '@/lib/supabase-server'

export async function GET() {
  try {
    const user = await getAuthenticatedUser()
    const env = getSupabaseEnv()
    const isActive = user ? isAccountActive(user.accountStatus) : false

    return NextResponse.json(
      {
        authenticated: Boolean(user && isActive),
        user: user && isActive ? user : null,
        accountStatus: user?.accountStatus ?? null,
        storageMode: getStorageMode(),
        authConfigured: env.configured,
      },
      {
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  } catch (error) {
    console.error('GET /api/auth/me failed:', error)
    return NextResponse.json(
      {
        authenticated: false,
        user: null,
        storageMode: getStorageMode(),
        authConfigured: getSupabaseEnv().configured,
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      },
    )
  }
}
