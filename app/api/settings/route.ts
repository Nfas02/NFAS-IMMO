import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { getSiteSettings } from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  try {
    const settings = await getSiteSettings()
    return NextResponse.json({ settings })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('GET /api/settings failed:', error)
    return NextResponse.json(
      { error: msg.settingsLoadFailed },
      { status: 500 },
    )
  }
}
