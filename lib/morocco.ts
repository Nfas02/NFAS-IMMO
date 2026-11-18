export const PROPERTY_TYPES = [
  'فلل ومنازل',
  'شقق سكنية',
  'أراضٍ',
  'فلاحي',
  'تجاري',
] as const

export const MOROCCAN_CITIES = [
  'بنسليمان',
  'المنصورية',
  'بوزنيقة',
  'الدار البيضاء',
  'المحمدية',
  'الرباط',
] as const

export const NEIGHBORHOODS_BY_CITY: Record<string, string[]> = {
  بنسليمان: ['وسط المدينة', 'حي الأمل', 'طريق الغابة', 'حي السلام'],
  المنصورية: ['شاطئ المنصورية', 'حي النخيل', 'الإقامات الساحلية', 'عين تكي'],
  بوزنيقة: ['بوزنيقة باي', 'حي الرياض', 'وسط المدينة', 'الشراط'],
  'الدار البيضاء': ['أنفا', 'المعاريف', 'دار بوعزة', 'عين الذئاب'],
  المحمدية: ['المونيكا', 'البارك', 'العالية', 'الشاطئ'],
  الرباط: ['أكدال', 'حي الرياض', 'السويسي', 'حسان'],
}

export const ALL_NEIGHBORHOODS = Array.from(
  new Set(Object.values(NEIGHBORHOODS_BY_CITY).flat()),
)

export function formatMadPrice(price: number): string {
  return `${new Intl.NumberFormat('ar-MA').format(Math.round(price))} د.م.`
}

export function formatPropertyPrice(
  price: number,
  transactionType: 'sale' | 'rent',
): string {
  const formatted = formatMadPrice(price)
  return transactionType === 'rent' ? `${formatted} / الشهر` : formatted
}

export function formatPricePerSqm(
  price: number,
  surfaceArea: number,
  transactionType: 'sale' | 'rent',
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
  const formatted = `${new Intl.NumberFormat('ar-MA').format(perSqm)} د.م. / م²`
  return transactionType === 'rent' ? `${formatted} / الشهر` : formatted
}

export function formatCompareCountArabic(count: number): string {
  if (count === 1) return 'عقار واحد'
  if (count === 2) return 'عقارين'
  if (count >= 3 && count <= 10) return `${count} عقارات`
  return `${count} عقار`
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
}): string {
  const txLabel = params.transactionType === 'rent' ? 'للكراء' : 'للبيع'
  const loc = params.neighborhood
    ? `${params.city} - ${params.neighborhood}`
    : params.city
  const lines = [
    'السلام عليكم، أتواصل معكم من منصة NFAS IMMO بخصوص العقار التالي:',
    `• العقار: ${params.title}`,
    `• المعاملة: ${txLabel}`,
    `• الموقع: ${loc}`,
    `• السعر: ${formatPropertyPrice(params.price, params.transactionType)}`,
  ]
  if (params.url) {
    lines.push(`• الرابط: ${params.url}`)
  }
  return lines.join('\n')
}
