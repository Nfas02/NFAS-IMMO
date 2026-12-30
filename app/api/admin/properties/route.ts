import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  PropertyLocationConflictError,
  createPropertyAdmin,
  getAdminDashboardStats,
  listAllPropertiesAdmin,
} from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { validatePropertyPayload } from '@/lib/validation'

export async function GET(request: NextRequest) {
  const msg = getApiMessages(getApiRequestLocale(request))
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: msg.unauthorized }, { status: 401 })
  }

  try {
    const [properties, stats] = await Promise.all([
      listAllPropertiesAdmin(),
      getAdminDashboardStats(),
    ])
    return NextResponse.json({ properties, stats })
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('GET /api/admin/properties failed:', error)
    return NextResponse.json({ error: msg.propertyLoadFailed }, { status: 500 })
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
    const validated = validatePropertyPayload(body, false, locale)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || msg.invalidPayload },
        { status: 400 },
      )
    }

    const property = await createPropertyAdmin(
      {
        ...validated.data,
        publisher_role: admin.role === 'super_admin' ? 'super_admin' : 'admin',
      },
      locale,
    )
    revalidatePath('/', 'layout')
    return NextResponse.json(
      { property, message: msg.propertyCreated },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof PropertyLocationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('POST /api/admin/properties failed:', error)
    return NextResponse.json(
      { error: msg.propertyCreateFailed },
      { status: 500 },
    )
  }
}
