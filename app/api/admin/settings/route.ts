import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { updateSiteSettingsAdmin } from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { isValidEmail, sanitizeText } from '@/lib/validation'

export async function PATCH(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const email = sanitizeText(body.email, 160)
    if (email && !isValidEmail(email)) {
      return NextResponse.json(
        { error: 'صيغة البريد الإلكتروني غير صحيحة.' },
        { status: 400 },
      )
    }

    const settings = await updateSiteSettingsAdmin({
      agency_name: sanitizeText(body.agency_name, 100) || 'NFAS IMMO',
      phone: sanitizeText(body.phone, 40),
      whatsapp: sanitizeText(body.whatsapp, 40),
      email,
      address: sanitizeText(body.address, 200),
      hero_title: sanitizeText(body.hero_title, 200),
      hero_subtitle: sanitizeText(body.hero_subtitle, 400),
      seo_title: sanitizeText(body.seo_title, 140),
      seo_description: sanitizeText(body.seo_description, 320),
    })

    return NextResponse.json({
      settings,
      message: 'تم حفظ إعدادات المنصة بنجاح.',
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/settings failed:', error)
    return NextResponse.json(
      { error: 'تعذر حفظ إعدادات المنصة.' },
      { status: 500 },
    )
  }
}
