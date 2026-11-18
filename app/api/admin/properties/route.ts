import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import {
  createPropertyAdmin,
  getAdminDashboardStats,
  listAllPropertiesAdmin,
} from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import { validatePropertyPayload } from '@/lib/validation'

export async function GET() {
  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'غير مصرح بالوصول.' }, { status: 401 })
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
    return NextResponse.json(
      { error: 'تعذر تحميل عقارات الإدارة.' },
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
    const validated = validatePropertyPayload(body, false)
    if (validated.error || !validated.data) {
      return NextResponse.json(
        { error: validated.error || 'بيانات العقار غير صالحة.' },
        { status: 400 },
      )
    }

    const property = await createPropertyAdmin({
      ...validated.data,
      publisher_role: admin.role === 'super_admin' ? 'super_admin' : 'admin',
    })
    return NextResponse.json(
      { property, message: 'تمت إضافة العقار بنجاح.' },
      { status: 201 },
    )
  } catch (error) {
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('POST /api/admin/properties failed:', error)
    return NextResponse.json(
      { error: 'تعذر إنشاء العقار.' },
      { status: 500 },
    )
  }
}
