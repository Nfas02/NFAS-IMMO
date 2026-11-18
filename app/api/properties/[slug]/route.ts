import { type NextRequest, NextResponse } from 'next/server'
import { getPublicPropertyBySlug } from '@/lib/repository'
import { DatabaseConfigurationError } from '@/lib/supabase-server'

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params
    const result = await getPublicPropertyBySlug(slug)
    if (!result.property) {
      return NextResponse.json(
        { error: 'العقار المطلوب غير موجود أو غير منشور.' },
        { status: 404 },
      )
    }
    return NextResponse.json(result)
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('GET /api/properties/[slug] failed:', error)
    return NextResponse.json(
      { error: 'تعذر تحميل تفاصيل العقار.' },
      { status: 500 },
    )
  }
}
