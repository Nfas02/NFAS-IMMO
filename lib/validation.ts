import { DEFAULT_LOCATIONS, canonicalizePropertyLocation } from './catalog-defaults'
import { validatePropertySpecifications } from './specifications'
import {
  isSafeLinkHref,
  isSafeMediaUrl,
} from './site-content'
import type {
  FooterPropertyLink,
  InquiryType,
  Locale,
  LocationNode,
  LocationType,
  LocationVisibility,
  Property,
  PropertyStatus,
  PropertyTranslations,
  SiteConfig,
  SiteMediaAsset,
  SiteMediaConfig,
  SiteSettingsTranslations,
  SiteTextOverrides,
  TransactionType,
} from './types'

export function sanitizeText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return ''
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeStringArray(input: unknown, maxItems = 20): string[] {
  if (!Array.isArray(input)) return []
  const cleaned = input
    .map((item) => sanitizeText(item, 160))
    .filter(Boolean)
  return Array.from(new Set(cleaned)).slice(0, maxItems)
}

export function sanitizePropertyTranslations(
  input: unknown,
): PropertyTranslations {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {}
  }
  const raw = input as Record<string, unknown>
  const out: PropertyTranslations = {}

  for (const lang of ['fr', 'en'] as const) {
    const entry = raw[lang]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const obj = entry as Record<string, unknown>
    const title = sanitizeText(obj.title, 180)
    const description = sanitizeText(obj.description, 4000)
    const address = sanitizeText(obj.address, 220)
    const features = Array.isArray(obj.features)
      ? sanitizeStringArray(obj.features, 24)
      : undefined
    const amenities = Array.isArray(obj.amenities)
      ? sanitizeStringArray(obj.amenities, 24)
      : undefined

    if (
      title ||
      description ||
      address ||
      (features && features.length > 0) ||
      (amenities && amenities.length > 0)
    ) {
      out[lang] = {
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
        ...(address ? { address } : {}),
        ...(features ? { features } : {}),
        ...(amenities ? { amenities } : {}),
      }
    }
  }

  return out
}

const SITE_TEXT_OVERRIDE_KEYS: Array<keyof SiteTextOverrides> = [
  'hero_regions_line',
  'hero_discover_cta',
  'hero_contact_cta',
  'featured_eyebrow',
  'featured_title',
  'featured_view_all',
  'about_eyebrow',
  'about_title',
  'about_body',
  'owner_eyebrow',
  'owner_title',
  'owner_subtitle',
  'contact_eyebrow',
  'contact_title',
  'contact_subtitle',
  'footer_description',
  'footer_property_heading',
]

function sanitizeMediaAsset(input: unknown): SiteMediaAsset | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined
  const obj = input as Record<string, unknown>
  const rawUrl = typeof obj.url === 'string' ? obj.url.trim() : ''
  const url = isSafeMediaUrl(rawUrl) ? rawUrl.slice(0, 600) : ''
  const alt_ar = sanitizeText(obj.alt_ar, 180)
  const alt_fr = sanitizeText(obj.alt_fr, 180)
  const alt_en = sanitizeText(obj.alt_en, 180)
  const caption_ar = sanitizeText(obj.caption_ar, 260)
  const caption_fr = sanitizeText(obj.caption_fr, 260)
  const caption_en = sanitizeText(obj.caption_en, 260)

  if (!url && !alt_ar && !alt_fr && !alt_en && !caption_ar && !caption_fr && !caption_en) {
    return undefined
  }
  return {
    url,
    ...(alt_ar ? { alt_ar } : {}),
    ...(alt_fr ? { alt_fr } : {}),
    ...(alt_en ? { alt_en } : {}),
    ...(caption_ar ? { caption_ar } : {}),
    ...(caption_fr ? { caption_fr } : {}),
    ...(caption_en ? { caption_en } : {}),
  }
}

