import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  CatalogReferenceError,
  CatalogValidationError,
  createTaxonomyItemAdmin,
  deleteTaxonomyItemAdmin,
  getAdminCatalog,
  updateTaxonomyItemAdmin,
} from '@/lib/catalog-repository'
import { getApiRequestLocale } from '@/lib/i18n-server'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import {
  sanitizeText,
  type TaxonomyKind,
  validateTaxonomyInput,
} from '@/lib/validation'

const VALID_KINDS: readonly TaxonomyKind[] = [
  'property_types',
  'property_usages',
  'transaction_types',
] as const

function parseKind(raw: unknown): TaxonomyKind | null {
  const val = sanitizeText(raw, 40) as TaxonomyKind
  return VALID_KINDS.includes(val) ? val : null
}

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const catalog = await getAdminCatalog()
    return NextResponse.json(
      {
        propertyTypes: catalog.propertyTypes,
        propertyUsages: catalog.propertyUsages,
        transactionTypes: catalog.transactionTypes,
        mode: catalog.mode,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('GET /api/admin/taxonomy failed:', error)
    return NextResponse.json({ error: msg.taxonomyLoadFailed }, { status: 500 })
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
    const kind = parseKind(body.kind)
    if (!kind) {
      return NextResponse.json(
        { error: msg.taxonomyKindInvalid },
        { status: 400 },
      )
    }

    const validated = validateTaxonomyInput(kind, body, false, locale)
    if (
      validated.error ||
      !validated.data ||
      !validated.data.code ||
      !validated.data.name_ar
    ) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const item = await createTaxonomyItemAdmin(
      kind,
      {
        code: validated.data.code,
        name_ar: validated.data.name_ar,
        name_fr: validated.data.name_fr,
        name_en: validated.data.name_en,
        legacy_labels: validated.data.legacy_labels,
        legacy_code: validated.data.legacy_code,
        is_active: validated.data.is_active,
        is_archived: validated.data.is_archived,
        sort_order: validated.data.sort_order,
      },
      locale,
    )

    revalidatePath('/', 'layout')
    return NextResponse.json(
      { item, kind, message: msg.taxonomyAdded },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('POST /api/admin/taxonomy failed:', error)
    return NextResponse.json({ error: msg.taxonomyAddFailed }, { status: 500 })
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
    const kind = parseKind(body.kind)
    const id = sanitizeText(body.id, 100)
    if (!kind || !id) {
      return NextResponse.json(
        { error: msg.taxonomyIdsRequired },
        { status: 400 },
      )
    }

    const validated = validateTaxonomyInput(kind, body, true, locale)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const item = await updateTaxonomyItemAdmin(kind, id, validated.data)
    if (!item) {
      return NextResponse.json({ error: msg.taxonomyNotFound }, { status: 404 })
    }

    revalidatePath('/', 'layout')
    return NextResponse.json({
      item,
      kind,
      message: msg.taxonomyUpdated,
    })
  } catch (error) {
    if (error instanceof CatalogValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/taxonomy failed:', error)
    return NextResponse.json(
      { error: msg.taxonomyUpdateFailed },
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
    let kind = parseKind(request.nextUrl.searchParams.get('kind'))
    let id = sanitizeText(request.nextUrl.searchParams.get('id'), 100)
    if (!kind || !id) {
      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      kind = kind || parseKind(body.kind)
      id = id || sanitizeText(body.id, 100)
    }

    if (!kind || !id) {
      return NextResponse.json(
        { error: msg.taxonomyDeleteIdsRequired },
        { status: 400 },
      )
    }

    const deleted = await deleteTaxonomyItemAdmin(kind, id, locale)
    if (!deleted) {
      return NextResponse.json({ error: msg.taxonomyNotFound }, { status: 404 })
    }

    revalidatePath('/', 'layout')
    return NextResponse.json({
      deleted: true,
      message: msg.taxonomyDeleted,
    })
  } catch (error) {
    if (error instanceof CatalogReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('DELETE /api/admin/taxonomy failed:', error)
    return NextResponse.json(
      { error: msg.taxonomyDeleteFailed },
      { status: 500 },
    )
  }
}
