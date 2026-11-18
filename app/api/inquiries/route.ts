import { type NextRequest, NextResponse } from 'next/server'
import { createInquiry } from '@/lib/repository'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { validateInquiryPayload } from '@/lib/validation'

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(`inquiry:${ip}`, 10, 60 * 1000)
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `تم إرسال عدد كبير من الطلبات. يرجى المحاولة بعد ${rate.retryAfterSeconds} ثانية.`,
      },
      { status: 429 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const validated = validateInquiryPayload(body)
    if ('error' in validated) {
      return NextResponse.json({ error: validated.error }, { status: 400 })
    }

    const inquiry = await createInquiry(validated.data)
    const isOwnerOffer =
      validated.data.inquiry_type === 'sell' ||
      validated.data.inquiry_type === 'lease_out'
    return NextResponse.json(
      {
        inquiry,
        message: isOwnerOffer
          ? 'تم استلام طلب عرض عقارك بنجاح! سيقوم فريق NFAS IMMO بمراجعة المواصفات والتواصل معك قريباً لإتمام النشر.'
          : 'تم استلام طلبك بنجاح، سيتواصل معك فريق NFAS IMMO قريباً.',
      },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 503 },
      )
    }
    console.error('POST /api/inquiries failed:', error)
    return NextResponse.json(
      { error: 'حدث خطأ أثناء حفظ طلبك. يرجى المحاولة لاحقاً.' },
      { status: 500 },
    )
  }
}