export function sanitizeSiteConfig(input: unknown): SiteConfig | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined
  const raw = input as Record<string, unknown>
  const out: SiteConfig = {}

  if (typeof raw.logo_url === 'string') {
    const trimmed = raw.logo_url.trim()
    out.logo_url = trimmed && isSafeMediaUrl(trimmed) ? trimmed.slice(0, 600) : ''
  }
  if (typeof raw.logo_alt === 'string') {
    const alt = sanitizeText(raw.logo_alt, 140)
    if (alt) out.logo_alt = alt
  }

  if (raw.media && typeof raw.media === 'object' && !Array.isArray(raw.media)) {
    const rawMedia = raw.media as Record<string, unknown>
    const media: SiteMediaConfig = {}
    const hero = sanitizeMediaAsset(rawMedia.hero)
    const about = sanitizeMediaAsset(rawMedia.about)
    const defaultProp = sanitizeMediaAsset(rawMedia.default_property)
    if (hero) media.hero = hero
    if (about) media.about = about
    if (defaultProp) media.default_property = defaultProp
    if (Object.keys(media).length > 0) {
      out.media = media
    }
  }

  if (typeof raw.footer_links_customized === 'boolean') {
    out.footer_links_customized = raw.footer_links_customized
  }

  if (Array.isArray(raw.footer_property_links)) {
    const links: FooterPropertyLink[] = []
    for (let i = 0; i < raw.footer_property_links.length && links.length < 24; i++) {
      const entry = raw.footer_property_links[i]
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
      const obj = entry as Record<string, unknown>
      const label_ar = sanitizeText(obj.label_ar, 80)
      const label_fr = sanitizeText(obj.label_fr, 80)
      const label_en = sanitizeText(obj.label_en, 80)
      if (!label_ar && !label_fr && !label_en) continue
      const rawId = sanitizeText(obj.id, 64).replace(/[^a-zA-Z0-9_-]/g, '')
      const typeCodeRaw = sanitizeText(obj.type_code, 64).toLowerCase()
      const type_code = /^[a-z0-9_]{2,64}$/.test(typeCodeRaw) ? typeCodeRaw : undefined
      const rawHref = typeof obj.href === 'string' ? obj.href.trim() : ''
      const href = rawHref && isSafeLinkHref(rawHref) ? rawHref.slice(0, 300) : undefined
      const sortOrderNum = Number(obj.sort_order)
      const sort_order =
        Number.isInteger(sortOrderNum) && sortOrderNum >= 0 && sortOrderNum <= 9999
          ? sortOrderNum
          : i + 1

      links.push({
        id: rawId || `footer-link-${i + 1}`,
        label_ar: label_ar || label_fr || label_en,
        ...(label_fr ? { label_fr } : {}),
        ...(label_en ? { label_en } : {}),
        ...(type_code ? { type_code } : {}),
        ...(href ? { href } : {}),
        is_active: obj.is_active !== false,
        sort_order,
      })
    }
    out.footer_property_links = links
  }

  if (raw.visible_property_type_codes === null) {
    out.visible_property_type_codes = null
  } else if (Array.isArray(raw.visible_property_type_codes)) {
    const codes = Array.from(
      new Set(
        raw.visible_property_type_codes
          .map((c) => sanitizeText(c, 64).toLowerCase())
          .filter((c) => /^[a-z0-9_]{2,64}$/.test(c)),
      ),
    ).slice(0, 60)
    out.visible_property_type_codes = codes.length > 0 ? codes : null
  }

  if (raw.content && typeof raw.content === 'object' && !Array.isArray(raw.content)) {
    const rawContent = raw.content as Record<string, unknown>
    const contentOut: Partial<Record<Locale, SiteTextOverrides>> = {}
    for (const loc of ['ar', 'fr', 'en'] as const) {
      const bucket = rawContent[loc]
      if (!bucket || typeof bucket !== 'object' || Array.isArray(bucket)) continue
      const obj = bucket as Record<string, unknown>
      const cleaned: SiteTextOverrides = {}
      for (const key of SITE_TEXT_OVERRIDE_KEYS) {
        const val = sanitizeText(obj[key], key === 'about_body' || key === 'footer_description' ? 600 : 220)
        if (val) cleaned[key] = val
      }
      if (Object.keys(cleaned).length > 0) {
        contentOut[loc] = cleaned
      }
    }
    if (Object.keys(contentOut).length > 0) {
      out.content = contentOut
    }
  }

  return Object.keys(out).length > 0 ? out : undefined
}

export function sanitizeSiteSettingsTranslations(
  input: unknown,
): SiteSettingsTranslations {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {}
  }
  const raw = input as Record<string, unknown>
  const out: SiteSettingsTranslations = {}

  for (const lang of ['fr', 'en'] as const) {
    const entry = raw[lang]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const obj = entry as Record<string, unknown>
    const agency_name = sanitizeText(obj.agency_name, 120)
    const address = sanitizeText(obj.address, 220)
    const hero_title = sanitizeText(obj.hero_title, 180)
    const hero_subtitle = sanitizeText(obj.hero_subtitle, 400)
    const seo_title = sanitizeText(obj.seo_title, 180)
    const seo_description = sanitizeText(obj.seo_description, 320)

    if (
      agency_name ||
      address ||
      hero_title ||
      hero_subtitle ||
      seo_title ||
      seo_description
    ) {
      out[lang] = {
        ...(agency_name ? { agency_name } : {}),
        ...(address ? { address } : {}),
        ...(hero_title ? { hero_title } : {}),
        ...(hero_subtitle ? { hero_subtitle } : {}),
        ...(seo_title ? { seo_title } : {}),
        ...(seo_description ? { seo_description } : {}),
      }
    }
  }

  const siteConfig = sanitizeSiteConfig(raw.site_config)
  if (siteConfig) {
    out.site_config = siteConfig
  }

  return out
}

