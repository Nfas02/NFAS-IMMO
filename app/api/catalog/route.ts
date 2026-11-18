import { NextResponse } from 'next/server'
import { getPublicCatalog } from '@/lib/catalog-repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET() {
  try {
    const catalog = await getPublicCatalog()
    return NextResponse.json(catalog, {
      headers: {
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    console.error('GET /api/catalog failed:', error)
    return NextResponse.json(
      { error: 'تعذر تحميل بيانات المواقع والتصنيفات حالياً.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
