import type {
  FooterPropertyLink,
  Locale,
  PropertyTypeOption,
  SiteConfig,
  SiteMediaAsset,
  SiteSettings,
  SiteTextOverrides,
} from './types'

export const DEFAULT_HERO_IMAGE = '/images/hero-villa.jpg'
export const DEFAULT_ABOUT_IMAGE = '/images/about-interior.jpg'
export const DEFAULT_PROPERTY_IMAGE = '/images/villa-benslimane.jpg'

/**
 * Default footer property links: strictly "أراضي" (land) and "منازل" (houses)
 * until the admin explicitly adds, edits, or removes links in Settings.
 */
export const DEFAULT_FOOTER_PROPERTY_LINKS: FooterPropertyLink[] = [
  {
    id: 'default-land',
    label_ar: 'أراضي',
    label_fr: 'Terrains',
    label_en: 'Land',
    type_code: 'buildable_land',
    href: '/properties?type=buildable_land',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'default-houses',
    label_ar: 'منازل',
    label_fr: 'Maisons',
    label_en: 'Houses',
    type_code: 'house',
    href: '/properties?type=house',
    is_active: true,
    sort_order: 2,
  },
]

export function getSiteConfig(settings: SiteSettings | null | undefined): SiteConfig {
  return settings?.translations?.site_config || {}
}

export function isSafeMediaUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..') && !trimmed.includes('\\')
  }
  return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)
}

export function isSafeLinkHref(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/') && !trimmed.startsWith('//') && !trimmed.startsWith('/\\')) {
    return !/[\u0000-\u001F\u007F]/.test(trimmed)
  }
  return /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(trimmed)
}

export function getResolvedLogo(settings: SiteSettings | null | undefined): {
  url: string
  alt: string
} {
  const cfg = getSiteConfig(settings)
  const url = isSafeMediaUrl(cfg.logo_url) ? cfg.logo_url!.trim() : ''
  const alt = cfg.logo_alt?.trim() || settings?.agency_name || 'NFAS IMMO'
  return { url, alt }
}

export function getResolvedMedia(
  settings: SiteSettings | null | undefined,
  slot: 'hero' | 'about' | 'default_property',
  locale: Locale,
  fallbackAlt: string,
): {
  url: string
  alt: string
  caption: string
} {
  const cfg = getSiteConfig(settings)
  const defaultUrl =
    slot === 'hero'
      ? DEFAULT_HERO_IMAGE
      : slot === 'about'
        ? DEFAULT_ABOUT_IMAGE
        : DEFAULT_PROPERTY_IMAGE
  const asset: SiteMediaAsset | undefined = cfg.media?.[slot]
  const url = isSafeMediaUrl(asset?.url) ? asset!.url.trim() : defaultUrl

  const alt =
    (locale === 'fr'
      ? asset?.alt_fr
      : locale === 'en'
        ? asset?.alt_en
        : asset?.alt_ar
    )?.trim() ||
    asset?.alt_ar?.trim() ||
    fallbackAlt

  const caption =
    (locale === 'fr'
      ? asset?.caption_fr
      : locale === 'en'
        ? asset?.caption_en
        : asset?.caption_ar
    )?.trim() ||
    (locale === 'ar' ? asset?.caption_ar?.trim() || '' : '')

  return { url, alt, caption }
}

export function getResolvedFooterPropertyLinks(
  settings: SiteSettings | null | undefined,
): FooterPropertyLink[] {
  const cfg = getSiteConfig(settings)
  const list =
    cfg.footer_links_customized && Array.isArray(cfg.footer_property_links)
      ? cfg.footer_property_links
      : Array.isArray(cfg.footer_property_links) && cfg.footer_property_links.length > 0
        ? cfg.footer_property_links
        : DEFAULT_FOOTER_PROPERTY_LINKS

  return [...list]
    .filter((item) => item.is_active)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
}

export function getFooterLinkLabel(
  link: FooterPropertyLink,
  locale: Locale,
): string {
  if (locale === 'fr') return link.label_fr?.trim() || link.label_en?.trim() || link.label_ar
  if (locale === 'en') return link.label_en?.trim() || link.label_fr?.trim() || link.label_ar
  return link.label_ar || link.label_fr || link.label_en || ''
}

export function getFooterLinkHref(link: FooterPropertyLink): string {
  if (link.href && isSafeLinkHref(link.href)) {
    return link.href.trim()
  }
  if (link.type_code && /^[a-z0-9_]{2,64}$/i.test(link.type_code)) {
    return `/properties?type=${encodeURIComponent(link.type_code)}`
  }
  return '/properties'
}

export function getVisiblePropertyTypes(
  allTypes: PropertyTypeOption[],
  settings: SiteSettings | null | undefined,
): PropertyTypeOption[] {
  const cfg = getSiteConfig(settings)
  const codes = cfg.visible_property_type_codes
  if (!Array.isArray(codes) || codes.length === 0) {
    return allTypes
  }
  const allowed = new Set(codes)
  const filtered = allTypes.filter((pt) => allowed.has(pt.code))
  return filtered.length > 0 ? filtered : allTypes
}

export function getTextOverride(
  settings: SiteSettings | null | undefined,
  locale: Locale,
  key: keyof SiteTextOverrides,
  fallback: string,
): string {
  const cfg = getSiteConfig(settings)
  const val = cfg.content?.[locale]?.[key]?.trim()
  if (val) return val
  return fallback
}