export function sanitizeImageUrls(input: unknown, maxItems = 15): string[] {
  if (!Array.isArray(input)) return []
  const valid: string[] = []
  for (const item of input) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed) continue
    if (
      trimmed.startsWith('/images/') ||
      trimmed.startsWith('/uploads/') ||
      /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(trimmed)
    ) {
      valid.push(trimmed.slice(0, 600))
    }
    if (valid.length >= maxItems) break
  }
  return valid
}

export function slugifyArabicOrLatin(text: string): string {
  const ascii = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48)
  const suffix = Math.random().toString(36).slice(2, 8)
  return ascii ? `${ascii}-${suffix}` : `property-${Date.now().toString(36)}-${suffix}`
}

export function slugifyCatalogKey(text: string, fallbackPrefix = 'item'): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64)
  if (normalized.length >= 2) return normalized
  return `${fallbackPrefix}-${Date.now().toString(36)}`
}

export function isValidEmail(email: string): boolean {
  if (!email) return true
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

export function isRequiredEmailValid(email: string): boolean {
  return Boolean(email) && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '')
  return digits.length >= 8 && digits.length <= 15
}

export function validateAuthPassword(
  password: string,
  locale: Locale = 'ar',
): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return locale === 'fr'
      ? 'Le mot de passe doit contenir au moins 8 caractères.'
      : locale === 'en'
        ? 'Password must contain at least 8 characters.'
        : 'كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.'
  }
  if (password.length > 128) {
    return locale === 'fr'
      ? 'Le mot de passe est trop long.'
      : locale === 'en'
        ? 'Password is too long.'
        : 'كلمة المرور طويلة جداً.'
  }
  if (!/[A-Za-z\u0600-\u06FF]/.test(password) || !/\d/.test(password)) {
    return locale === 'fr'
      ? 'Le mot de passe doit contenir à la fois des lettres et des chiffres.'
      : locale === 'en'
        ? 'Password must include both letters and numbers.'
        : 'يجب أن تتضمن كلمة المرور أحرفاً وأرقاماً معاً لحماية حسابك.'
  }
  return null
}

const VALID_INQUIRY_TYPES: InquiryType[] = [
  'general',
  'buy',
  'rent',
  'sell',
  'lease_out',
]

