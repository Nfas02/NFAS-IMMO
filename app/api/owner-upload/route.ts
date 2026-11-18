import { NextResponse } from 'next/server'

/**
 * Unauthenticated guest uploads to /api/owner-upload have been retired for security
 * and serverless safety. Authenticated owners/agents upload via POST /api/upload,
 * while unauthenticated guests can submit property details and share photos via WhatsApp.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        'تم إيقاف الرفع المباشر للصور دون تسجيل دخول لأسباب أمنية. يرجى تسجيل الدخول كمالك/وكيل عقاري لرفع الصور عبر /api/upload، أو إرسال تفاصيل عقارك الآن ومشاركة الصور لاحقاً عبر واتساب مع فريق NFAS IMMO.',
      code: 'ENDPOINT_RETIRED',
    },
    { status: 410 },
  )
}
