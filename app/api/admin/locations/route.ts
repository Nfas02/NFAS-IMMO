import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  CatalogReferenceError,
  CatalogValidationError,
  createLocationAdmin,
  deleteLocationAdmin,
  getAdminCatalog,
  updateLocationAdmin,
} from '@/lib/catalog-repository'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { sanitizeText, validateLocationInput } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const catalog = await getAdminCatalog()
    return NextResponse.json(
      { locations: catalog.locations, mode: catalog.mode },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('GET /api/admin/locations failed:', error)
    return NextResponse.json({ error: msg.locationLoadFailed }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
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
    const body = (await request.json()) as Record<string, unknown>
    const validated = validateLocationInput(body, false, locale)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const location = await createLocationAdmin(validated.data, locale)
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { location, message: msg.locationAdded },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('POST /api/admin/locations failed:', error)
    return NextResponse.json({ error: msg.locationAddFailed }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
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
    const body = (await request.json()) as Record<string, unknown>
    const id = sanitizeText(body.id, 100)
    if (!id) {
      return NextResponse.json(
        { error: msg.locationIdRequired },
        { status: 400 },
      )
    }

    const validated = validateLocationInput(body, true, locale)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const location = await updateLocationAdmin(id, validated.data, locale)
    if (!location) {
      return NextResponse.json({ error: msg.locationNotFound }, { status: 404 })
    }

    revalidatePath('/', 'layout')
    return NextResponse.json({
      location,
      message: msg.locationUpdated,
    })
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/locations failed:', error)
    return NextResponse.json(
      { error: msg.locationUpdateFailed },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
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
    let id = sanitizeText(request.nextUrl.searchParams.get('id'), 100)
    if (!id) {
      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      id = sanitizeText(body.id, 100)
    }
    if (!id) {
      return NextResponse.json(
        { error: msg.locationIdRequired },
        { status: 400 },
      )
    }

    const deleted = await deleteLocationAdmin(id, locale)
    if (!deleted) {
      return NextResponse.json({ error: msg.locationNotFound }, { status: 404 })
    }

    revalidatePath('/', 'layout')
    return NextResponse.json({
      deleted: true,
      message: msg.locationDeleted,
    })
  } catch (error) {
    if (error instanceof CatalogReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/locations failed:', error)
    return NextResponse.json(
      { error: msg.locationDeleteFailed },
      { status: 500 },
    )
  }
}
