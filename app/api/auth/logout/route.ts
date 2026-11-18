import { type NextRequest, NextResponse } from 'next/server'
import { ADMIN_COOKIE_NAME } from '@/lib/auth'
import { verifySameOrigin } from '@/lib/security'
import { createSupabaseServerClient } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const supabase = await createSupabaseServerClient()
  if (supabase) {
    await supabase.auth.signOut()
  }

  const isHttps =
    request.headers.get('x-forwarded-proto') === 'https' ||
    request.nextUrl.protocol === 'https:'

  const response = NextResponse.json({
    authenticated: false,
    message: 'تم تسجيل الخروج بنجاح.',
  })
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    path: '/',
    maxAge: 0,
  })
  return response
}
