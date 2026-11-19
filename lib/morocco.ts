import type { Locale } from './types'

export const PROPERTY_TYPES = [
  'فلل ومنازل',
  'شقق سكنية',
  'أراضٍ',
  'فلاحي',
  'تجاري',
] as const

/** @deprecated Use dynamic locations from /api/catalog and getFilteredCities() */
export const MOROCCAN_CITIES = [
  'بنسليمان',
  'المنصورية',
  'بوزنيقة',
  'الدار البيضاء',
  'المحمدية',
  'الرباط',
] as const

/** @deprecated Use dynamic locations from /api/catalog and getFilteredNeighborhoods() */
export const NEIGHBORHOODS_BY_CITY: Record<string, string[]> = {
  بنسليمان: ['وسط المدينة', 'حي الأمل', 'طريق الغابة', 'حي السلام'],
  المنصورية: ['شاطئ المنصورية', 'حي النخيل', 'الإقامات الساحلية', 'عين تكي'],
  بوزنيقة: ['بوزنيقة باي', 'حي الرياض', 'وسط المدينة', 'الشراط'],
  'الدار البيضاء': ['أنفا', 'المعاريف', 'دار بوعزة', 'عين الذئاب'],
  المحمدية: ['المونيكا', 'البارك', 'العالية', 'الشاطئ'],
  الرباط: ['أكدال', 'حي الرياض', 'السويسي', 'حسان'],
}

/** @deprecated Use dynamic locations from /api/catalog */
export const ALL_NEIGHBORHOODS = Array.from(
  new Set(Object.values(NEIGHBORHOODS_BY_CITY).flat()),
)

function getCurrencySuffix(locale: Locale = 'ar'): string {
  if (locale === 'fr') return 'MAD'
  if (locale === 'en') return 'MAD'
  return 'د.م.'
}

function getNumberLocale(locale: Locale = 'ar'): string {
  if (locale === 'fr') return 'fr-MA'
  if (locale === 'en') return 'en-US'
  return 'ar-MA'
}

export function formatMadPrice(price: number, locale: Locale = 'ar'): string {
  const num = new Intl.NumberFormat(getNumberLocale(locale)).format(Math.round(price))
  return `${num} ${getCurrencySuffix(locale)}`
}

export function formatPropertyPrice(
  price: number,
  transactionType: 'sale' | 'rent',
  locale: Locale = 'ar',
): string {
  const formatted = formatMadPrice(price, locale)
  if (transactionType !== 'rent') return formatted
  const perMonth =
    locale === 'fr' ? '/ mois' : locale === 'en' ? '/ month' : '/ الشهر'
  return `${formatted} ${perMonth}`
}

export function formatPricePerSqm(
  price: number,
  surfaceArea: number,
  transactionType: 'sale' | 'rent',
  locale: Locale = 'ar',
): string | null {
  if (
    !Number.isFinite(price) ||
    !Number.isFinite(surfaceArea) ||
    price <= 0 ||
    surfaceArea <= 0
  ) {
    return null
  }
  const perSqm = Math.round(price / surfaceArea)
  if (!Number.isFinite(perSqm) || perSqm <= 0) {
    return null
  }
  const num = new Intl.NumberFormat(getNumberLocale(locale)).format(perSqm)
  const unit =
    locale === 'fr'
      ? 'MAD / m²'
      : locale === 'en'
        ? 'MAD / m²'
        : 'د.م. / م²'
  const formatted = `${num} ${unit}`
  if (transactionType !== 'rent') return formatted
  const perMonth =
    locale === 'fr' ? '/ mois' : locale === 'en' ? '/ month' : '/ الشهر'
  return `${formatted} ${perMonth}`
}

export function formatCompareCountArabic(count: number): string {
  if (count === 1) return 'عقار واحد'
  if (count === 2) return 'عقارين'
  if (count >= 3 && count <= 10) return `${count} عقارات`
  return `${count} عقار`
}

export function formatCompareCount(count: number, locale: Locale = 'ar'): string {
  if (locale === 'ar') return formatCompareCountArabic(count)
  if (locale === 'fr') {
    return count === 1 ? '1 bien' : `${count} biens`
  }
  return count === 1 ? '1 property' : `${count} properties`
}

export function normalizeWhatsappNumber(phoneOrWhatsapp: string): string {
  const digits = phoneOrWhatsapp.replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.startsWith('0') && digits.length === 10) {
    return `212${digits.slice(1)}`
  }
  return digits
}

export function buildWhatsappUrl(
  whatsappNumber: string,
  message: string,
): string {
  const normalized = normalizeWhatsappNumber(whatsappNumber)
  if (!normalized) return '#contact'
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
}

export function buildPropertyWhatsappMessage(params: {
  title: string
  city: string
  neighborhood?: string
  price: number
  transactionType: 'sale' | 'rent'
  url?: string
  locale?: Locale
}): string {
  const locale = params.locale || 'ar'
  const loc = params.neighborhood
    ? `${params.city} - ${params.neighborhood}`
    : params.city

  if (locale === 'fr') {
    const txLabel = params.transactionType === 'rent' ? 'Location' : 'Vente'
    const lines = [
      'Bonjour, je vous contacte depuis la plateforme NFAS IMMO au sujet du bien suivant :',
      `• Bien : ${params.title}`,
      `• Transaction : ${txLabel}`,
      `• Localisation : ${loc}`,
      `• Prix : ${formatPropertyPrice(params.price, params.transactionType, 'fr')}`,
    ]
    if (params.url) {
      lines.push(`• Lien : ${params.url}`)
    }
    return lines.join('\n')
  }

  if (locale === 'en') {
    const txLabel = params.transactionType === 'rent' ? 'For Rent' : 'For Sale'
    const lines = [
      'Hello, I am contacting you from NFAS IMMO regarding the following property:',
      `• Property: ${params.title}`,
      `• Transaction: ${txLabel}`,
      `• Location: ${loc}`,
      `• Price: ${formatPropertyPrice(params.price, params.transactionType, 'en')}`,
    ]
    if (params.url) {
      lines.push(`• Link: ${params.url}`)
    }
    return lines.join('\n')
  }

  const txLabel = params.transactionType === 'rent' ? 'للكراء' : 'للبيع'
  const lines = [
    'السلام عليكم، أتواصل معكم من منصة NFAS IMMO بخصوص العقار التالي:',
    `• العقار: ${params.title}`,
    `• المعاملة: ${txLabel}`,
    `• الموقع: ${loc}`,
    `• السعر: ${formatPropertyPrice(params.price, params.transactionType, 'ar')}`,
  ]
  if (params.url) {
    lines.push(`• الرابط: ${params.url}`)
  }
  return lines.join('\n')
}
