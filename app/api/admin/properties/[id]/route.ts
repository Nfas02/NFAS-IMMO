import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  PropertyLocationConflictError,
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
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const body = (await request.json()) as Record<string, unknown>
    const validated = validatePropertyPayload(body, true, locale)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const property = await updatePropertyAdmin(id, validated.data, locale)
    if (!property) {
      return NextResponse.json({ error: msg.propertyNotFound }, { status: 404 })
    }

    revalidatePath('/', 'layout')
    return NextResponse.json({
      property,
      message: msg.propertyUpdated,
    })
  } catch (error) {
    if (error instanceof PropertyLocationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/properties/[id] failed:', error)
    return NextResponse.json(
      { error: msg.propertyUpdateFailed },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const locale = getApiRequestLocale(request)
  const msg = getApiMessages(locale)
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const { id } = await context.params
    const deleted = await deletePropertyAdmin(id)
    if (!deleted) {
      return NextResponse.json({ error: msg.propertyNotFound }, { status: 404 })
    }
    revalidatePath('/', 'layout')
    return NextResponse.json({ message: msg.propertyDeleted })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/properties/[id] failed:', error)
    return NextResponse.json(
      { error: msg.propertyDeleteFailed },
      { status: 500 },
    )
  }
}
