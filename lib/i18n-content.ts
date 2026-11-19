import {
  DEFAULT_LOCATION_EN_BY_CODE,
  DEFAULT_PROPERTY_TYPE_EN_BY_CODE,
  DEFAULT_PROPERTY_USAGE_EN_BY_CODE,
  DEFAULT_TRANSACTION_TYPE_EN_BY_CODE,
  buildDefaultCatalog,
} from './catalog-defaults'
import type {
  DynamicCatalogData,
  Locale,
  LocationNode,
  MapPropertyMarker,
  Property,
  PropertyTypeOption,
  PropertyUsageOption,
  SiteSettings,
  Testimonial,
  TransactionTypeOption,
} from './types'

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/

export function containsArabicText(value: string | null | undefined): boolean {
  if (!value) return false
  return ARABIC_CHAR_REGEX.test(value)
}

const ARABIC_TRANSLIT_MAP: Record<string, string> = {
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'a',
  ب: 'b',
  ت: 't',
  ث: 'th',
  ج: 'j',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'ch',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'z',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  ة: 'a',
  و: 'o',
  ؤ: 'o',
  ي: 'i',
  ى: 'a',
  ئ: 'i',
  ء: '',
  '،': ',',
  '؛': ';',
  '؟': '?',
}

export function transliterateArabicToLatin(text: string): string {
  if (!text || !containsArabicText(text)) return text
  const cleaned = text.replace(/[\u064B-\u065F\u0670]/g, '')
  let out = ''
  for (const ch of cleaned) {
    if (ch in ARABIC_TRANSLIT_MAP) {
      out += ARABIC_TRANSLIT_MAP[ch]
    } else if (!containsArabicText(ch)) {
      out += ch
    }
  }
  return out.replace(/\s+/g, ' ').trim()
}

export function getLocalizedLocationName(
  loc: Pick<LocationNode, 'code' | 'name_ar' | 'name_fr' | 'name_en'>,
  locale: Locale,
): string {
  if (locale === 'ar') {
    return loc.name_ar || loc.name_fr || loc.name_en || ''
  }
  if (locale === 'en') {
    const enCandidate =
      loc.name_en?.trim() ||
      (loc.code ? DEFAULT_LOCATION_EN_BY_CODE[loc.code] : '') ||
      loc.name_fr?.trim() ||
      ''
    if (enCandidate && !containsArabicText(enCandidate)) {
      return enCandidate
    }
    return transliterateArabicToLatin(loc.name_ar || '') || loc.code || 'Location'
  }
  const frCandidate = loc.name_fr?.trim() || loc.name_en?.trim() || ''
  if (frCandidate && !containsArabicText(frCandidate)) {
    return frCandidate
  }
  return transliterateArabicToLatin(loc.name_ar || '') || loc.code || 'Localisation'
}

export function getLocalizedTaxonomyName(
  item: { code?: string; name_ar: string; name_fr?: string; name_en?: string },
  kind: 'property_types' | 'property_usages' | 'transaction_types',
  locale: Locale,
): string {
  if (locale === 'ar') {
    return item.name_ar || item.name_fr || item.name_en || ''
  }
  const enLookup =
    kind === 'property_types'
      ? DEFAULT_PROPERTY_TYPE_EN_BY_CODE
      : kind === 'property_usages'
        ? DEFAULT_PROPERTY_USAGE_EN_BY_CODE
        : DEFAULT_TRANSACTION_TYPE_EN_BY_CODE

  if (locale === 'en') {
    const candidate =
      item.name_en?.trim() ||
      (item.code ? enLookup[item.code] : '') ||
      item.name_fr?.trim() ||
      ''
    if (candidate && !containsArabicText(candidate)) {
      return candidate
    }
    return transliterateArabicToLatin(item.name_ar) || item.code || 'Category'
  }

  const frCandidate = item.name_fr?.trim() || item.name_en?.trim() || ''
  if (frCandidate && !containsArabicText(frCandidate)) {
    return frCandidate
  }
  return transliterateArabicToLatin(item.name_ar) || item.code || 'Catégorie'
}