export function validateInquiryPayload(
  body: Record<string, unknown>,
  locale: Locale = 'ar',
  locations: LocationNode[] = DEFAULT_LOCATIONS,
) {
  const customer_name = sanitizeText(body.customer_name, 120)
  const phone = sanitizeText(body.phone, 40)
  const email = sanitizeText(body.email, 160)
  const message = sanitizeText(body.message, 2000)
  const property_id = sanitizeText(body.property_id, 100) || null
  const property_title = sanitizeText(body.property_title, 200)
  const rawType = sanitizeText(body.inquiry_type, 30) as InquiryType
  const inquiry_type: InquiryType = VALID_INQUIRY_TYPES.includes(rawType)
    ? rawType
    : 'general'

  const property_type = sanitizeText(body.property_type, 60)
  const rawRegionId = sanitizeOptionalId(body.region_id)
  const rawProvinceId = sanitizeOptionalId(body.province_id)
  const rawCityId = sanitizeOptionalId(body.city_id)
  const rawNeighborhoodId = sanitizeOptionalId(body.neighborhood_id)
  const rawCity = sanitizeText(body.city, 80)
  const rawNeighborhood = sanitizeText(body.neighborhood, 100)
  const rawArea = body.surface_area
  const surface_area =
    rawArea !== undefined && rawArea !== null && rawArea !== ''
      ? Number(rawArea)
      : null
  const rawAskingPrice = body.asking_price
  const asking_price =
    rawAskingPrice !== undefined &&
    rawAskingPrice !== null &&
    rawAskingPrice !== ''
      ? Number(rawAskingPrice)
      : null
  const images = sanitizeImageUrls(body.images, 6)

  if (customer_name.length < 2) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez saisir votre nom complet (au moins 2 caractères).'
          : locale === 'en'
            ? 'Please enter your full name (at least 2 characters).'
            : 'يرجى إدخال الاسم الكامل (حرفان على الأقل).',
    }
  }
  if (!isValidPhone(phone)) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez saisir un numéro de téléphone marocain ou international valide.'
          : locale === 'en'
            ? 'Please enter a valid Moroccan or international phone number.'
            : 'يرجى إدخال رقم هاتف مغربي أو دولي صحيح.',
    }
  }
  if (email && !isValidEmail(email)) {
    return {
      error:
        locale === 'fr'
          ? "Format d'adresse e-mail invalide."
          : locale === 'en'
            ? 'Invalid email address format.'
            : 'صيغة البريد الإلكتروني غير صحيحة.',
    }
  }
  if (
    surface_area !== null &&
    (!Number.isFinite(surface_area) || surface_area < 0 || surface_area > 10_000_000)
  ) {
    return {
      error:
        locale === 'fr'
          ? 'La surface saisie est invalide.'
          : locale === 'en'
            ? 'The entered surface area is invalid.'
            : 'المساحة المدخلة غير صالحة.',
    }
  }
  if (
    asking_price !== null &&
    (!Number.isFinite(asking_price) || asking_price < 0 || asking_price > 1_000_000_000)
  ) {
    return {
      error:
        locale === 'fr'
          ? 'Le prix proposé est invalide.'
          : locale === 'en'
            ? 'The proposed price is invalid.'
            : 'السعر المقترح غير صالح.',
    }
  }
  if ((inquiry_type === 'sell' || inquiry_type === 'lease_out') && !property_type) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez sélectionner le type de bien.'
          : locale === 'en'
            ? 'Please select the property type.'
            : 'يرجى تحديد نوع العقار.',
    }
  }
  let region_id: string | null = rawRegionId
  let province_id: string | null = rawProvinceId
  let city_id: string | null = rawCityId
  let neighborhood_id: string | null = rawNeighborhoodId
  let city = rawCity
  let neighborhood = rawNeighborhood

  if (
    rawRegionId ||
    rawProvinceId ||
    rawCityId ||
    rawNeighborhoodId ||
    rawCity
  ) {
    const canonical = canonicalizePropertyLocation(
      locations,
      {
        region_id: rawRegionId,
        province_id: rawProvinceId,
        city_id: rawCityId,
        neighborhood_id: rawNeighborhoodId,
        city: rawCity,
        neighborhood: rawNeighborhood,
      },
      locale,
    )
    if (!canonical.valid) {
      return { error: canonical.error }
    }
    region_id = canonical.region_id
    province_id = canonical.province_id
    city_id = canonical.city_id
    neighborhood_id = canonical.neighborhood_id
    city = canonical.city
    neighborhood = canonical.neighborhood
  }

  if ((inquiry_type === 'sell' || inquiry_type === 'lease_out') && !city && !city_id) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez sélectionner la ville du bien.'
          : locale === 'en'
            ? 'Please select the property city.'
            : 'يرجى تحديد المدينة الخاصة بالعقار.',
    }
  }
  if (
    !message &&
    (inquiry_type === 'general' ||
      inquiry_type === 'sell' ||
      inquiry_type === 'lease_out')
  ) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez saisir les détails de votre demande ou les caractéristiques du bien.'
          : locale === 'en'
            ? 'Please enter your request details or property specifications.'
            : 'يرجى كتابة تفاصيل الطلب أو مواصفات العقار.',
    }
  }

  const matchedCityNode = city_id
    ? locations.find((l) => l.id === city_id)
    : undefined
  const matchedNhNode = neighborhood_id
    ? locations.find((l) => l.id === neighborhood_id)
    : undefined

  const displayCity = matchedCityNode
    ? locale === 'fr'
      ? matchedCityNode.name_fr || matchedCityNode.name_ar
      : locale === 'en'
        ? matchedCityNode.name_en || matchedCityNode.name_fr || matchedCityNode.name_ar
        : matchedCityNode.name_ar
    : rawCity || city
  const displayNeighborhood = matchedNhNode
    ? locale === 'fr'
      ? matchedNhNode.name_fr || matchedNhNode.name_ar
      : locale === 'en'
        ? matchedNhNode.name_en || matchedNhNode.name_fr || matchedNhNode.name_ar
        : matchedNhNode.name_ar
    : rawNeighborhood || neighborhood

  const defaultFallbackTitle =
    locale === 'fr'
      ? `${property_type || 'Bien'} ${inquiry_type === 'lease_out' ? 'à louer' : 'à vendre'} à ${displayCity}${displayNeighborhood ? ` - ${displayNeighborhood}` : ''}`
      : locale === 'en'
        ? `${property_type || 'Property'} ${inquiry_type === 'lease_out' ? 'for rent' : 'for sale'} in ${displayCity}${displayNeighborhood ? ` - ${displayNeighborhood}` : ''}`
        : `${property_type || 'عقار'} ${inquiry_type === 'lease_out' ? 'للكراء' : 'للبيع'} في ${displayCity}${displayNeighborhood ? ` - ${displayNeighborhood}` : ''}`

  const effectiveTitle =
    property_title ||
    (inquiry_type === 'sell' || inquiry_type === 'lease_out'
      ? defaultFallbackTitle
      : '')

  return {
    data: {
      customer_name,
      phone,
      email,
      message,
      property_id,
      property_title: effectiveTitle.slice(0, 200),
      inquiry_type,
      property_type,
      region_id,
      province_id,
      city_id,
      neighborhood_id,
      city,
      neighborhood,
      surface_area: surface_area !== null ? Math.round(surface_area) : null,
      asking_price: asking_price !== null ? Math.round(asking_price) : null,
      images,
    },
  }
}

