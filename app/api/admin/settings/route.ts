import { revalidatePath } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { getApiMessages } from '@/lib/api-messages'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  DatabaseSchemaMigrationError,
  updateSiteSettingsAdmin,
} from '@/lib/repository'
import { verifySameOrigin } from '@/lib/security'
import { isSafeLinkHref, isSafeMediaUrl } from '@/lib/site-content'
import { DatabaseConfigurationError } from '@/lib/supabase-server'
import {
  isValidEmail,
  sanitizeSiteSettingsTranslations,
  sanitizeText,
} from '@/lib/validation'

function findInvalidSiteConfigError(
  rawTranslations: unknown,
  locale: string,
): string | null {
  if (!rawTranslations || typeof rawTranslations !== 'object' || Array.isArray(rawTranslations)) {
    return null
  }
  const siteConfig = (rawTranslations as Record<string, unknown>).site_config
  if (!siteConfig || typeof siteConfig !== 'object' || Array.isArray(siteConfig)) {
    return null
  }
  const cfg = siteConfig as Record<string, unknown>

  const badUrlMsg =
    locale === 'fr'
      ? 'URL d’image invalide. Utilisez https://... ou un fichier téléversé.'
      : locale === 'en'
        ? 'Invalid image URL. Use https://... or an uploaded file path.'
        : 'رابط الصورة غير صالح. استعمل رابط https://... أو ارفع صورة مباشرة.'

  if (typeof cfg.logo_url === 'string' && cfg.logo_url.trim() && !isSafeMediaUrl(cfg.logo_url)) {
    return badUrlMsg
  }

  if (cfg.media && typeof cfg.media === 'object' && !Array.isArray(cfg.media)) {
    const media = cfg.media as Record<string, unknown>
    for (const slot of ['hero', 'about', 'default_property']) {
      const asset = media[slot]
      if (asset && typeof asset === 'object' && !Array.isArray(asset)) {
        const url = (asset as Record<string, unknown>).url
        if (typeof url === 'string' && url.trim() && !isSafeMediaUrl(url)) {
          return badUrlMsg
        }
      }
    }
  }

  if (Array.isArray(cfg.footer_property_links)) {
    for (const item of cfg.footer_property_links) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue
      const obj = item as Record<string, unknown>
      const href = typeof obj.href === 'string' ? obj.href.trim() : ''
      if (href && !isSafeLinkHref(href)) {
        return locale === 'fr'
          ? 'Un lien du pied de page est invalide. Utilisez un chemin commençant par / ou https://...'
          : locale === 'en'
            ? 'A footer link URL is invalid. Use a path starting with / or https://...'
            : 'أحد روابط التذييل غير صالح. استعمل مساراً يبدأ بـ / أو رابط https://...'
      }
      const hasAnyLabel =
        Boolean(sanitizeText(obj.label_ar, 80)) ||
        Boolean(sanitizeText(obj.label_fr, 80)) ||
        Boolean(sanitizeText(obj.label_en, 80))
      if (!hasAnyLabel) {
        return locale === 'fr'
          ? 'Chaque lien du pied de page doit avoir au moins un libellé.'
          : locale === 'en'
            ? 'Each footer link must have at least one label.'
            : 'يجب أن يحتوي كل رابط في التذييل على اسم واحد على الأقل.'
      }
    }
  }

  return null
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
    const email = sanitizeText(body.email, 160)
    if (email && !isValidEmail(email)) {
      return NextResponse.json(
        { error: msg.settingsInvalidEmail },
        { status: 400 },
      )
    }

    const configValidationError = findInvalidSiteConfigError(body.translations, locale)
    if (configValidationError) {
      return NextResponse.json(
        { error: configValidationError },
        { status: 400 },
      )
    }

    const settings = await updateSiteSettingsAdmin({
      agency_name: sanitizeText(body.agency_name, 100) || 'NFAS IMMO',
      phone: sanitizeText(body.phone, 40),
      whatsapp: sanitizeText(body.whatsapp, 40),
      email,
      address: sanitizeText(body.address, 200),
      hero_title: sanitizeText(body.hero_title, 200),
      hero_subtitle: sanitizeText(body.hero_subtitle, 400),
      seo_title: sanitizeText(body.seo_title, 140),
      seo_description: sanitizeText(body.seo_description, 320),
      translations: sanitizeSiteSettingsTranslations(body.translations),
    })

    revalidatePath('/', 'layout')

    return NextResponse.json(
      {
        settings,
        message: msg.settingsSaved,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (error instanceof DatabaseSchemaMigrationError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      )
    }
    if (error instanceof DatabaseConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error('PATCH /api/admin/settings failed:', error)
    return NextResponse.json({ error: msg.settingsSaveFailed }, { status: 500 })
  }
}