export function resolveLocalizedCityName(
  cityNameOrId: string,
  cityId: string | null | undefined,
  locations: LocationNode[],
  locale: Locale,
): string {
  const byId = cityId
    ? locations.find((l) => l.id === cityId && l.location_type === 'city_commune')
    : undefined
  const byName =
    byId ||
    locations.find(
      (l) =>
        l.location_type === 'city_commune' &&
        (l.name_ar === cityNameOrId ||
          l.name_fr.toLowerCase() === cityNameOrId.toLowerCase() ||
          (l.name_en || '').toLowerCase() === cityNameOrId.toLowerCase()),
    )
  if (byName) {
    return getLocalizedLocationName(byName, locale)
  }
  if (locale === 'ar') return cityNameOrId
  return containsArabicText(cityNameOrId)
    ? transliterateArabicToLatin(cityNameOrId) || 'Morocco'
    : cityNameOrId
}

export function resolveLocalizedNeighborhoodName(
  neighborhoodName: string,
  neighborhoodId: string | null | undefined,
  cityId: string | null | undefined,
  locations: LocationNode[],
  locale: Locale,
): string {
  if (!neighborhoodName && !neighborhoodId) return ''
  const byId = neighborhoodId
    ? locations.find(
        (l) => l.id === neighborhoodId && l.location_type === 'neighborhood',
      )
    : undefined
  const byName =
    byId ||
    locations.find(
      (l) =>
        l.location_type === 'neighborhood' &&
        (!cityId || l.parent_id === cityId) &&
        (l.name_ar === neighborhoodName ||
          l.name_fr.toLowerCase() === neighborhoodName.toLowerCase() ||
          (l.name_en || '').toLowerCase() === neighborhoodName.toLowerCase()),
    )
  if (byName) {
    return getLocalizedLocationName(byName, locale)
  }
  if (locale === 'ar') return neighborhoodName
  return containsArabicText(neighborhoodName)
    ? transliterateArabicToLatin(neighborhoodName)
    : neighborhoodName
}

export function resolveLocalizedPropertyTypeName(
  propertyType: string,
  propertyTypeCode: string | null | undefined,
  propertyTypes: PropertyTypeOption[],
  locale: Locale,
): string {
  const matched =
    (propertyTypeCode
      ? propertyTypes.find((pt) => pt.code === propertyTypeCode)
      : undefined) ||
    propertyTypes.find(
      (pt) =>
        pt.code === propertyType ||
        pt.name_ar === propertyType ||
        pt.name_fr.toLowerCase() === propertyType.toLowerCase() ||
        (pt.name_en || '').toLowerCase() === propertyType.toLowerCase() ||
        pt.legacy_labels.includes(propertyType),
    )

  if (matched) {
    return getLocalizedTaxonomyName(matched, 'property_types', locale)
  }
  if (locale === 'ar') return propertyType
  return containsArabicText(propertyType)
    ? transliterateArabicToLatin(propertyType) || (locale === 'fr' ? 'Bien' : 'Property')
    : propertyType
}

const TERM_TRANSLATIONS: Record<string, { fr: string; en: string }> = {
  'مسبح خاص': { fr: 'Piscine privée', en: 'Private pool' },
  مسبح: { fr: 'Piscine', en: 'Swimming pool' },
  'حديقة مشجرة': { fr: 'Jardin arboré', en: 'Landscaped garden' },
  'حديقة واسعة': { fr: 'Grand jardin', en: 'Spacious garden' },
  حديقة: { fr: 'Jardin', en: 'Garden' },
  'مرآب للسيارات': { fr: 'Garage', en: 'Garage' },
  'مرآب لسيارتين': { fr: 'Garage 2 voitures', en: '2-car garage' },
  مرآب: { fr: 'Garage', en: 'Garage' },
  'إضاءة طبيعية': { fr: 'Lumière naturelle', en: 'Natural light' },
  'قرب الغابة': { fr: 'Proche de la forêt', en: 'Near the forest' },
  'حي سكني هادئ': { fr: 'Quartier résidentiel calme', en: 'Quiet residential area' },
  'قرب المرافق': { fr: 'Proche des commodités', en: 'Close to amenities' },
  'إطلالة بحرية': { fr: 'Vue mer', en: 'Sea view' },
  'شرفة واسعة': { fr: 'Grande terrasse', en: 'Spacious balcony' },
  'تراس بإطلالة': { fr: 'Terrasse avec vue', en: 'Terrace with view' },
  شرفة: { fr: 'Balcon / Terrasse', en: 'Balcony' },
  تراس: { fr: 'Terrasse', en: 'Terrace' },
  'مطبخ مجهز': { fr: 'Cuisine équipée', en: 'Equipped kitchen' },
  مصعد: { fr: 'Ascenseur', en: 'Elevator' },
  'قرب الشاطئ': { fr: 'Proche de la plage', en: 'Near the beach' },
  'قريب من الشاطئ': { fr: 'Proche de la plage', en: 'Near the beach' },
  'إقامة محروسة': { fr: 'Résidence sécurisée', en: 'Gated residence' },
  'موقف سيارات': { fr: 'Parking', en: 'Parking' },
  'أرض محفظة': { fr: 'Terrain titré', en: 'Titled land' },
  'طريق معبد': { fr: 'Route goudronnée', en: 'Paved road access' },
  'واجهة مشمسة': { fr: 'Façade ensoleillée', en: 'Sunny exposure' },
  'قرب الطريق السيار': { fr: "Proche de l'autoroute", en: 'Near the highway' },
  'منطقة سكنية نامية': {
    fr: 'Zone résidentielle en développement',
    en: 'Growing residential area',
  },
  'مكيفات هواء': { fr: 'Climatisation', en: 'Air conditioning' },
  تكييف: { fr: 'Climatisation', en: 'Air conditioning' },
  'أمن 24/24': { fr: 'Sécurité 24h/24', en: '24/7 security' },
  مدارس: { fr: 'Écoles à proximité', en: 'Schools nearby' },
  متاجر: { fr: 'Commerces à proximité', en: 'Shops nearby' },
  بئر: { fr: 'Puits', en: 'Water well' },
  كهرباء: { fr: 'Électricité', en: 'Electricity' },
  'تيار ثلاثي الطور': { fr: 'Courant triphasé', en: 'Three-phase power' },
}

