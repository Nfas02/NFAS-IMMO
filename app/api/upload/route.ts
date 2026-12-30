import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import {
  getAuthenticatedActivePublisher,
  getAuthenticatedAdmin,
} from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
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
  const msg = getApiMessages(getApiRequestLocale(request))
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: msg.forbidden }, { status: 403 })
  }

  const admin = await getAuthenticatedAdmin()
  const publisher = admin ? null : await getAuthenticatedActivePublisher()
  if (!admin && !publisher) {
    return NextResponse.json({ error: msg.uploadAuthRequired }, { status: 401 })
  }

  const ip = getClientIp(request)
  const actorId = admin?.id || publisher?.id || ip
  const rate = await checkRateLimitAsync(
    `upload:${actorId}:${ip}`,
    30,
    5 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json({ error: msg.uploadRateLimit }, { status: 429 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json({ error: msg.uploadMissingFile }, { status: 400 })
    }

    if (!ALLOWED_MIMES.has(file.type)) {
      return NextResponse.json({ error: msg.uploadInvalidMime }, { status: 400 })
    }

    if (file.size <= 0 || file.size > MAX_BYTES) {
      return NextResponse.json({ error: msg.uploadTooLarge }, { status: 400 })
    }

    const buffer = Buffer.from(await file.arrayBuffer())
    const ext = detectImageExtensionFromBytes(buffer)
    if (!ext) {
      return NextResponse.json(
        { error: msg.uploadInvalidBytes },
        { status: 400 },
      )
    }

    const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`
    const env = getSupabaseEnv()

    if (env.configured) {
      const supabaseAdmin = createSupabaseAdminClient()
      if (!supabaseAdmin) {
        return NextResponse.json(
          { error: msg.uploadCloudMissingKey },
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
          { error: msg.uploadCloudFailed(uploadError.message) },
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

    if (!isLocalDemoAllowed()) {
      return NextResponse.json({ error: msg.uploadProdDisabled }, { status: 503 })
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
    return NextResponse.json({ error: msg.uploadFailed }, { status: 500 })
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
    const body = (await request.json()) as { url?: unknown }
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : ''
    if (!rawUrl) {
      return NextResponse.json({ deleted: false }, { status: 400 })
    }

    const env = getSupabaseEnv()
    if (env.configured && rawUrl.startsWith('https://')) {
      const marker = '/storage/v1/object/public/property-images/'
      const idx = rawUrl.indexOf(marker)
      if (idx !== -1) {
        const storagePath = decodeURIComponent(rawUrl.slice(idx + marker.length)).split('?')[0]
        if (
          storagePath &&
          !storagePath.includes('..') &&
          !storagePath.includes('\\') &&
          (storagePath.startsWith('properties/') || storagePath.startsWith('branding/'))
        ) {
          const supabaseAdmin = createSupabaseAdminClient()
          if (supabaseAdmin) {
            await supabaseAdmin.storage.from('property-images').remove([storagePath])
          }
        }
      }
      return NextResponse.json({ deleted: true })
    }

    if (rawUrl.startsWith('/uploads/')) {
      if (!isLocalDemoAllowed()) {
        return NextResponse.json({ error: msg.uploadProdDisabled }, { status: 503 })
      }
      const fileName = path.basename(rawUrl)
      if (/^[a-zA-Z0-9._-]+$/.test(fileName)) {
        const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads')
        const target = path.resolve(uploadsDir, fileName)
        if (target.startsWith(uploadsDir + path.sep)) {
          await fs.unlink(target).catch(() => undefined)
        }
      }
      return NextResponse.json({ deleted: true })
    }

    return NextResponse.json({ deleted: false })
  } catch (error) {
    console.error('DELETE /api/upload failed:', error)
    return NextResponse.json({ deleted: false }, { status: 500 })
  }
}

