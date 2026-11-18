import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { type NextRequest, NextResponse } from 'next/server'
import {
  getAuthenticatedActivePublisher,
  getAuthenticatedAdmin,
} from '@/lib/auth'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import {
  createSupabaseAdminClient,
  getSupabaseEnv,
  isLocalDemoAllowed,
} from '@/lib/supabase-server'
import { detectImageExtensionFromBytes } from '@/lib/validation'

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'طلب غير مصرح به.' }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  const publisher = admin ? null : await getAuthenticatedActivePublisher()
  if (!admin && !publisher) {
    return NextResponse.json(
      { error: 'يرجى تسجيل الدخول بحساب مالك أو وكيل أو مسؤول لرفع الصور.' },
      { status: 401 },
    )
  }

  const ip = getClientIp(request)
  const actorId = admin?.id || publisher?.id || ip
  const rate = await checkRateLimitAsync(
    `upload:${actorId}:${ip}`,
    30,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'تم تجاوز حد رفع الصور مؤقتاً. يرجى الانتظار قليلاً.' },
      { status: 429 },
    )
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'لم يتم إرفاق أي ملف صورة.' },
        { status: 400 },
      )
    }

    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json(
        { error: 'نوع الصورة غير مدعوم. يُسمح فقط بـ JPG و PNG و WEBP.' },
        { status: 400 },
      )
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: 'حجم الصورة يجب أن لا يتجاوز 5 ميغابايت.' },
        { status: 400 },
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = detectImageExtensionFromBytes(buffer)
    if (!ext) {
      return NextResponse.json(
        { error: 'محتوى الملف لا يطابق صيغة صورة صالحة.' },
        { status: 400 },
      )
    }

    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`
    const env = getSupabaseEnv()

    if (env.configured) {
      const supabaseAdmin = createSupabaseAdminClient()
      if (!supabaseAdmin) {
        return NextResponse.json(
          {
            error:
              'تخزين الصور السحابي غير مكتمل الإعداد (يرجى ضبط SUPABASE_SERVICE_ROLE_KEY في الخادم).',
          },
          { status: 503 },
        )
      }

      const folder = admin ? 'properties' : `publishers/${publisher?.id}`
      const storagePath = `${folder}/${fileName}`
      const { error: uploadError } = await supabaseAdmin.storage
        .from('property-images')
        .upload(storagePath, buffer, {
          contentType: file.type,
          upsert: false,
        })

      if (uploadError) {
        return NextResponse.json(
          { error: `تعذر رفع الصورة إلى التخزين السحابي: ${uploadError.message}` },
          { status: 500 },
        )
      }

      const {
        data: { publicUrl },
      } = supabaseAdmin.storage
        .from('property-images')
        .getPublicUrl(storagePath)

      return NextResponse.json({ url: publicUrl, storagePath }, { status: 201 })
    }

    // Serverless production safety: NEVER write to public/uploads/ in production
    if (!isLocalDemoAllowed()) {
      return NextResponse.json(
        {
          error:
            'رفع الصور إلى التخزين المحلي معطل في بيئة الإنتاج. يرجى ربط Supabase Storage.',
        },
        { status: 503 },
      )
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
    await fs.mkdir(uploadsDir, { recursive: true })
    await fs.writeFile(path.join(uploadsDir, fileName), buffer)

    return NextResponse.json(
      { url: `/uploads/${fileName}`, storagePath: `public/uploads/${fileName}` },
      { status: 201 },
    )
  } catch (error) {
    console.error('POST /api/upload failed:', error)
    return NextResponse.json(
      { error: 'حدث خطأ أثناء رفع الصورة.' },
      { status: 500 },
    )
  }
}
