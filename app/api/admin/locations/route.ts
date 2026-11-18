import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  CatalogReferenceError,
  CatalogValidationError,
  createLocationAdmin,
  deleteLocationAdmin,
  getAdminCatalog,
  updateLocationAdmin,
} from '@/lib/catalog-repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { sanitizeText, validateLocationInput } from '@/lib/validation'

export async function GET() {
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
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
    return NextResponse.json(
      { error: 'تعذر تحميل قائمة المواقع الجغرافية.' },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const validated = validateLocationInput(body, false)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || 'بيانات الموقع غير صالحة.' },
        { status: 400 },
      )
    }

    const location = await createLocationAdmin(validated.data)
    return NextResponse.json(
      { location, message: 'تمت إضافة الموقع الجغرافي بنجاح.' },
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
    return NextResponse.json(
      { error: 'تعذر إضافة الموقع الجغرافي.' },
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
    if (!id) {
      return NextResponse.json({ error: 'معرف الموقع مطلوب.' }, { status: 400 })
    }

    const validated = validateLocationInput(body, true)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || 'بيانات التحديث غير صالحة.' },
        { status: 400 },
      )
    }

    const location = await updateLocationAdmin(id, validated.data)
    if (!location) {
      return NextResponse.json({ error: 'الموقع غير موجود.' }, { status: 404 })
    }

    return NextResponse.json({
      location,
      message: 'تم تحديث الموقع الجغرافي بنجاح.',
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
      { error: 'تعذر تحديث الموقع الجغرافي.' },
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
    let id = sanitizeText(request.nextUrl.searchParams.get('id'), 100)
    if (!id) {
      const body = (await request.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      id = sanitizeText(body.id, 100)
    }
    if (!id) {
      return NextResponse.json({ error: 'معرف الموقع مطلوب.' }, { status: 400 })
    }

    const deleted = await deleteLocationAdmin(id)
    if (!deleted) {
      return NextResponse.json({ error: 'الموقع غير موجود.' }, { status: 404 })
    }

    return NextResponse.json({
      deleted: true,
      message: 'تم حذف الموقع الجغرافي بنجاح.',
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
      { error: 'تعذر حذف الموقع الجغرافي.' },
      { status: 500 },
    )
  }
}
