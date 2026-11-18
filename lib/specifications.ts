import type {
  FurnishedStatus,
  LegalTenure,
  PropertySpecifications,
} from './types'

const VALID_FURNISHED: readonly FurnishedStatus[] = [
  'furnished',
  'semi_furnished',
  'unfurnished',
] as const

const VALID_LEGAL_TENURE: readonly LegalTenure[] = [
  'titre_foncier',
  'requisition',
  'melkia',
  'habous',
  'collective',
  'other',
] as const

export const FURNISHED_LABELS_AR: Record<FurnishedStatus, string> = {
  furnished: 'مفروش بالكامل',
  semi_furnished: 'مفروش جزئياً',
  unfurnished: 'غير مفروش',
}

export const LEGAL_TENURE_LABELS_AR: Record<LegalTenure, string> = {
  titre_foncier: 'محفظ (رسم عقاري)',
  requisition: 'في طور التحفيظ (مطلب)',
  melkia: 'ملكية عدلية',
  habous: 'أحباس',
  collective: 'أراضي سلالية / جماعية',
  other: 'وضعية أخرى',
}

const BOOLEAN_SPEC_KEYS = [
  'elevator',
  'parking',
  'garden',
  'pool',
  'agricultural_irrigation',
  'well_available',
  'electricity',
  'three_phase_power',
] as const

const INT_SPEC_LIMITS: Record<
  'bedrooms' | 'bathrooms' | 'floor' | 'building_floors',
  { min: number; max: number; label: string }
> = {
  bedrooms: { min: 0, max: 100, label: 'عدد الغرف' },
  bathrooms: { min: 0, max: 100, label: 'عدد الحمامات' },
  floor: { min: -5, max: 120, label: 'الطابق' },
  building_floors: { min: 1, max: 150, label: 'عدد طوابق العمارة' },
}

const NUMBER_SPEC_LIMITS: Record<
  'frontage_meters' | 'ceiling_height_meters',
  { min: number; max: number; label: string }
> = {
  frontage_meters: { min: 0, max: 5000, label: 'طول الواجهة (م)' },
  ceiling_height_meters: { min: 0, max: 50, label: 'ارتفاع السقف (م)' },
}

export function validatePropertySpecifications(
  raw: unknown,
): { data?: PropertySpecifications; error?: string } {
  if (raw === undefined || raw === null) {
    return { data: {} }
  }

  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'المواصفات التفصيلية يجب أن تكون كائناً منظماً.' }
  }

  const input = raw as Record<string, unknown>
  const result: PropertySpecifications = {}

  for (const [key, limits] of Object.entries(INT_SPEC_LIMITS) as Array<
    [keyof typeof INT_SPEC_LIMITS, { min: number; max: number; label: string }]
  >) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    const num = Number(val)
    if (!Number.isInteger(num) || num < limits.min || num > limits.max) {
      return {
        error: `قيمة "${limits.label}" غير صالحة (المسموح بين ${limits.min} و ${limits.max}).`,
      }
    }
    result[key] = num
  }

  for (const [key, limits] of Object.entries(NUMBER_SPEC_LIMITS) as Array<
    [keyof typeof NUMBER_SPEC_LIMITS, { min: number; max: number; label: string }]
  >) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    const num = Number(val)
    if (!Number.isFinite(num) || num < limits.min || num > limits.max) {
      return {
        error: `قيمة "${limits.label}" غير صالحة.`,
      }
    }
    result[key] = Number(num.toFixed(2))
  }

  for (const key of BOOLEAN_SPEC_KEYS) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    if (typeof val !== 'boolean') {
      return { error: `قيمة الخاصية "${key}" يجب أن تكون نعم/لا (boolean).` }
    }
    result[key] = val
  }

  if (
    input.furnished_status !== undefined &&
    input.furnished_status !== null &&
    input.furnished_status !== ''
  ) {
    const furnished = String(input.furnished_status).trim() as FurnishedStatus
    if (!VALID_FURNISHED.includes(furnished)) {
      return { error: 'حالة التأثيث غير صالحة.' }
    }
    result.furnished_status = furnished
  }

  if (
    input.legal_tenure !== undefined &&
    input.legal_tenure !== null &&
    input.legal_tenure !== ''
  ) {
    const tenure = String(input.legal_tenure).trim() as LegalTenure
    if (!VALID_LEGAL_TENURE.includes(tenure)) {
      return { error: 'الوضعية القانونية للعقار غير صالحة.' }
    }
    result.legal_tenure = tenure
  }

  return { data: result }
}
