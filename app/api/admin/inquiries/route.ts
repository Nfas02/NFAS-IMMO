import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  deleteInquiryAdmin,
  listInquiriesAdmin,
  updateInquiryStatusAdmin,
} from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import type { InquiryStatus } from '@/lib/types'
import { sanitizeText } from '@/lib/validation'

const VALID_STATUSES: InquiryStatus[] = [
  'new',
  'contacted',
  'in_progress',
  'completed',
  'archived',
]

export async function GET() {
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const inquiries = await listInquiriesAdmin()
    return NextResponse.json({ inquiries })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('GET /api/admin/inquiries failed:', error)
    return NextResponse.json(
      { error: 'تعذر تحميل قائمة الاستفسارات.' },
      { status: 500 },
    )
  }
}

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
    const id = sanitizeText(body.id, 100)
    const status = sanitizeText(body.status, 30) as InquiryStatus

    if (!id || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: 'بيانات تحديث الاستفسار غير صالحة.' },
        { status: 400 },
      )
    }

    const updated = await updateInquiryStatusAdmin(id, status)
    if (!updated) {
      return NextResponse.json(
        { error: 'الاستفسار غير موجود.' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      inquiry: updated,
      message: 'تم تحديث حالة الاستفسار.',
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/inquiries failed:', error)
    return NextResponse.json(
      { error: 'تعذر تحديث حالة الاستفسار.' },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const queryId = request.nextUrl.searchParams.get('id')
    let id = sanitizeText(queryId, 100)
    if (!id) {
      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      id = sanitizeText(body.id, 100)
    }

    if (!id) {
      return NextResponse.json(
        { error: 'معرف الطلب مطلوب للحذف.' },
        { status: 400 },
      )
    }

    const removed = await deleteInquiryAdmin(id)
    if (!removed) {
      return NextResponse.json(
        { error: 'الطلب غير موجود.' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      deleted: true,
      message: 'تم حذف الطلب بنجاح.',
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/inquiries failed:', error)
    return NextResponse.json(
      { error: 'تعذر حذف الطلب.' },
      { status: 500 },
    )
  }
}