const VALID_TX_TYPES: TransactionType[] = ['sale', 'rent']
const VALID_STATUSES: PropertyStatus[] = [
  'draft',
  'pending_review',
  'under_review',
  'changes_requested',
  'published',
  'rejected',
  'sold',
  'rented',
  'unavailable',
  'expired',
  'archived',
]
const VALID_LOCATION_VISIBILITY: LocationVisibility[] = [
  'exact',
  'approximate',
  'city_only',
]
const VALID_LOCATION_TYPES: LocationType[] = [
  'region',
  'province_prefecture',
  'city_commune',
  'neighborhood',
]

function sanitizeMachineCode(input: unknown): string | null {
  const raw = sanitizeText(input, 64).toLowerCase()
  if (!raw) return null
  if (!/^[a-z0-9_]{2,64}$/.test(raw)) return null
  return raw
}

function sanitizeOptionalId(input: unknown): string | null {
  if (input === null || input === undefined || input === '') return null
  const clean = sanitizeText(input, 100)
  return clean || null
}

export function validatePropertyPayload(
  body: Record<string, unknown>,
  isPartial = false,
  locale: Locale = 'ar',
): { error?: string; data?: Partial<Property> } {
  const data: Partial<Property> = {}

  if (!isPartial || body.title !== undefined) {
    const title = sanitizeText(body.title, 180)
    if (title.length < 3) {
      return {
        error:
          locale === 'fr'
            ? 'Le titre du bien doit contenir au moins 3 caractères.'
            : locale === 'en'
              ? 'Property title must contain at least 3 characters.'
              : 'عنوان العقار يجب أن يحتوي على 3 أحرف على الأقل.',
      }
    }
    data.title = title
  }

  if (!isPartial || body.description !== undefined) {
    data.description = sanitizeText(body.description, 4000)
  }

  if (!isPartial || body.property_type !== undefined) {
    const property_type = sanitizeText(body.property_type, 80)
    if (!property_type) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez sélectionner le type de bien.'
            : locale === 'en'
              ? 'Please select the property type.'
              : 'يرجى تحديد نوع العقار.',
      }
    }
    data.property_type = property_type
  }

  if (body.property_type_code !== undefined) {
    if (body.property_type_code === null || body.property_type_code === '') {
      data.property_type_code = null
    } else {
      const code = sanitizeMachineCode(body.property_type_code)
      if (!code) {
        return {
          error:
            locale === 'fr'
              ? 'Code de type de bien invalide.'
              : locale === 'en'
                ? 'Invalid property type code.'
                : 'رمز نوع العقار غير صالح.',
        }
      }
      data.property_type_code = code
    }
  }

  if (body.property_usage_code !== undefined) {
    if (body.property_usage_code === null || body.property_usage_code === '') {
      data.property_usage_code = null
    } else {
      const code = sanitizeMachineCode(body.property_usage_code)
      if (!code) {
        return {
          error:
            locale === 'fr'
              ? "Code d'usage du bien invalide."
              : locale === 'en'
                ? 'Invalid property usage code.'
                : 'رمز استعمال العقار غير صالح.',
        }
      }
      data.property_usage_code = code
    }
  }

  if (body.transaction_type_code !== undefined) {
    const txCode = sanitizeMachineCode(body.transaction_type_code)
    if (body.transaction_type_code && !txCode) {
      return {
        error:
          locale === 'fr'
            ? 'Code de type de transaction invalide.'
            : locale === 'en'
              ? 'Invalid transaction type code.'
              : 'رمز نوع المعاملة غير صالح.',
      }
    }
    data.transaction_type_code = txCode
    if (txCode) {
      data.transaction_type = txCode === 'sale' ? 'sale' : 'rent'
    }
  }

  if ((!isPartial || body.transaction_type !== undefined) && !data.transaction_type) {
    const rawTx = sanitizeText(body.transaction_type, 30)
    if (rawTx === 'long_term_rent' || rawTx === 'seasonal_rent') {
      data.transaction_type = 'rent'
      data.transaction_type_code = rawTx
    } else {
      const tx = rawTx as TransactionType
      data.transaction_type = VALID_TX_TYPES.includes(tx) ? tx : 'sale'
      if (!data.transaction_type_code) {
        data.transaction_type_code =
          data.transaction_type === 'rent' ? 'long_term_rent' : 'sale'
      }
    }
  }

  if (!isPartial || body.price !== undefined) {
    const price = Number(body.price)
    if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez saisir un prix valide en dirhams (MAD).'
            : locale === 'en'
              ? 'Please enter a valid price in MAD.'
              : 'يرجى إدخال سعر صحيح بالدرهم المغربي.',
      }
    }
    data.price = Math.round(price)
    data.currency = 'MAD'
  }

  if (!isPartial || body.city !== undefined) {
    const city = sanitizeText(body.city, 80)
    if (!city) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez sélectionner la ville.'
            : locale === 'en'
              ? 'Please select the city.'
              : 'يرجى تحديد المدينة.',
      }
    }
    data.city = city
  }

  if (body.neighborhood !== undefined || !isPartial) {
    data.neighborhood = sanitizeText(body.neighborhood, 100)
  }

  if (body.address !== undefined || !isPartial) {
    data.address = sanitizeText(body.address, 220)
  }

  if (body.location_id !== undefined) {
    data.location_id = sanitizeOptionalId(body.location_id)
  }
  if (body.region_id !== undefined) {
    data.region_id = sanitizeOptionalId(body.region_id)
  }
  if (body.province_id !== undefined) {
    data.province_id = sanitizeOptionalId(body.province_id)
  }
  if (body.city_id !== undefined) {
    data.city_id = sanitizeOptionalId(body.city_id)
  }
  if (body.neighborhood_id !== undefined) {
    data.neighborhood_id = sanitizeOptionalId(body.neighborhood_id)
  }

  if (body.location_visibility !== undefined) {
    const vis = sanitizeText(body.location_visibility, 24) as LocationVisibility
    if (!VALID_LOCATION_VISIBILITY.includes(vis)) {
      return {
        error:
          locale === 'fr'
            ? 'Option de visibilité sur la carte invalide.'
            : locale === 'en'
              ? 'Invalid map visibility option.'
              : 'خيار إظهار الموقع على الخريطة غير صالح.',
      }
    }
    data.location_visibility = vis
  }

  if (!isPartial || body.surface_area !== undefined) {
    const area = Number(body.surface_area ?? 0)
    if (!Number.isFinite(area) || area < 0 || area > 10_000_000) {
      return {
        error:
          locale === 'fr'
            ? 'La surface doit être un nombre positif valide.'
            : locale === 'en'
              ? 'Surface area must be a valid non-negative number.'
              : 'المساحة يجب أن تكون رقماً صحيحاً غير سالب.',
      }
    }
    data.surface_area = Math.round(area)
  }

  if (!isPartial || body.bedrooms !== undefined) {
    const bedrooms = Number(body.bedrooms ?? 0)
    if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 100) {
      return {
        error:
          locale === 'fr'
            ? 'Nombre de chambres invalide.'
            : locale === 'en'
              ? 'Invalid number of bedrooms.'
              : 'عدد الغرف غير صالح.',
      }
    }
    data.bedrooms = bedrooms
  }

  if (!isPartial || body.bathrooms !== undefined) {
    const bathrooms = Number(body.bathrooms ?? 0)
    if (!Number.isInteger(bathrooms) || bathrooms < 0 || bathrooms > 100) {
      return {
        error:
          locale === 'fr'
            ? 'Nombre de salles de bain invalide.'
            : locale === 'en'
              ? 'Invalid number of bathrooms.'
              : 'عدد الحمامات غير صالح.',
      }
    }
    data.bathrooms = bathrooms
  }

  if (body.features !== undefined || !isPartial) {
    data.features = sanitizeStringArray(body.features, 24)
  }

  if (body.amenities !== undefined || !isPartial) {
    data.amenities = sanitizeStringArray(body.amenities, 24)
  }

  if (body.specifications !== undefined) {
    const specResult = validatePropertySpecifications(body.specifications, locale)
    if (specResult.error) {
      return { error: specResult.error }
    }
    data.specifications = specResult.data || {}
  }

  if (body.translations !== undefined) {
    data.translations = sanitizePropertyTranslations(body.translations)
  }

  if (body.images !== undefined || !isPartial) {
    data.images = sanitizeImageUrls(body.images, 15)
  }

  if (body.latitude !== undefined || body.longitude !== undefined) {
    const rawLat = body.latitude
    const rawLng = body.longitude
    const hasLat = rawLat !== undefined && rawLat !== null && rawLat !== ''
    const hasLng = rawLng !== undefined && rawLng !== null && rawLng !== ''

    if (hasLat !== hasLng) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez saisir la latitude et la longitude ensemble ou laisser les deux champs vides.'
            : locale === 'en'
              ? 'Please provide both latitude and longitude or leave both blank.'
              : 'يرجى إدخال كل من خط العرض وخط الطول معاً أو تركهما فارغين.',
      }
    }

    if (!hasLat && !hasLng) {
      if (body.latitude !== undefined) data.latitude = null
      if (body.longitude !== undefined) data.longitude = null
    } else {
      const lat = Number(rawLat)
      const lng = Number(rawLng)
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        return {
          error:
            locale === 'fr'
              ? 'Latitude invalide.'
              : locale === 'en'
                ? 'Invalid latitude.'
                : 'خط العرض غير صالح.',
        }
      }
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        return {
          error:
            locale === 'fr'
              ? 'Longitude invalide.'
              : locale === 'en'
                ? 'Invalid longitude.'
                : 'خط الطول غير صالح.',
        }
      }
      if (lat === 0 && lng === 0) {
        return {
          error:
            locale === 'fr'
              ? 'Les coordonnées (0, 0) sont invalides pour un bien.'
              : locale === 'en'
                ? 'Coordinates (0, 0) are invalid for a property.'
                : 'الإحداثيات (0, 0) غير صالحة لموقع عقار.',
        }
      }
      data.latitude = Number(lat.toFixed(7))
      data.longitude = Number(lng.toFixed(7))
    }
  }

  if (body.status !== undefined || !isPartial) {
    const st = sanitizeText(body.status, 30) as PropertyStatus
    data.status = VALID_STATUSES.includes(st) ? st : 'draft'
  }

  if (body.rejection_reason !== undefined) {
    data.rejection_reason = sanitizeText(body.rejection_reason, 500)
  }

  if (body.featured !== undefined) {
    data.featured = Boolean(body.featured)
  }

  if (body.verified !== undefined) {
    data.verified = Boolean(body.verified)
  }

  if (body.is_demo !== undefined) {
    data.is_demo = Boolean(body.is_demo)
  }

  return { data }
}

