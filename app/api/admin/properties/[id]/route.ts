import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  deletePropertyAdmin,
  updatePropertyAdmin,
} from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { validatePropertyPayload } from '@/lib/validation'

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const body = (await request.json()) as Record<string, unknown>
    const validated = validatePropertyPayload(body, true)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || 'بيانات التحديث غير صالحة.' },
        { status: 400 },
      )
    }

    const property = await updatePropertyAdmin(id, validated.data)
    if (!property) {
      return NextResponse.json(
        { error: 'العقار غير موجود.' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      property,
      message: 'تم تحديث بيانات العقار بنجاح.',
    })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/properties/[id] failed:', error)
    return NextResponse.json(
      { error: 'تعذر تحديث العقار.' },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const deleted = await deletePropertyAdmin(id)
    if (!deleted) {
      return NextResponse.json(
        { error: 'العقار غير موجود.' },
        { status: 404 },
      )
    }
    return NextResponse.json({ message: 'تم حذف العقار بنجاح.' })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/properties/[id] failed:', error)
    return NextResponse.json(
      { error: 'تعذر حذف العقار.' },
      { status: 500 },
    )
  }
}
