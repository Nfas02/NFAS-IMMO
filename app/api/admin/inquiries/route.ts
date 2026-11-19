import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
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

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const inquiries = await listInquiriesAdmin()
    return NextResponse.json({ inquiries })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('GET /api/admin/inquiries failed:', error)
    return NextResponse.json({ error: msg.inquiryLoadFailed }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const id = sanitizeText(body.id, 100)
    const status = sanitizeText(body.status, 30) as InquiryStatus

    if (!id || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: msg.inquiryInvalidUpdate },
        { status: 400 },
      )
    }

    const updated = await updateInquiryStatusAdmin(id, status)
    if (!updated) {
      return NextResponse.json({ error: msg.inquiryNotFound }, { status: 404 })
    }

    return NextResponse.json({
      inquiry: updated,
      message: msg.inquiryUpdated,
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/inquiries failed:', error)
    return NextResponse.json({ error: msg.inquiryUpdateFailed }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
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
        { error: msg.inquiryIdRequired },
        { status: 400 },
      )
    }

    const removed = await deleteInquiryAdmin(id)
    if (!removed) {
      return NextResponse.json({ error: msg.inquiryNotFound }, { status: 404 })
    }

    return NextResponse.json({
      deleted: true,
      message: msg.inquiryDeleted,
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/inquiries failed:', error)
    return NextResponse.json({ error: msg.inquiryDeleteFailed }, { status: 500 })
  }
}