export function validateLocationInput(
  body: Record<string, unknown>,
  isPartial = false,
  locale: Locale = 'ar',
): { error?: string; data?: Partial<LocationNode> } {
  const data: Partial<LocationNode> = {}

  if (!isPartial || body.location_type !== undefined) {
    const locType = sanitizeText(body.location_type, 32) as LocationType
    if (!VALID_LOCATION_TYPES.includes(locType)) {
      return {
        error:
          locale === 'fr'
            ? 'Niveau géographique invalide.'
            : locale === 'en'
              ? 'Invalid location level.'
              : 'مستوى الموقع الجغرافي غير صالح.',
      }
    }
    data.location_type = locType
  }

  if (!isPartial || body.name_ar !== undefined) {
    const nameAr = sanitizeText(body.name_ar, 120)
    if (nameAr.length < 2) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez saisir le nom en arabe (au moins 2 caractères).'
            : locale === 'en'
              ? 'Please enter the Arabic name (at least 2 characters).'
              : 'يرجى إدخال الاسم بالعربية (حرفان على الأقل).',
      }
    }
    data.name_ar = nameAr
  }

  if (body.name_fr !== undefined || !isPartial) {
    data.name_fr = sanitizeText(body.name_fr, 120)
  }

  if (body.name_en !== undefined || !isPartial) {
    data.name_en = sanitizeText(body.name_en, 120)
  }

  if (body.parent_id !== undefined || !isPartial) {
    data.parent_id = sanitizeOptionalId(body.parent_id)
  }

  if (body.slug !== undefined || !isPartial) {
    const rawSlug = sanitizeText(body.slug, 100)
    if (rawSlug) {
      data.slug = slugifyCatalogKey(rawSlug, 'loc')
    } else if (!isPartial) {
      const seed = data.name_fr || data.name_en || data.name_ar || 'location'
      data.slug = slugifyCatalogKey(seed, 'loc')
    }
  }

  if (body.code !== undefined || !isPartial) {
    data.code = sanitizeText(body.code, 64).toUpperCase()
  }

  if (body.sort_order !== undefined) {
    const sortOrder = Number(body.sort_order)
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      return {
        error:
          locale === 'fr'
            ? "L'ordre d'affichage doit être un entier positif."
            : locale === 'en'
              ? 'Display order must be a non-negative integer.'
              : 'ترتيب العرض يجب أن يكون عدداً صحيحاً غير سالب.',
      }
    }
    data.sort_order = sortOrder
  } else if (!isPartial) {
    data.sort_order = 100
  }

  if (body.is_active !== undefined) {
    data.is_active = Boolean(body.is_active)
  } else if (!isPartial) {
    data.is_active = true
  }

  if (body.is_archived !== undefined) {
    data.is_archived = Boolean(body.is_archived)
  } else if (!isPartial) {
    data.is_archived = false
  }

  if (body.latitude !== undefined || body.longitude !== undefined) {
    const hasLat =
      body.latitude !== undefined && body.latitude !== null && body.latitude !== ''
    const hasLng =
      body.longitude !== undefined &&
      body.longitude !== null &&
      body.longitude !== ''
    if (hasLat !== hasLng) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez saisir la latitude et la longitude ensemble ou laisser les deux champs vides.'
            : locale === 'en'
              ? 'Please enter both latitude and longitude or leave both blank.'
              : 'يرجى إدخال خط العرض وخط الطول معاً أو تركهما فارغين.',
      }
    }
    if (!hasLat && !hasLng) {
      data.latitude = null
      data.longitude = null
    } else {
      const lat = Number(body.latitude)
      const lng = Number(body.longitude)
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        return {
          error:
            locale === 'fr'
              ? 'Latitude invalide.'
              : locale === 'en'
                ? 'Invalid latitude.'
                : 'خط العرض غير صالح.',
        }
      }
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        return {
          error:
            locale === 'fr'
              ? 'Longitude invalide.'
              : locale === 'en'
                ? 'Invalid longitude.'
                : 'خط الطول غير صالح.',
        }
      }
      data.latitude = Number(lat.toFixed(6))
      data.longitude = Number(lng.toFixed(6))
    }
  }

  return { data }
}