export function translateCommonTerm(term: string, locale: Locale): string {
  const clean = term.trim()
  if (!clean) return ''
  if (locale === 'ar') return clean
  const entry = TERM_TRANSLATIONS[clean]
  if (entry) return entry[locale]
  if (!containsArabicText(clean)) return clean
  return transliterateArabicToLatin(clean)
}

function buildFallbackPropertyTitle(
  propertyTypeLabel: string,
  cityLabel: string,
  neighborhoodLabel: string,
  locale: Locale,
): string {
  const loc = neighborhoodLabel ? `${neighborhoodLabel}, ${cityLabel}` : cityLabel
  if (locale === 'fr') return `${propertyTypeLabel} — ${loc}`
  if (locale === 'en') return `${propertyTypeLabel} — ${loc}`
  return `${propertyTypeLabel} — ${loc}`
}

function buildFallbackPropertyDescription(
  propertyTypeLabel: string,
  cityLabel: string,
  neighborhoodLabel: string,
  area: number,
  locale: Locale,
): string {
  const loc = neighborhoodLabel ? `${neighborhoodLabel}, ${cityLabel}` : cityLabel
  if (locale === 'fr') {
    return `${propertyTypeLabel} situé à ${loc}${area > 0 ? `, d'une surface de ${area} m²` : ''}. Contactez NFAS IMMO pour plus d'informations ou pour planifier une visite.`
  }
  return `${propertyTypeLabel} located in ${loc}${area > 0 ? `, with ${area} m² of surface area` : ''}. Contact NFAS IMMO for full details or to schedule a viewing.`
}

const DEMO_PROPERTY_TRANSLATIONS: Record<
  string,
  {
    fr: {
      title: string
      description: string
      address: string
      features: string[]
      amenities: string[]
    }
    en: {
      title: string
      description: string
      address: string
      features: string[]
      amenities: string[]
    }
  }
> = {
  'demo-villa-benslimane': {
    fr: {
      title: 'Villa contemporaine avec jardin et piscine privée',
      description:
        'Annonce de démonstration : villa moderne à Benslimane offrant un agencement intérieur fonctionnel, une belle luminosité naturelle, un jardin arboré et une piscine privée à proximité des commodités.',
      address: 'Benslimane, Région Casablanca-Settat',
      features: ['Piscine privée', 'Jardin arboré', 'Garage', 'Lumière naturelle'],
      amenities: ['Proche de la forêt', 'Quartier résidentiel calme', 'Proche des commodités'],
    },
    en: {
      title: 'Contemporary Villa with Garden and Private Pool',
      description:
        'Demo listing: modern villa in Benslimane featuring a practical layout, abundant natural light, a landscaped garden, and a private swimming pool close to essential amenities.',
      address: 'Benslimane, Casablanca-Settat Region',
      features: ['Private pool', 'Landscaped garden', 'Garage', 'Natural light'],
      amenities: ['Near the forest', 'Quiet residential area', 'Close to amenities'],
    },
  },
  'demo-apartment-mansouria': {
    fr: {
      title: 'Appartement lumineux vue mer à El Mansouria',
      description:
        'Annonce de démonstration : appartement lumineux proche de la côte à El Mansouria, comprenant une grande terrasse, un séjour ouvert et trois chambres avec finitions contemporaines.',
      address: 'El Mansouria, Province de Benslimane',
      features: ['Vue mer', 'Grande terrasse', 'Cuisine équipée', 'Ascenseur'],
      amenities: ['Proche de la plage', 'Résidence sécurisée', 'Parking'],
    },
    en: {
      title: 'Bright Sea-View Apartment in El Mansouria',
      description:
        'Demo listing: sunlit coastal apartment in El Mansouria offering a spacious terrace, an open living area, and three modern bedrooms suited for year-round living or coastal retreats.',
      address: 'El Mansouria, Benslimane Province',
      features: ['Sea view', 'Spacious balcony', 'Equipped kitchen', 'Elevator'],
      amenities: ['Near the beach', 'Gated residence', 'Parking'],
    },
  },
  'demo-land-bouznika': {
    fr: {
      title: 'Terrain résidentiel titré au calme à Bouznika',
      description:
        'Annonce de démonstration : parcelle résidentielle titrée dans un secteur paisible de Bouznika, avec accès par route goudronnée et connexion rapide aux axes principaux.',
      address: 'Bouznika, Province de Benslimane',
      features: ['Terrain titré', 'Route goudronnée', 'Façade ensoleillée'],
      amenities: ["Proche de l'autoroute", 'Zone résidentielle en développement'],
    },
    en: {
      title: 'Titled Residential Plot in a Quiet Area of Bouznika',
      description:
        'Demo listing: titled residential building plot in a quiet area of Bouznika, with paved road access and convenient connectivity to major highways.',
      address: 'Bouznika, Benslimane Province',
      features: ['Titled land', 'Paved road access', 'Sunny exposure'],
      amenities: ['Near the highway', 'Growing residential area'],
    },
  },
}

export function getLocalizedProperty(
  property: Property,
  locale: Locale,
  catalog?: Pick<DynamicCatalogData, 'locations' | 'propertyTypes'>,
): Property {
  if (locale === 'ar') return property

  const resolvedCatalog = catalog || buildDefaultCatalog('local-demo')
  const localizedCity = resolveLocalizedCityName(
    property.city,
    property.city_id,
    resolvedCatalog.locations,
    locale,
  )
  const localizedNeighborhood = resolveLocalizedNeighborhoodName(
    property.neighborhood,
    property.neighborhood_id,
    property.city_id,
    resolvedCatalog.locations,
    locale,
  )
  const localizedType = resolveLocalizedPropertyTypeName(
    property.property_type,
    property.property_type_code,
    resolvedCatalog.propertyTypes,
    locale,
  )

  const storedTx = property.translations?.[locale]
  const demoTx = DEMO_PROPERTY_TRANSLATIONS[property.slug]?.[locale] ||
    DEMO_PROPERTY_TRANSLATIONS[property.id]?.[locale]

  const rawTitle = storedTx?.title?.trim() || demoTx?.title || ''
  const title =
    rawTitle && !containsArabicText(rawTitle)
      ? rawTitle
      : !containsArabicText(property.title)
        ? property.title
        : buildFallbackPropertyTitle(
            localizedType,
            localizedCity,
            localizedNeighborhood,
            locale,
          )

  const rawDesc = storedTx?.description?.trim() || demoTx?.description || ''
  const description =
    rawDesc && !containsArabicText(rawDesc)
      ? rawDesc
      : !containsArabicText(property.description)
        ? property.description
        : buildFallbackPropertyDescription(
            localizedType,
            localizedCity,
            localizedNeighborhood,
            property.surface_area,
            locale,
          )

  const rawAddress = storedTx?.address?.trim() || demoTx?.address || ''
  const address =
    rawAddress && !containsArabicText(rawAddress)
      ? rawAddress
      : property.address && !containsArabicText(property.address)
        ? property.address
        : localizedNeighborhood
          ? `${localizedNeighborhood}, ${localizedCity}`
          : localizedCity

  const features =
    storedTx?.features && storedTx.features.length > 0
      ? storedTx.features.map((f) => translateCommonTerm(f, locale)).filter(Boolean)
      : demoTx?.features
        ? demoTx.features
        : property.features.map((f) => translateCommonTerm(f, locale)).filter(Boolean)

  const amenities =
    storedTx?.amenities && storedTx.amenities.length > 0
      ? storedTx.amenities.map((a) => translateCommonTerm(a, locale)).filter(Boolean)
      : demoTx?.amenities
        ? demoTx.amenities
        : property.amenities.map((a) => translateCommonTerm(a, locale)).filter(Boolean)

  return {
    ...property,
    title,
    description,
    property_type: localizedType,
    city: localizedCity,
    neighborhood: localizedNeighborhood,
    address,
    features,
    amenities,
  }
}

export function getLocalizedMapMarker(
  marker: MapPropertyMarker,
  locale: Locale,
  catalog?: Pick<DynamicCatalogData, 'locations' | 'propertyTypes'>,
): MapPropertyMarker {
  if (locale === 'ar') return marker
  const resolvedCatalog = catalog || buildDefaultCatalog('local-demo')
  const localizedCity = resolveLocalizedCityName(
    marker.city,
    marker.city_id ?? null,
    resolvedCatalog.locations,
    locale,
  )
  const localizedNeighborhood = resolveLocalizedNeighborhoodName(
    marker.neighborhood,
    marker.neighborhood_id ?? null,
    marker.city_id ?? null,
    resolvedCatalog.locations,
    locale,
  )
  const localizedType = resolveLocalizedPropertyTypeName(
    marker.property_type,
    marker.property_type_code,
    resolvedCatalog.propertyTypes,
    locale,
  )
  const storedTx = marker.translations?.[locale]
  const demoTx =
    DEMO_PROPERTY_TRANSLATIONS[marker.slug]?.[locale] ||
    DEMO_PROPERTY_TRANSLATIONS[marker.id]?.[locale]

  const rawTitle = storedTx?.title?.trim() || demoTx?.title || ''
  const title =
    rawTitle && !containsArabicText(rawTitle)
      ? rawTitle
      : !containsArabicText(marker.title)
        ? marker.title
        : buildFallbackPropertyTitle(
            localizedType,
            localizedCity,
            localizedNeighborhood,
            locale,
          )

  return {
    ...marker,
    title,
    property_type: localizedType,
    city: localizedCity,
    neighborhood: localizedNeighborhood,
  }
}

export function getLocalizedSiteSettings(
  settings: SiteSettings,
  locale: Locale,
): SiteSettings {
  if (locale === 'ar') return settings
  const tx = settings.translations?.[locale]

  const defaults = {
    fr: {
      agency_name: 'NFAS IMMO',
      address: 'Benslimane, Région Casablanca-Settat, Maroc',
      hero_title: 'Trouvez le bien qui vous correspond en toute confiance',
      hero_subtitle:
        'Nous accompagnons acheteurs, investisseurs et propriétaires à Benslimane, El Mansouria, Bouznika et Casablanca.',
      seo_title: 'NFAS IMMO | Immobilier à Benslimane et sur la côte marocaine',
      seo_description:
        'Découvrez des villas, appartements et terrains à vendre et à louer à Benslimane, El Mansouria et Bouznika avec NFAS IMMO.',
    },
    en: {
      agency_name: 'NFAS IMMO',
      address: 'Benslimane, Casablanca-Settat Region, Morocco',
      hero_title: 'Find the Right Property with Clarity and Confidence',
      hero_subtitle:
        'Supporting homebuyers, investors, and property owners across Benslimane, El Mansouria, Bouznika, and Casablanca.',
      seo_title: 'NFAS IMMO | Real Estate in Benslimane & Coastal Morocco',
      seo_description:
        'Explore curated villas, apartments, and land for sale or rent in Benslimane, El Mansouria, and Bouznika with NFAS IMMO.',
    },
  }[locale]

  const pick = (txVal: string | undefined, origVal: string, fallbackVal: string) => {
    if (txVal && txVal.trim() && !containsArabicText(txVal)) return txVal.trim()
    if (origVal && !containsArabicText(origVal)) return origVal
    return fallbackVal
  }

  return {
    ...settings,
    agency_name: pick(tx?.agency_name, settings.agency_name, defaults.agency_name),
    address: pick(tx?.address, settings.address, defaults.address),
    hero_title: pick(tx?.hero_title, settings.hero_title, defaults.hero_title),
    hero_subtitle: pick(
      tx?.hero_subtitle,
      settings.hero_subtitle,
      defaults.hero_subtitle,
    ),
    seo_title: pick(tx?.seo_title, settings.seo_title, defaults.seo_title),
    seo_description: pick(
      tx?.seo_description,
      settings.seo_description,
      defaults.seo_description,
    ),
  }
}

const DEFAULT_TESTIMONIAL_TRANSLATIONS: Record<
  string,
  {
    fr: { name: string; quote: string; role: string }
    en: { name: string; quote: string; role: string }
  }
> = {
  'placeholder-1': {
    fr: {
      name: 'Exemple avis client (1)',
      quote:
        'Exemple de témoignage remplaçable : informations précises et suivi rigoureux de la première visite jusqu’à la signature.',
      role: 'Exemple acquéreur villa — Benslimane',
    },
    en: {
      name: 'Sample Client Review (1)',
      quote:
        'Replaceable sample testimonial: clear property information and attentive follow-up from the first viewing to closing.',
      role: 'Sample Villa Buyer — Benslimane',
    },
  },
  'placeholder-2': {
    fr: {
      name: 'Exemple avis client (2)',
      quote:
        'Exemple de témoignage remplaçable : présentation soignée du bien et coordination rapide des visites avec les propriétaires.',
      role: 'Exemple propriétaire — El Mansouria',
    },
    en: {
      name: 'Sample Client Review (2)',
      quote:
        'Replaceable sample testimonial: structured property presentation and prompt viewing coordination with owners.',
      role: 'Sample Property Owner — El Mansouria',
    },
  },
  'placeholder-3': {
    fr: {
      name: 'Exemple avis client (3)',
      quote:
        'Exemple de témoignage remplaçable : communication directe par téléphone et WhatsApp avec des réponses claires sur le bien.',
      role: 'Exemple investisseur — Bouznika',
    },
    en: {
      name: 'Sample Client Review (3)',
      quote:
        'Replaceable sample testimonial: direct phone and WhatsApp communication with clear answers on property status.',
      role: 'Sample Investor — Bouznika',
    },
  },
}

export function getLocalizedTestimonial(
  testimonial: Testimonial,
  locale: Locale,
): Testimonial {
  if (locale === 'ar') return testimonial
  const mapped = DEFAULT_TESTIMONIAL_TRANSLATIONS[testimonial.id]?.[locale]
  if (mapped) {
    return {
      ...testimonial,
      ...mapped,
    }
  }
  return {
    ...testimonial,
    name: containsArabicText(testimonial.name)
      ? transliterateArabicToLatin(testimonial.name) ||
        (locale === 'fr' ? 'Client NFAS IMMO' : 'NFAS IMMO Client')
      : testimonial.name,
    quote: containsArabicText(testimonial.quote)
      ? transliterateArabicToLatin(testimonial.quote)
      : testimonial.quote,
    role: containsArabicText(testimonial.role)
      ? transliterateArabicToLatin(testimonial.role)
      : testimonial.role,
  }
}

export type LocalizedTransactionCode =
  | 'sale'
  | 'rent'
  | 'long_term_rent'
  | 'seasonal_rent'

export function resolveTransactionBadgeLabel(
  transactionType: string,
  transactionTypeCode: string | null | undefined,
  transactionTypes: TransactionTypeOption[],
  locale: Locale,
  fallbackDict: Record<string, string>,
): string {
  const code = transactionTypeCode || transactionType
  const matched = transactionTypes.find(
    (tx) => tx.code === code || tx.legacy_code === code,
  )
  if (matched) {
    return getLocalizedTaxonomyName(matched, 'transaction_types', locale)
  }
  return (
    fallbackDict[code] ||
    fallbackDict[transactionType] ||
    fallbackDict.sale ||
    transactionType
  )
}

export function resolveUsageBadgeLabel(
  usageCode: string | null | undefined,
  usages: PropertyUsageOption[],
  locale: Locale,
): string {
  if (!usageCode) return ''
  const matched = usages.find((u) => u.code === usageCode)
  if (matched) return getLocalizedTaxonomyName(matched, 'property_usages', locale)
  return usageCode
}
