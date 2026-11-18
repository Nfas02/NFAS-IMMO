import { NextResponse } from 'next/server'
import { getSiteSettings } from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET() {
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
      { error: 'تعذر تحميل إعدادات الوكالة.' },
      { status: 500 },
    )
  }
}