export type TaxonomyKind = 'property_types' | 'property_usages' | 'transaction_types'

export function validateTaxonomyInput(
  kind: TaxonomyKind,
  body: Record<string, unknown>,
  isPartial = false,
  locale: Locale = 'ar',
): {
  error?: string
  data?: {
    code?: string
    name_ar?: string
    name_fr?: string
    name_en?: string
    legacy_labels?: string[]
    legacy_code?: 'sale' | 'rent'
    is_active?: boolean
    is_archived?: boolean
    sort_order?: number
  }
} {
  const data: {
    code?: string
    name_ar?: string
    name_fr?: string
    name_en?: string
    legacy_labels?: string[]
    legacy_code?: 'sale' | 'rent'
    is_active?: boolean
    is_archived?: boolean
    sort_order?: number
  } = {}

  if (!isPartial || body.code !== undefined) {
    const code = sanitizeMachineCode(body.code)
    if (!code) {
      return {
        error:
          locale === 'fr'
            ? 'Le code doit contenir uniquement des lettres minuscules, chiffres ou "_" (ex: penthouse).'
            : locale === 'en'
              ? 'Code must contain only lowercase letters, numbers, or "_" (e.g. penthouse).'
              : 'الرمز البرمجي (code) يجب أن يتكون من أحرف إنجليزية صغيرة أو أرقام أو "_" فقط (مثال: penthouse).',
      }
    }
    data.code = code
  }

  if (!isPartial || body.name_ar !== undefined) {
    const nameAr = sanitizeText(body.name_ar, 120)
    if (nameAr.length < 2) {
      return {
        error:
          locale === 'fr'
            ? 'Veuillez saisir le nom en arabe (au moins 2 caractères).'
            : locale === 'en'
              ? 'Please enter the Arabic name (at least 2 characters).'
              : 'يرجى إدخال الاسم بالعربية (حرفان على الأقل).',
      }
    }
    data.name_ar = nameAr
  }

  if (body.name_fr !== undefined || !isPartial) {
    data.name_fr = sanitizeText(body.name_fr, 120)
  }

  if (body.name_en !== undefined || !isPartial) {
    data.name_en = sanitizeText(body.name_en, 120)
  }

  if (kind === 'property_types' && (body.legacy_labels !== undefined || !isPartial)) {
    data.legacy_labels = sanitizeStringArray(body.legacy_labels, 10)
  }

  if (kind === 'transaction_types' && (body.legacy_code !== undefined || !isPartial)) {
    const legacy = sanitizeText(body.legacy_code, 12)
    data.legacy_code = legacy === 'rent' ? 'rent' : 'sale'
  }

  if (body.sort_order !== undefined) {
    const sortOrder = Number(body.sort_order)
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      return {
        error:
          locale === 'fr'
            ? "L'ordre d'affichage doit être un entier positif."
            : locale === 'en'
              ? 'Display order must be a non-negative integer.'
              : 'ترتيب العرض يجب أن يكون عدداً صحيحاً غير سالب.',
      }
    }
    data.sort_order = sortOrder
  } else if (!isPartial) {
    data.sort_order = 100
  }

  if (body.is_active !== undefined) {
    data.is_active = Boolean(body.is_active)
  } else if (!isPartial) {
    data.is_active = true
  }

  if (body.is_archived !== undefined) {
    data.is_archived = Boolean(body.is_archived)
  } else if (!isPartial) {
    data.is_archived = false
  }

  return { data }
}

export function detectImageExtensionFromBytes(
  bytes: Uint8Array,
): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length < 12) return null
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'jpg'
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'png'
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp'
  }
  return null
}
