import type {
  FurnishedStatus,
  LegalTenure,
  Locale,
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

export const FURNISHED_LABELS_FR: Record<FurnishedStatus, string> = {
  furnished: 'Entièrement meublé',
  semi_furnished: 'Semi-meublé',
  unfurnished: 'Non meublé',
}

export const FURNISHED_LABELS_EN: Record<FurnishedStatus, string> = {
  furnished: 'Fully Furnished',
  semi_furnished: 'Semi-Furnished',
  unfurnished: 'Unfurnished',
}

export function getFurnishedLabels(locale: Locale = 'ar'): Record<FurnishedStatus, string> {
  if (locale === 'fr') return FURNISHED_LABELS_FR
  if (locale === 'en') return FURNISHED_LABELS_EN
  return FURNISHED_LABELS_AR
}

export const LEGAL_TENURE_LABELS_AR: Record<LegalTenure, string> = {
  titre_foncier: 'محفظ (رسم عقاري)',
  requisition: 'في طور التحفيظ (مطلب)',
  melkia: 'ملكية عدلية',
  habous: 'أحباس',
  collective: 'أراضي سلالية / جماعية',
  other: 'وضعية أخرى',
}

export const LEGAL_TENURE_LABELS_FR: Record<LegalTenure, string> = {
  titre_foncier: 'Titre foncier',
  requisition: 'En cours d’immatriculation (Réquisition)',
  melkia: 'Melkia',
  habous: 'Habous',
  collective: 'Terre collective / Soulaliya',
  other: 'Autre statut',
}

export const LEGAL_TENURE_LABELS_EN: Record<LegalTenure, string> = {
  titre_foncier: 'Land Title (Titre Foncier)',
  requisition: 'Pending Registration (Requisition)',
  melkia: 'Adoul Deed (Melkia)',
  habous: 'Habous Endowment',
  collective: 'Collective Land',
  other: 'Other Legal Status',
}

export function getLegalTenureLabels(locale: Locale = 'ar'): Record<LegalTenure, string> {
  if (locale === 'fr') return LEGAL_TENURE_LABELS_FR
  if (locale === 'en') return LEGAL_TENURE_LABELS_EN
  return LEGAL_TENURE_LABELS_AR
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
  { min: number; max: number; labels: Record<Locale, string> }
> = {
  bedrooms: {
    min: 0,
    max: 100,
    labels: { ar: 'عدد الغرف', fr: 'Chambres', en: 'Bedrooms' },
  },
  bathrooms: {
    min: 0,
    max: 100,
    labels: { ar: 'عدد الحمامات', fr: 'Salles de bain', en: 'Bathrooms' },
  },
  floor: {
    min: -5,
    max: 120,
    labels: { ar: 'الطابق', fr: 'Étage', en: 'Floor' },
  },
  building_floors: {
    min: 1,
    max: 150,
    labels: {
      ar: 'عدد طوابق العمارة',
      fr: "Étages de l'immeuble",
      en: 'Building floors',
    },
  },
}

const NUMBER_SPEC_LIMITS: Record<
  'frontage_meters' | 'ceiling_height_meters',
  { min: number; max: number; labels: Record<Locale, string> }
> = {
  frontage_meters: {
    min: 0,
    max: 5000,
    labels: {
      ar: 'طول الواجهة (م)',
      fr: 'Longueur de façade (m)',
      en: 'Frontage (m)',
    },
  },
  ceiling_height_meters: {
    min: 0,
    max: 50,
    labels: {
      ar: 'ارتفاع السقف (م)',
      fr: 'Hauteur sous plafond (m)',
      en: 'Ceiling height (m)',
    },
  },
}

export function validatePropertySpecifications(
  raw: unknown,
  locale: Locale = 'ar',
): { data?: PropertySpecifications; error?: string } {
  if (raw === undefined || raw === null) {
    return { data: {} }
  }

  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      error:
        locale === 'fr'
          ? 'Les caractéristiques détaillées doivent être structurées sous forme d’objet.'
          : locale === 'en'
            ? 'Detailed specifications must be a structured object.'
            : 'المواصفات التفصيلية يجب أن تكون كائناً منظماً.',
    }
  }

  const input = raw as Record<string, unknown>
  const result: PropertySpecifications = {}

  for (const [key, limits] of Object.entries(INT_SPEC_LIMITS) as Array<
    [
      keyof typeof INT_SPEC_LIMITS,
      { min: number; max: number; labels: Record<Locale, string> },
    ]
  >) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    const num = Number(val)
    if (!Number.isInteger(num) || num < limits.min || num > limits.max) {
      const label = limits.labels[locale]
      return {
        error:
          locale === 'fr'
            ? `Valeur invalide pour "${label}" (autorisée entre ${limits.min} et ${limits.max}).`
            : locale === 'en'
              ? `Invalid value for "${label}" (allowed between ${limits.min} and ${limits.max}).`
              : `قيمة "${label}" غير صالحة (المسموح بين ${limits.min} و ${limits.max}).`,
      }
    }
    result[key] = num
  }

  for (const [key, limits] of Object.entries(NUMBER_SPEC_LIMITS) as Array<
    [
      keyof typeof NUMBER_SPEC_LIMITS,
      { min: number; max: number; labels: Record<Locale, string> },
    ]
  >) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    const num = Number(val)
    if (!Number.isFinite(num) || num < limits.min || num > limits.max) {
      const label = limits.labels[locale]
      return {
        error:
          locale === 'fr'
            ? `Valeur invalide pour "${label}".`
            : locale === 'en'
              ? `Invalid value for "${label}".`
              : `قيمة "${label}" غير صالحة.`,
      }
    }
    result[key] = Number(num.toFixed(2))
  }

  for (const key of BOOLEAN_SPEC_KEYS) {
    const val = input[key]
    if (val === undefined || val === null || val === '') continue
    if (typeof val !== 'boolean') {
      return {
        error:
          locale === 'fr'
            ? `La valeur de "${key}" doit être booléenne.`
            : locale === 'en'
              ? `Value for "${key}" must be a boolean.`
              : `قيمة الخاصية "${key}" يجب أن تكون نعم/لا (boolean).`,
      }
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
      return {
        error:
          locale === 'fr'
            ? "Statut d'ameublement invalide."
            : locale === 'en'
              ? 'Invalid furnished status.'
              : 'حالة التأثيث غير صالحة.',
      }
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
      return {
        error:
          locale === 'fr'
            ? 'Situation juridique du bien invalide.'
            : locale === 'en'
              ? 'Invalid legal tenure status.'
              : 'الوضعية القانونية للعقار غير صالحة.',
      }
    }
    result.legal_tenure = tenure
  }

  return { data: result }
}
