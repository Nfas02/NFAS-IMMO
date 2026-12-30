import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import {
  DEFAULT_LOCATIONS,
  buildDefaultCatalog,
  canonicalizePropertyLocation,
  inspectAndRepairPropertyLocation,
  matchesPropertyTypeFilter,
  matchesTransactionFilter,
  resolveCityHierarchy,
} from './catalog-defaults'
import { getAdminCatalog, getPublicCatalog } from './catalog-repository'
import { isValidCoordinatePair } from './geo'
import { atomicWriteJsonFile, isNotFoundError } from './local-store-io'
import {
  computeListingExpiryIso,
  isListingExpired,
  maskPublicPropertyLocation,
} from './permissions'
import {
  assertPersistenceReady,
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getSupabaseEnv,
  isBuildPhase,
} from './supabase-server'
import {
  sanitizePropertyTranslations,
  sanitizeSiteSettingsTranslations,
  slugifyArabicOrLatin,
} from './validation'
import type {
  AdminDashboardStats,
  Inquiry,
  InquiryStatus,
  InquiryType,
  Locale,
  LocationNode,
  LocationVisibility,
  MapPropertiesFilters,
  MapPropertiesResponse,
  MapPropertyMarker,
  PaginatedPropertiesResponse,
  Property,
  PropertySearchParams,
  PropertySpecifications,
  PropertyTranslations,
  SiteSettings,
  SiteSettingsTranslations,
  Testimonial,
} from './types'

interface LocalStoreData {
  properties: Property[]
  inquiries: Inquiry[]
  favorites: Record<string, string[]>
  settings: SiteSettings
  testimonials: Testimonial[]
  catalog?: ReturnType<typeof buildDefaultCatalog>
}

const DATA_DIR = path.join(process.cwd(), 'data')
const STORE_PATH = path.join(DATA_DIR, 'nfas-store.json')

export const PUBLIC_PROPERTY_STATUSES: Property['status'][] = [
  'published',
  'sold',
  'rented',
  'unavailable',
]

export function isLocalPublicPropertyVisible(
  property: Pick<Property, 'status' | 'expires_at'>,
  nowMs = Date.now(),
): boolean {
  return (
    PUBLIC_PROPERTY_STATUSES.includes(property.status) &&
    !isListingExpired(property, nowMs)
  )
}

const REVIEW_PROPERTY_STATUSES: Property['status'][] = [
  'draft',
  'pending_review',
  'under_review',
  'changes_requested',
]

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class FavoritePropertyUnavailableError extends Error {
  constructor(
    message = 'العقار غير موجود أو غير متاح للإضافة إلى المفضلة.',
  ) {
    super(message)
    this.name = 'FavoritePropertyUnavailableError'
  }
}

export class PropertyLocationConflictError extends Error {
  readonly status = 400
  constructor(message: string) {
    super(message)
    this.name = 'PropertyLocationConflictError'
  }
}

export class DatabaseSchemaMigrationError extends Error {
  readonly code = 'MISSING_TRANSLATIONS_COLUMN'
  readonly status = 409
  constructor(
    message = 'عمود translations غير موجود في جدول site_settings داخل Supabase. يرجى تشغيل الملف supabase/migrations/006_phase2_multilingual_i18n.sql في Supabase SQL Editor ثم إعادة المحاولة.',
  ) {
    super(message)
    this.name = 'DatabaseSchemaMigrationError'
  }
}

function isMissingTranslationsColumnError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    Boolean(
      error.message &&
        /translations|column.*does not exist|schema cache/i.test(error.message),
    )
  )
}

const nowIso = () => new Date().toISOString()

function escapePostgrestFilter(value: string): string {
  return value.replace(/[,%()\\"]/g, ' ').trim()
}

function buildDefaultSettings(ts = nowIso()): SiteSettings {
  return {
    id: 1,
    agency_name: 'NFAS IMMO',
    phone: '+212 6 00 00 00 00',
    whatsapp: '212600000000',
    email: 'contact@nfas-immo.ma',
    address: 'بنسليمان، جهة الدار البيضاء - سطات، المغرب',
    hero_title: 'نجد لك المكان المناسب بثقة ووضوح',
    hero_subtitle:
      'نواكب الباحثين عن السكن والاستثمار وملاك العقارات في بنسليمان، المنصورية، بوزنيقة، والدار البيضاء.',
    seo_title: 'NFAS IMMO | عقارات بنسليمان والمناطق الساحلية بالمغرب',
    seo_description:
      'اكتشف فلل، شقق، وأراضٍ للبيع والكراء في بنسليمان والمنصورية وبوزنيقة مع مواكبة عقارية واضحة عبر NFAS IMMO.',
    translations: {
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
    },
    updated_at: ts,
  }
}

function buildDefaultTestimonials(): Testimonial[] {
  return [
    {
      id: 'placeholder-1',
      name: 'نموذج تقييم عميل (1)',
      quote:
        'نموذج تعليق تجريبي قابل للاستبدال: وضوح في المعلومات ومتابعة دقيقة منذ الزيارة الأولى حتى إتمام الإجراءات.',
      role: 'مثال لمشتري فيلا — بنسليمان',
      is_placeholder: true,
      sort_order: 1,
      published: true,
    },
    {
      id: 'placeholder-2',
      name: 'نموذج تقييم عميل (2)',
      quote:
        'نموذج تعليق تجريبي قابل للاستبدال: عرض منظم للعقار وتنسيق سريع للمعاينات مع المالكين.',
      role: 'مثال لمالك عقار — المنصورية',
      is_placeholder: true,
      sort_order: 2,
      published: true,
    },
    {
      id: 'placeholder-3',
      name: 'نموذج تقييم عميل (3)',
      quote:
        'نموذج تعليق تجريبي قابل للاستبدال: تواصل مباشر عبر الهاتف وواتساب وإجابات واضحة حول وضعية العقار.',
      role: 'مثال لمستثمر عقاري — بوزنيقة',
      is_placeholder: true,
      sort_order: 3,
      published: true,
    },
  ]
}

function buildInitialLocalStore(): LocalStoreData {
  const ts = nowIso()
  const expiresAt = computeListingExpiryIso(ts)
  return {
    properties: [
      {
        id: 'demo-villa-benslimane',
        slug: 'demo-villa-benslimane',
        title: 'فيلا عصرية بحديقة ومسبح خاص',
        description:
          'نموذج عرض تجريبي لفيلا عصرية في بنسليمان تتميز بتوزيع داخلي عملي، إضاءة طبيعية واسعة، حديقة محيطة، ومسبح خاص قرب المرافق الأساسية.',
        property_type: 'فلل ومنازل',
        property_type_code: 'villa',
        property_usage_code: 'residential',
        transaction_type: 'sale',
        transaction_type_code: 'sale',
        price: 2850000,
        currency: 'MAD',
        city: 'بنسليمان',
        neighborhood: 'طريق الغابة',
        address: 'بنسليمان، جهة الدار البيضاء - سطات',
        location_id: 'loc-nh-bs-3',
        region_id: 'loc-reg-06',
        province_id: 'loc-prov-benslimane',
        city_id: 'loc-city-benslimane',
        neighborhood_id: 'loc-nh-bs-3',
        location_visibility: 'exact',
        surface_area: 720,
        bedrooms: 4,
        bathrooms: 3,
        features: ['مسبح خاص', 'حديقة مشجرة', 'مرآب للسيارات', 'إضاءة طبيعية'],
        amenities: ['قرب الغابة', 'حي سكني هادئ', 'قرب المرافق'],
        specifications: {
          bedrooms: 4,
          bathrooms: 3,
          garden: true,
          pool: true,
          parking: true,
          legal_tenure: 'titre_foncier',
        },
        translations: {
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
        images: ['/images/villa-benslimane.jpg', '/images/about-interior.jpg'],
        latitude: 33.6167,
        longitude: -7.1167,
        status: 'published',
        published_at: ts,
        expires_at: expiresAt,
        renewal_count: 0,
        is_demo: true,
        featured: true,
        verified: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'demo-apartment-mansouria',
        slug: 'demo-apartment-mansouria',
        title: 'شقة راقية بإطلالة بحرية في المنصورية',
        description:
          'نموذج عرض تجريبي لشقة مشرقة قرب الساحل بالمنصورية، تضم شرفة واسعة، صالوناً مفتوحاً، وثلاث غرف نوم بتشطيب حديث مناسب للسكن أو المصيف.',
        property_type: 'شقق سكنية',
        property_type_code: 'apartment',
        property_usage_code: 'residential',
        transaction_type: 'sale',
        transaction_type_code: 'sale',
        price: 980000,
        currency: 'MAD',
        city: 'المنصورية',
        neighborhood: 'شاطئ المنصورية',
        address: 'المنصورية، إقليم بنسليمان',
        location_id: 'loc-nh-mn-1',
        region_id: 'loc-reg-06',
        province_id: 'loc-prov-benslimane',
        city_id: 'loc-city-mansouria',
        neighborhood_id: 'loc-nh-mn-1',
        location_visibility: 'exact',
        surface_area: 118,
        bedrooms: 3,
        bathrooms: 2,
        features: ['إطلالة بحرية', 'شرفة واسعة', 'مطبخ مجهز', 'مصعد'],
        amenities: ['قرب الشاطئ', 'إقامة محروسة', 'موقف سيارات'],
        specifications: {
          bedrooms: 3,
          bathrooms: 2,
          elevator: true,
          parking: true,
          legal_tenure: 'titre_foncier',
        },
        translations: {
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
        images: ['/images/apartment-mansouria.jpg'],
        latitude: 33.7436,
        longitude: -7.3025,
        status: 'published',
        published_at: ts,
        expires_at: expiresAt,
        renewal_count: 0,
        is_demo: true,
        featured: true,
        verified: true,
        created_at: ts,
        updated_at: ts,
      },
      {
        id: 'demo-land-bouznika',
        slug: 'demo-land-bouznika',
        title: 'قطعة أرض سكنية في موقع هادئ ببوزنيقة',
        description:
          'نموذج عرض تجريبي لقطعة أرض محفظة مخصصة للبناء السكني في موقع هادئ ببوزنيقة، مع طريق معبد وسهولة الوصول إلى المحاور الرئيسية.',
        property_type: 'أراضٍ',
        property_type_code: 'buildable_land',
        property_usage_code: 'residential',
        transaction_type: 'sale',
        transaction_type_code: 'sale',
        price: 620000,
        currency: 'MAD',
        city: 'بوزنيقة',
        neighborhood: 'حي الرياض',
        address: 'بوزنيقة، إقليم بنسليمان',
        location_id: 'loc-nh-bz-2',
        region_id: 'loc-reg-06',
        province_id: 'loc-prov-benslimane',
        city_id: 'loc-city-bouznika',
        neighborhood_id: 'loc-nh-bz-2',
        location_visibility: 'exact',
        surface_area: 450,
        bedrooms: 0,
        bathrooms: 0,
        features: ['أرض محفظة', 'طريق معبد', 'واجهة مشمسة'],
        amenities: ['قرب الطريق السيار', 'منطقة سكنية نامية'],
        specifications: {
          legal_tenure: 'titre_foncier',
        },
        translations: {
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
        images: ['/images/land-bouznika.jpg'],
        latitude: 33.7894,
        longitude: -7.1597,
        status: 'published',
        published_at: ts,
        expires_at: expiresAt,
        renewal_count: 0,
        is_demo: true,
        featured: true,
        verified: false,
        created_at: ts,
        updated_at: ts,
      },
    ],
    inquiries: [],
    favorites: {},
    settings: buildDefaultSettings(ts),
    testimonials: buildDefaultTestimonials(),
    catalog: buildDefaultCatalog('local-demo'),
  }
}

function getMergedStoreLocations(parsed?: LocalStoreData): LocationNode[] {
  const existing = Array.isArray(parsed?.catalog?.locations)
    ? parsed.catalog.locations
    : []
  if (existing.length === 0) return DEFAULT_LOCATIONS
  const merged = [...existing]
  const seenIds = new Set(existing.map((l) => l.id))
  for (const def of DEFAULT_LOCATIONS) {
    if (!seenIds.has(def.id)) {
      merged.push(def)
      seenIds.add(def.id)
    }
  }
  return merged
}

function enrichLegacyLocalProperty(
  prop: Property,
  locations: LocationNode[] = DEFAULT_LOCATIONS,
): Property {
  const defaults = buildDefaultCatalog('local-demo')
  const patched: Property = { ...prop }

  if (!patched.property_type_code) {
    const match = defaults.propertyTypes.find(
      (pt) =>
        pt.code === patched.property_type ||
        pt.name_ar === patched.property_type ||
        pt.legacy_labels.includes(patched.property_type),
    )
    if (match) patched.property_type_code = match.code
  }

  if (!patched.transaction_type_code) {
    patched.transaction_type_code =
      patched.transaction_type === 'rent' ? 'long_term_rent' : 'sale'
  }

  if (!patched.location_visibility) {
    patched.location_visibility = 'exact'
  }

  if (
    patched.city ||
    patched.city_id ||
    patched.neighborhood_id ||
    patched.province_id ||
    patched.region_id
  ) {
    const repaired = inspectAndRepairPropertyLocation(locations, {
      region_id: patched.region_id,
      province_id: patched.province_id,
      city_id: patched.city_id,
      neighborhood_id: patched.neighborhood_id,
      city: patched.city,
      neighborhood: patched.neighborhood,
    })
    patched.region_id = repaired.region_id || null
    patched.province_id = repaired.province_id || null
    patched.city_id = repaired.city_id || null
    patched.neighborhood_id = repaired.neighborhood_id || null
    if (repaired.city) patched.city = repaired.city
    if (repaired.neighborhood || repaired.hadConflict) {
      patched.neighborhood = repaired.neighborhood
    }
    patched.location_id =
      patched.neighborhood_id ||
      patched.city_id ||
      patched.province_id ||
      patched.region_id ||
      patched.location_id ||
      null
  }

  return patched
}

async function readLocalStore(): Promise<LocalStoreData> {
  assertPersistenceReady()
  if (isBuildPhase()) {
    return buildInitialLocalStore()
  }
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8')
    const parsed = JSON.parse(raw) as LocalStoreData
    const locations = getMergedStoreLocations(parsed)
    parsed.properties = (parsed.properties || []).map((p) =>
      enrichLegacyLocalProperty(p, locations),
    )
    return parsed
  } catch (err) {
    if (!isNotFoundError(err)) {
      console.error('Failed to read local store without overwriting:', err)
      throw err
    }
    const initial = buildInitialLocalStore()
    await atomicWriteJsonFile(STORE_PATH, initial)
    return initial
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  assertPersistenceReady()
  await atomicWriteJsonFile(STORE_PATH, data)
}

function mapSupabaseProperty(row: Record<string, unknown>): Property {
  const vis = String(row.location_visibility || 'exact') as LocationVisibility
  return {
    id: String(row.id ?? ''),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    property_type: String(row.property_type ?? 'فلل ومنازل'),
    property_type_code: row.property_type_code
      ? String(row.property_type_code)
      : null,
    property_usage_code: row.property_usage_code
      ? String(row.property_usage_code)
      : null,
    transaction_type: row.transaction_type === 'rent' ? 'rent' : 'sale',
    transaction_type_code: row.transaction_type_code
      ? String(row.transaction_type_code)
      : row.transaction_type === 'rent'
        ? 'long_term_rent'
        : 'sale',
    price: Number(row.price ?? 0),
    currency: 'MAD',
    city: String(row.city ?? row.location ?? ''),
    neighborhood: String(row.neighborhood ?? ''),
    address: String(row.address ?? ''),
    location_id: row.location_id ? String(row.location_id) : null,
    region_id: row.region_id ? String(row.region_id) : null,
    province_id: row.province_id ? String(row.province_id) : null,
    city_id: row.city_id ? String(row.city_id) : null,
    neighborhood_id: row.neighborhood_id ? String(row.neighborhood_id) : null,
    location_visibility:
      vis === 'approximate' || vis === 'city_only' ? vis : 'exact',
    surface_area: Number(row.surface_area ?? row.area ?? 0),
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    features: Array.isArray(row.features) ? row.features.map(String) : [],
    amenities: Array.isArray(row.amenities) ? row.amenities.map(String) : [],
    specifications:
      row.specifications && typeof row.specifications === 'object'
        ? (row.specifications as PropertySpecifications)
        : {},
    translations:
      row.translations && typeof row.translations === 'object'
        ? (sanitizePropertyTranslations(row.translations) as PropertyTranslations)
        : undefined,
    images: Array.isArray(row.images) ? row.images.map(String) : [],
    latitude:
      row.latitude !== null && row.latitude !== undefined
        ? Number(row.latitude)
        : null,
    longitude:
      row.longitude !== null && row.longitude !== undefined
        ? Number(row.longitude)
        : null,
    status: (row.status as Property['status']) || 'draft',
    owner_id: row.owner_id ? String(row.owner_id) : null,
    publisher_role: (row.publisher_role as Property['publisher_role']) ?? null,
    published_at: row.published_at ? String(row.published_at) : null,
    expires_at: row.expires_at ? String(row.expires_at) : null,
    expiry_reminder_sent_at: row.expiry_reminder_sent_at
      ? String(row.expiry_reminder_sent_at)
      : null,
    renewed_at: row.renewed_at ? String(row.renewed_at) : null,
    renewal_count: Number(row.renewal_count ?? 0),
    last_approved_at: row.last_approved_at ? String(row.last_approved_at) : null,
    last_approved_by: row.last_approved_by ? String(row.last_approved_by) : null,
    rejection_reason: row.rejection_reason ? String(row.rejection_reason) : '',
    is_demo: Boolean(row.is_demo),
    featured: Boolean(row.featured),
    verified: Boolean(row.verified),
    created_at: String(row.created_at ?? nowIso()),
    updated_at: String(row.updated_at ?? nowIso()),
  }
}

function applyPropertyFilters(
  items: Property[],
  params: PropertySearchParams,
  propertyTypes = buildDefaultCatalog('local-demo').propertyTypes,
  locations: LocationNode[] = DEFAULT_LOCATIONS,
): Property[] {
  const q = params.q?.trim().toLowerCase() || ''

  const cityNameFilter = params.city?.trim() || ''
  const matchingCityIdsByName =
    !params.cityId && cityNameFilter
      ? new Set(
          locations
            .filter(
              (l) =>
                l.location_type === 'city_commune' &&
                (l.name_ar === cityNameFilter ||
                  l.name_fr.toLowerCase() === cityNameFilter.toLowerCase() ||
                  (l.name_en || '').toLowerCase() === cityNameFilter.toLowerCase() ||
                  l.slug.toLowerCase() === cityNameFilter.toLowerCase()),
            )
            .map((l) => l.id),
        )
      : null

  const nhNameFilter = params.neighborhood?.trim() || ''
  const matchingNhIdsByName =
    !params.neighborhoodId && nhNameFilter
      ? new Set(
          locations
            .filter(
              (l) =>
                l.location_type === 'neighborhood' &&
                (l.name_ar === nhNameFilter ||
                  l.name_fr.toLowerCase() === nhNameFilter.toLowerCase() ||
                  (l.name_en || '').toLowerCase() === nhNameFilter.toLowerCase() ||
                  l.slug.toLowerCase() === nhNameFilter.toLowerCase()),
            )
            .map((l) => l.id),
            )
      : null

  return items.filter((item) => {
    if (q) {
      const frTitle = item.translations?.fr?.title || ''
      const frDesc = item.translations?.fr?.description || ''
      const enTitle = item.translations?.en?.title || ''
      const enDesc = item.translations?.en?.description || ''
      const haystack =
        `${item.title} ${item.description} ${frTitle} ${frDesc} ${enTitle} ${enDesc} ${item.city} ${item.neighborhood} ${item.property_type}`.toLowerCase()
      if (!haystack.includes(q)) return false
    }
    if (params.type && !matchesPropertyTypeFilter(item, params.type, propertyTypes)) {
      return false
    }
    if (params.usage && item.property_usage_code !== params.usage) {
      return false
    }
    if (params.regionId && item.region_id !== params.regionId) return false
    if (params.provinceId && item.province_id !== params.provinceId) return false
    if (params.cityId) {
      if (item.city_id !== params.cityId) return false
    } else if (cityNameFilter) {
      const idMatch =
        item.city_id && matchingCityIdsByName?.has(item.city_id)
      const strMatch = item.city === cityNameFilter
      if (!idMatch && !strMatch) return false
    }
    if (params.neighborhoodId) {
      if (item.neighborhood_id !== params.neighborhoodId) return false
    } else if (nhNameFilter) {
      const idMatch =
        item.neighborhood_id && matchingNhIdsByName?.has(item.neighborhood_id)
      const strMatch = item.neighborhood === nhNameFilter
      if (!idMatch && !strMatch) return false
    }
    if (params.transaction && !matchesTransactionFilter(item, params.transaction)) {
      return false
    }
    if (
      params.minPrice !== null &&
      params.minPrice !== undefined &&
      item.price < params.minPrice
    ) {
      return false
    }
    if (
      params.maxPrice !== null &&
      params.maxPrice !== undefined &&
      item.price > params.maxPrice
    ) {
      return false
    }
    if (
      params.minArea !== null &&
      params.minArea !== undefined &&
      item.surface_area < params.minArea
    ) {
      return false
    }
    if (
      params.bedrooms !== null &&
      params.bedrooms !== undefined &&
      item.bedrooms < params.bedrooms
    ) {
      return false
    }
    if (
      params.bathrooms !== null &&
      params.bathrooms !== undefined &&
      item.bathrooms < params.bathrooms
    ) {
      return false
    }
    if (params.featured && !item.featured) return false
    return true
  })
}

function sortProperties(
  items: Property[],
  sort: PropertySearchParams['sort'] = 'newest',
): Property[] {
  const copy = [...items]
  copy.sort((a, b) => {
    if (sort === 'price_asc') return a.price - b.price
    if (sort === 'price_desc') return b.price - a.price
    if (sort === 'area_desc') return b.surface_area - a.surface_area
    // default: featured first, then newest
    if (a.featured !== b.featured) return a.featured ? -1 : 1
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })
  return copy
}

export async function listPublicProperties(
  params: PropertySearchParams = {},
): Promise<PaginatedPropertiesResponse> {
  const mode = assertPersistenceReady()
  const page = Math.max(1, params.page || 1)
  const limit = Math.min(48, Math.max(1, params.limit || 12))

  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      throw new Error('تعذر تهيئة اتصال قاعدة البيانات لتحميل العقارات.')
    }

    const catalog = await getPublicCatalog().catch(() =>
      buildDefaultCatalog('supabase'),
    )
    let query = supabase
      .from('properties')
      .select('*', { count: 'exact' })
      .in('status', PUBLIC_PROPERTY_STATUSES)

    if (params.q && params.q.trim()) {
      const safeQ = escapePostgrestFilter(params.q)
      if (safeQ) {
        query = query.or(
          `title.ilike.%${safeQ}%,description.ilike.%${safeQ}%,city.ilike.%${safeQ}%,neighborhood.ilike.%${safeQ}%,property_type.ilike.%${safeQ}%`,
        )
      }
    }

    if (params.regionId) query = query.eq('region_id', params.regionId)
    if (params.provinceId) query = query.eq('province_id', params.provinceId)
    if (params.cityId) {
      query = query.eq('city_id', params.cityId)
    } else if (params.city) {
      const resolved = resolveCityHierarchy(catalog.locations, {
        cityName: params.city,
        provinceId: params.provinceId,
        regionId: params.regionId,
      })
      if (resolved.cityNode) {
        const arName = escapePostgrestFilter(resolved.cityNode.name_ar)
        query = query.or(`city_id.eq.${resolved.cityNode.id},city.eq.${arName}`)
      } else {
        query = query.eq('city', params.city)
      }
    }
    if (params.neighborhoodId) {
      query = query.eq('neighborhood_id', params.neighborhoodId)
    } else if (params.neighborhood) {
      const cleanNh = params.neighborhood.trim().toLowerCase()
      const matchedNh = catalog.locations.find(
        (l) =>
          l.location_type === 'neighborhood' &&
          (l.name_ar === params.neighborhood?.trim() ||
            l.name_fr.toLowerCase() === cleanNh ||
            (l.name_en || '').toLowerCase() === cleanNh),
      )
      if (matchedNh) {
        query = query.or(
          `neighborhood_id.eq.${matchedNh.id},neighborhood.eq.${escapePostgrestFilter(matchedNh.name_ar)}`,
        )
      } else {
        query = query.eq('neighborhood', params.neighborhood)
      }
    }
    if (params.usage) query = query.eq('property_usage_code', params.usage)

    if (params.type && params.type.trim()) {
      const cleanType = escapePostgrestFilter(params.type)
      const matched = catalog.propertyTypes.find(
        (pt) =>
          pt.code === cleanType ||
          pt.name_ar === cleanType ||
          pt.legacy_labels.includes(cleanType),
      )
      if (matched) {
        const labels = Array.from(
          new Set([matched.name_ar, ...matched.legacy_labels].map(escapePostgrestFilter).filter(Boolean)),
        )
        const clauses = [
          `property_type_code.eq.${matched.code}`,
          ...labels.map((lbl) => `property_type.eq.${lbl}`),
        ]
        query = query.or(clauses.join(','))
      } else {
        query = query.or(
          `property_type_code.eq.${cleanType},property_type.eq.${cleanType}`,
        )
      }
    }

    if (params.transaction) {
      const tx = escapePostgrestFilter(params.transaction)
      if (tx === 'sale' || tx === 'rent') {
        query = query.eq('transaction_type', tx)
      } else if (tx === 'long_term_rent') {
        query = query.or(
          'transaction_type_code.eq.long_term_rent,and(transaction_type_code.is.null,transaction_type.eq.rent)',
        )
      } else {
        query = query.eq('transaction_type_code', tx)
      }
    }

    if (params.minPrice !== null && params.minPrice !== undefined) {
      query = query.gte('price', params.minPrice)
    }
    if (params.maxPrice !== null && params.maxPrice !== undefined) {
      query = query.lte('price', params.maxPrice)
    }
    if (params.minArea !== null && params.minArea !== undefined) {
      query = query.gte('surface_area', params.minArea)
    }
    if (params.bedrooms !== null && params.bedrooms !== undefined) {
      query = query.gte('bedrooms', params.bedrooms)
    }
    if (params.bathrooms !== null && params.bathrooms !== undefined) {
      query = query.gte('bathrooms', params.bathrooms)
    }
    if (params.featured) {
      query = query.eq('featured', true)
    }

    if (params.sort === 'price_asc') {
      query = query.order('price', { ascending: true })
    } else if (params.sort === 'price_desc') {
      query = query.order('price', { ascending: false })
    } else if (params.sort === 'area_desc') {
      query = query.order('surface_area', { ascending: false })
    } else {
      query = query
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false })
    }

    const start = (page - 1) * limit
    const { data, count, error } = await query.range(start, start + limit - 1)

    if (error) {
      throw new Error(`تعذر تحميل قائمة العقارات: ${error.message}`)
    }

    const total = count ?? 0
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const items = (data || []).map((row) =>
      maskPublicPropertyLocation(
        mapSupabaseProperty(row as Record<string, unknown>),
      ),
    )

    return {
      items,
      total,
      page: safePage,
      limit,
      totalPages,
      mode,
    }
  }

  const store = await readLocalStore()
  const propertyTypes =
    store.catalog?.propertyTypes || buildDefaultCatalog('local-demo').propertyTypes
  const locations = getMergedStoreLocations(store)
  const allPublished = store.properties.filter((p) =>
    isLocalPublicPropertyVisible(p),
  )

  const filtered = sortProperties(
    applyPropertyFilters(allPublished, params, propertyTypes, locations),
    params.sort,
  )
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const safePage = Math.min(page, totalPages)
  const start = (safePage - 1) * limit
  const items = filtered
    .slice(start, start + limit)
    .map(maskPublicPropertyLocation)

  return {
    items,
    total,
    page: safePage,
    limit,
    totalPages,
    mode,
  }
}

export async function listPublicPropertiesByIds(
  ids: string[],
): Promise<{
  items: Property[]
  missingIds: string[]
  mode: 'supabase' | 'local-demo'
}> {
  const mode = assertPersistenceReady()
  const uniqueIds = Array.from(
    new Set(ids.map((id) => id.trim()).filter(Boolean)),
  ).slice(0, 50)

  if (uniqueIds.length === 0) {
    return { items: [], missingIds: [], mode }
  }

  const byId = new Map<string, Property>()

  if (mode === 'supabase') {
    const validUuidIds = uniqueIds.filter((id) => UUID_REGEX.test(id))
    if (validUuidIds.length > 0) {
      const supabase = await createSupabaseServerClient()
      if (!supabase) {
        throw new Error('تعذر الاتصال بقاعدة البيانات لتحميل العقارات.')
      }
      const { data, error } = await supabase
        .from('properties')
        .select('*')
        .in('id', validUuidIds)
        .in('status', PUBLIC_PROPERTY_STATUSES)

      if (error) {
        throw new Error(`تعذر تحميل العقارات المطلوبة: ${error.message}`)
      }
      for (const row of data || []) {
        const mapped = maskPublicPropertyLocation(
          mapSupabaseProperty(row as Record<string, unknown>),
        )
        byId.set(mapped.id, mapped)
      }
    }
  } else {
    const store = await readLocalStore()
    for (const prop of store.properties) {
      if (isLocalPublicPropertyVisible(prop)) {
        byId.set(prop.id, maskPublicPropertyLocation(prop))
      }
    }
  }

  const items: Property[] = []
  const missingIds: string[] = []
  for (const id of uniqueIds) {
    const match = byId.get(id)
    if (match) {
      items.push(match)
    } else {
      missingIds.push(id)
    }
  }

  return { items, missingIds, mode }
}

const PUBLIC_MAP_COLUMNS =
  'id, slug, title, property_type, property_type_code, transaction_type, transaction_type_code, price, currency, city, neighborhood, location_visibility, surface_area, bedrooms, bathrooms, images, latitude, longitude, status, is_demo, featured, verified, created_at'

const PUBLIC_MAP_COLUMNS_EXTENDED = `${PUBLIC_MAP_COLUMNS}, city_id, neighborhood_id, translations`

function toMapPropertyMarker(row: Record<string, unknown>): MapPropertyMarker | null {
  const visibility = (String(row.location_visibility || 'exact') as LocationVisibility)
  if (visibility === 'city_only') {
    return null
  }

  let lat =
    row.latitude !== null && row.latitude !== undefined
      ? Number(row.latitude)
      : null
  let lng =
    row.longitude !== null && row.longitude !== undefined
      ? Number(row.longitude)
      : null

  if (!isValidCoordinatePair(lat, lng)) {
    return null
  }

  if (visibility === 'approximate' && lat !== null && lng !== null) {
    lat = Number((Math.round(lat * 200) / 200).toFixed(4))
    lng = Number((Math.round(lng * 200) / 200).toFixed(4))
  }

  const rawImages = Array.isArray(row.images) ? row.images.map(String) : []
  const coverImage =
    rawImages.find((img) => img.trim().length > 0) ||
    '/images/villa-benslimane.jpg'

  const parsedTranslations = row.translations
    ? sanitizePropertyTranslations(row.translations)
    : undefined

  return {
    id: String(row.id ?? ''),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    property_type: String(row.property_type ?? 'فلل ومنازل'),
    property_type_code: row.property_type_code
      ? String(row.property_type_code)
      : null,
    transaction_type: row.transaction_type === 'rent' ? 'rent' : 'sale',
    transaction_type_code: row.transaction_type_code
      ? String(row.transaction_type_code)
      : null,
    price: Number(row.price ?? 0),
    currency: 'MAD',
    city: String(row.city ?? row.location ?? ''),
    neighborhood: String(row.neighborhood ?? ''),
    city_id: row.city_id ? String(row.city_id) : null,
    neighborhood_id: row.neighborhood_id ? String(row.neighborhood_id) : null,
    translations:
      parsedTranslations && Object.keys(parsedTranslations).length > 0
        ? parsedTranslations
        : undefined,
    location_visibility: visibility,
    surface_area: Number(row.surface_area ?? row.area ?? 0),
    bedrooms: Number(row.bedrooms ?? 0),
    bathrooms: Number(row.bathrooms ?? 0),
    cover_image: coverImage,
    latitude: lat as number,
    longitude: lng as number,
    status: (row.status as Property['status']) || 'published',
    is_demo: Boolean(row.is_demo),
    featured: Boolean(row.featured),
    verified: Boolean(row.verified),
  }
}

export async function listMapProperties(
  filters: MapPropertiesFilters = {},
): Promise<MapPropertiesResponse> {
  const mode = assertPersistenceReady()
  let rows: Record<string, unknown>[] = []

  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      throw new Error('تعذر تهيئة اتصال قاعدة البيانات للخريطة.')
    }
    const catalog = await getPublicCatalog().catch(() =>
      buildDefaultCatalog('supabase'),
    )

    const runMapBatch = async (columns: string, from: number, batchSize: number) => {
      let query = supabase
        .from('properties')
        .select(columns)
        .in('status', PUBLIC_PROPERTY_STATUSES)
        .order('featured', { ascending: false })
        .order('created_at', { ascending: false })
        .range(from, from + batchSize - 1)

      if (filters.regionId) query = query.eq('region_id', filters.regionId)
      if (filters.provinceId) query = query.eq('province_id', filters.provinceId)
      if (filters.cityId) {
        query = query.eq('city_id', filters.cityId)
      } else if (filters.city) {
        const resolved = resolveCityHierarchy(catalog.locations, {
          cityName: filters.city,
          provinceId: filters.provinceId,
          regionId: filters.regionId,
        })
        if (resolved.cityNode) {
          query = query.or(
            `city_id.eq.${resolved.cityNode.id},city.eq.${escapePostgrestFilter(resolved.cityNode.name_ar)}`,
          )
        } else {
          query = query.eq('city', filters.city)
        }
      }
      if (filters.neighborhoodId) {
        query = query.eq('neighborhood_id', filters.neighborhoodId)
      } else if (filters.neighborhood) {
        const cleanNh = filters.neighborhood.trim().toLowerCase()
        const matchedNh = catalog.locations.find(
          (l) =>
            l.location_type === 'neighborhood' &&
            (l.name_ar === filters.neighborhood?.trim() ||
              l.name_fr.toLowerCase() === cleanNh ||
              (l.name_en || '').toLowerCase() === cleanNh),
        )
        if (matchedNh) {
          query = query.or(
            `neighborhood_id.eq.${matchedNh.id},neighborhood.eq.${escapePostgrestFilter(matchedNh.name_ar)}`,
          )
        } else {
          query = query.eq('neighborhood', filters.neighborhood)
        }
      }

      if (filters.type) {
        const cleanType = escapePostgrestFilter(filters.type)
        const matched = catalog.propertyTypes.find(
          (pt) =>
            pt.code === cleanType ||
            pt.name_ar === cleanType ||
            pt.legacy_labels.includes(cleanType),
        )
        if (matched) {
          const labels = Array.from(
            new Set([matched.name_ar, ...matched.legacy_labels].map(escapePostgrestFilter).filter(Boolean)),
          )
          query = query.or(
            [
              `property_type_code.eq.${matched.code}`,
              ...labels.map((lbl) => `property_type.eq.${lbl}`),
            ].join(','),
          )
        } else {
          query = query.or(
            `property_type_code.eq.${cleanType},property_type.eq.${cleanType}`,
          )
        }
      }

      if (filters.transaction) {
        const tx = escapePostgrestFilter(filters.transaction)
        if (tx === 'sale' || tx === 'rent') {
          query = query.eq('transaction_type', tx)
        } else if (tx === 'long_term_rent') {
          query = query.or(
            'transaction_type_code.eq.long_term_rent,and(transaction_type_code.is.null,transaction_type.eq.rent)',
          )
        } else {
          query = query.eq('transaction_type_code', tx)
        }
      }
      if (filters.minPrice !== null && filters.minPrice !== undefined) {
        query = query.gte('price', filters.minPrice)
      }
      if (filters.maxPrice !== null && filters.maxPrice !== undefined) {
        query = query.lte('price', filters.maxPrice)
      }

      return query
    }

    const batchSize = 1000
    let from = 0
    let useLegacyColumns = false
    while (true) {
      let { data, error } = await runMapBatch(
        useLegacyColumns ? PUBLIC_MAP_COLUMNS : PUBLIC_MAP_COLUMNS_EXTENDED,
        from,
        batchSize,
      )
      if (error && !useLegacyColumns && isMissingTranslationsColumnError(error)) {
        useLegacyColumns = true
        const fallbackRes = await runMapBatch(PUBLIC_MAP_COLUMNS, from, batchSize)
        data = fallbackRes.data
        error = fallbackRes.error
      }
      if (error) {
        throw new Error(error.message)
      }
      const batch = (data || []) as unknown as Record<string, unknown>[]
      rows.push(...batch)
      if (batch.length < batchSize) break
      from += batchSize
    }
  } else {
    const store = await readLocalStore()
    const propertyTypes =
      store.catalog?.propertyTypes || buildDefaultCatalog('local-demo').propertyTypes
    const locations = getMergedStoreLocations(store)
    const filtered = sortProperties(
      applyPropertyFilters(
        store.properties.filter((p) => isLocalPublicPropertyVisible(p)),
        {
          regionId: filters.regionId,
          provinceId: filters.provinceId,
          cityId: filters.cityId,
          neighborhoodId: filters.neighborhoodId,
          city: filters.city,
          neighborhood: filters.neighborhood,
          type: filters.type,
          transaction: filters.transaction,
          minPrice: filters.minPrice,
          maxPrice: filters.maxPrice,
        },
        propertyTypes,
        locations,
      ),
      'newest',
    )
    rows = filtered as unknown as Record<string, unknown>[]
  }

  const items: MapPropertyMarker[] = []
  let totalWithoutCoordinates = 0

  for (const row of rows) {
    const marker = toMapPropertyMarker(row)
    if (marker) {
      items.push(marker)
    } else {
      totalWithoutCoordinates += 1
    }
  }

  return {
    items,
    total: items.length,
    totalWithoutCoordinates,
    mode,
  }
}

export async function getPublicPropertyBySlug(slug: string): Promise<{
  property: Property | null
  similar: Property[]
}> {
  const mode = assertPersistenceReady()
  const decoded = decodeURIComponent(slug)

  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      throw new Error('تعذر الاتصال بقاعدة البيانات لتحميل العقار.')
    }

    let targetRow: Record<string, unknown> | null = null
    const { data: bySlug } = await supabase
      .from('properties')
      .select('*')
      .eq('slug', decoded)
      .in('status', PUBLIC_PROPERTY_STATUSES)
      .maybeSingle()

    if (bySlug) {
      targetRow = bySlug as Record<string, unknown>
    } else if (UUID_REGEX.test(decoded)) {
      const { data: byId } = await supabase
        .from('properties')
        .select('*')
        .eq('id', decoded)
        .in('status', PUBLIC_PROPERTY_STATUSES)
        .maybeSingle()
      if (byId) targetRow = byId as Record<string, unknown>
    }

    if (!targetRow) {
      return { property: null, similar: [] }
    }

    const property = maskPublicPropertyLocation(mapSupabaseProperty(targetRow))
    const { data: candidateRows } = await supabase
      .from('properties')
      .select('*')
      .in('status', PUBLIC_PROPERTY_STATUSES)
      .neq('id', property.id)
      .order('featured', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(12)

    const similar = (candidateRows || [])
      .map((r) => maskPublicPropertyLocation(mapSupabaseProperty(r as Record<string, unknown>)))
      .sort((a, b) => {
        const scoreA =
          (a.city === property.city ? 2 : 0) +
          (a.property_type === property.property_type ? 2 : 0)
        const scoreB =
          (b.city === property.city ? 2 : 0) +
          (b.property_type === property.property_type ? 2 : 0)
        return scoreB - scoreA
      })
      .slice(0, 3)

    return { property, similar }
  }

  const store = await readLocalStore()
  const allPublished = store.properties.filter((p) =>
    isLocalPublicPropertyVisible(p),
  )

  const rawProperty =
    allPublished.find((p) => p.slug === decoded || p.id === decoded) || null

  if (!rawProperty) {
    return { property: null, similar: [] }
  }

  const property = maskPublicPropertyLocation(rawProperty)
  const similar = allPublished
    .filter((p) => p.id !== property.id)
    .sort((a, b) => {
      const scoreA =
        (a.city === property.city ? 2 : 0) +
        (a.property_type === property.property_type ? 2 : 0)
      const scoreB =
        (b.city === property.city ? 2 : 0) +
        (b.property_type === property.property_type ? 2 : 0)
      return scoreB - scoreA
    })
    .slice(0, 3)
    .map(maskPublicPropertyLocation)

  return { property, similar }
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    if (supabase) {
      const { data } = await supabase
        .from('site_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle()
      if (data) {
        const raw = data as Record<string, unknown>
        return {
          ...(raw as unknown as SiteSettings),
          translations:
            raw.translations && typeof raw.translations === 'object'
              ? (sanitizeSiteSettingsTranslations(
                  raw.translations,
                ) as SiteSettingsTranslations)
              : undefined,
        }
      }
    }
    return buildDefaultSettings()
  }
  if (isBuildPhase()) {
    return buildDefaultSettings()
  }
  const store = await readLocalStore()
  return store.settings
}

export async function listTestimonials(): Promise<Testimonial[]> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    if (supabase) {
      const { data } = await supabase
        .from('testimonials')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true })
      if (data && data.length > 0) {
        return data as Testimonial[]
      }
    }
    return buildDefaultTestimonials()
  }
  if (isBuildPhase()) {
    return buildDefaultTestimonials()
  }
  const store = await readLocalStore()
  return store.testimonials.filter((t) => t.published)
}

export async function createInquiry(input: {
  customer_name: string
  email: string
  phone: string
  property_id: string | null
  property_title: string
  message: string
  inquiry_type: InquiryType
  property_type?: string
  region_id?: string | null
  province_id?: string | null
  city_id?: string | null
  neighborhood_id?: string | null
  city?: string
  neighborhood?: string
  surface_area?: number | null
  asking_price?: number | null
  images?: string[]
}): Promise<Inquiry> {
  const mode = assertPersistenceReady()
  const ts = nowIso()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (client) {
      const baseInsert = {
        customer_name: input.customer_name,
        email: input.email,
        phone: input.phone,
        property_id: input.property_id,
        property_title: input.property_title,
        message: input.message,
        inquiry_type: input.inquiry_type,
        status: 'new',
        property_type: input.property_type || '',
        city: input.city || '',
        neighborhood: input.neighborhood || '',
        surface_area: input.surface_area ?? null,
        asking_price: input.asking_price ?? null,
        images: input.images || [],
      }
      const extendedInsert = {
        ...baseInsert,
        region_id: input.region_id || null,
        province_id: input.province_id || null,
        city_id: input.city_id || null,
        neighborhood_id: input.neighborhood_id || null,
      }

      let { data, error } = await client
        .from('inquiries')
        .insert(extendedInsert)
        .select('*')
        .single()

      if (
        error &&
        (error.code === '42703' ||
          error.code === 'PGRST204' ||
          /region_id|province_id|city_id|neighborhood_id|column.*does not exist/i.test(
            error.message || '',
          ))
      ) {
        const retry = await client
          .from('inquiries')
          .insert(baseInsert)
          .select('*')
          .single()
        data = retry.data
        error = retry.error
      }

      if (error) {
        throw new Error(error.message)
      }
      if (data) {
        return data as Inquiry
      }
    }
    throw new Error('تعذر حفظ الطلب في قاعدة البيانات.')
  }

  const store = await readLocalStore()
  const inquiry: Inquiry = {
    id: crypto.randomUUID(),
    customer_name: input.customer_name,
    email: input.email,
    phone: input.phone,
    property_id: input.property_id,
    property_title: input.property_title,
    message: input.message,
    inquiry_type: input.inquiry_type,
    status: 'new',
    property_type: input.property_type || '',
    region_id: input.region_id || null,
    province_id: input.province_id || null,
    city_id: input.city_id || null,
    neighborhood_id: input.neighborhood_id || null,
    city: input.city || '',
    neighborhood: input.neighborhood || '',
    surface_area: input.surface_area ?? null,
    asking_price: input.asking_price ?? null,
    images: input.images || [],
    created_at: ts,
    updated_at: ts,
  }
  store.inquiries.unshift(inquiry)
  await writeLocalStore(store)
  return inquiry
}

async function isPubliclyVisibleProperty(propertyId: string): Promise<boolean> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    if (!UUID_REGEX.test(propertyId)) return false
    const supabase = await createSupabaseServerClient()
    if (!supabase) {
      throw new Error('تعذر التحقق من العقار في قاعدة البيانات.')
    }
    const { data, error } = await supabase
      .from('properties')
      .select('id')
      .eq('id', propertyId)
      .in('status', PUBLIC_PROPERTY_STATUSES)
      .maybeSingle()
    if (error) {
      throw new Error(`تعذر التحقق من صلاحية العقار: ${error.message}`)
    }
    return Boolean(data)
  }

  const store = await readLocalStore()
  return store.properties.some(
    (p) => p.id === propertyId && isLocalPublicPropertyVisible(p),
  )
}

async function filterPublicFavoriteIds(
  rawIds: string[],
): Promise<{ validIds: string[]; invalidIds: string[] }> {
  const uniqueIds = Array.from(
    new Set(rawIds.map((id) => id.trim()).filter(Boolean)),
  )
  if (uniqueIds.length === 0) {
    return { validIds: [], invalidIds: [] }
  }
  const { items, missingIds } = await listPublicPropertiesByIds(uniqueIds)
  return {
    validIds: items.map((p) => p.id),
    invalidIds: missingIds,
  }
}

async function migrateGuestFavoritesToAuthenticatedUser(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  userId: string,
  sessionToken: string | null,
): Promise<boolean> {
  if (!sessionToken) return false
  const admin = createSupabaseAdminClient()
  if (!admin) return false

  const { data: guestRows, error: guestSelectError } = await admin
    .from('favorites')
    .select('id, property_id')
    .eq('session_token', sessionToken)
    .is('user_id', null)

  if (guestSelectError) {
    throw new Error(`تعذر قراءة مفضلات الجلسة: ${guestSelectError.message}`)
  }

  if (!guestRows || guestRows.length === 0) {
    return false
  }

  const { data: userRows, error: userSelectError } = await supabase
    .from('favorites')
    .select('property_id')
    .eq('user_id', userId)

  if (userSelectError) {
    throw new Error(`تعذر قراءة مفضلات الحساب: ${userSelectError.message}`)
  }

  const existingUserPropIds = new Set(
    (userRows || []).map((r) => String(r.property_id)),
  )
  const guestPropIds = Array.from(
    new Set(guestRows.map((r) => String(r.property_id))),
  )
  const candidateIds = guestPropIds.filter((id) => !existingUserPropIds.has(id))

  if (candidateIds.length > 0) {
    const { validIds } = await filterPublicFavoriteIds(candidateIds)
    for (const validId of validIds) {
      const { error: insertError } = await supabase
        .from('favorites')
        .insert({ user_id: userId, property_id: validId })
      if (insertError && insertError.code !== '23505') {
        throw new Error(`تعذر نقل المفضلات إلى الحساب: ${insertError.message}`)
      }
    }
  }

  const { error: cleanupError } = await admin
    .from('favorites')
    .delete()
    .eq('session_token', sessionToken)
    .is('user_id', null)

  if (cleanupError) {
    throw new Error(
      `تعذر تنظيف مفضلات الجلسة المؤقتة بعد الدمج: ${cleanupError.message}`,
    )
  }

  return true
}

export async function getFavoritesForSession(
  sessionToken: string | null,
): Promise<{ favorites: string[]; migratedGuestSession: boolean }> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    const authUser = supabase
      ? (await supabase.auth.getUser()).data.user
      : null

    if (authUser && supabase) {
      const migratedGuestSession = await migrateGuestFavoritesToAuthenticatedUser(
        supabase,
        authUser.id,
        sessionToken,
      )
      const { data, error } = await supabase
        .from('favorites')
        .select('property_id')
        .eq('user_id', authUser.id)
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(`تعذر تحميل العقارات المفضلة: ${error.message}`)
      }
      const rawIds = (data || []).map((r) => String(r.property_id))
      const { validIds, invalidIds } = await filterPublicFavoriteIds(rawIds)
      if (invalidIds.length > 0) {
        const { error: pruneError } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', authUser.id)
          .in('property_id', invalidIds)
        if (pruneError) {
          throw new Error(`تعذر تنظيف المفضلات غير المتاحة: ${pruneError.message}`)
        }
      }
      return { favorites: validIds, migratedGuestSession }
    }

    if (!sessionToken) {
      return { favorites: [], migratedGuestSession: false }
    }

    const admin = createSupabaseAdminClient()
    if (!admin) {
      return { favorites: [], migratedGuestSession: false }
    }

    const { data, error } = await admin
      .from('favorites')
      .select('property_id')
      .eq('session_token', sessionToken)
      .is('user_id', null)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(`تعذر تحميل العقارات المفضلة: ${error.message}`)
    }
    const rawIds = (data || []).map((r) => String(r.property_id))
    const { validIds, invalidIds } = await filterPublicFavoriteIds(rawIds)
    if (invalidIds.length > 0) {
      const { error: pruneError } = await admin
        .from('favorites')
        .delete()
        .eq('session_token', sessionToken)
        .is('user_id', null)
        .in('property_id', invalidIds)
      if (pruneError) {
        throw new Error(`تعذر تنظيف المفضلات غير المتاحة: ${pruneError.message}`)
      }
    }
    return { favorites: validIds, migratedGuestSession: false }
  }

  if (!sessionToken) {
    return { favorites: [], migratedGuestSession: false }
  }

  const store = await readLocalStore()
  const rawIds = store.favorites[sessionToken] || []
  const publicIdSet = new Set(
    store.properties
      .filter((p) => isLocalPublicPropertyVisible(p))
      .map((p) => p.id),
  )
  const validIds = Array.from(new Set(rawIds)).filter((id) =>
    publicIdSet.has(id),
  )

  if (validIds.length !== rawIds.length) {
    store.favorites[sessionToken] = validIds
    await writeLocalStore(store)
  }

  return { favorites: validIds, migratedGuestSession: false }
}

export async function toggleFavoriteForSession(
  sessionToken: string,
  propertyId: string,
): Promise<{
  favorites: string[]
  isFavorite: boolean
  migratedGuestSession: boolean
}> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const supabase = await createSupabaseServerClient()
    const authUser = supabase
      ? (await supabase.auth.getUser()).data.user
      : null

    if (authUser && supabase) {
      const migratedGuestSession = await migrateGuestFavoritesToAuthenticatedUser(
        supabase,
        authUser.id,
        sessionToken,
      )

      if (!UUID_REGEX.test(propertyId)) {
        throw new FavoritePropertyUnavailableError()
      }

      const { data: existing, error: selectError } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', authUser.id)
        .eq('property_id', propertyId)
        .maybeSingle()

      if (selectError) {
        throw new Error(`تعذر التحقق من حالة المفضلة: ${selectError.message}`)
      }

      if (existing) {
        const { error: deleteError } = await supabase
          .from('favorites')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', authUser.id)
        if (deleteError) {
          throw new Error(`تعذر إزالة العقار من المفضلة: ${deleteError.message}`)
        }
      } else {
        const visible = await isPubliclyVisibleProperty(propertyId)
        if (!visible) {
          throw new FavoritePropertyUnavailableError()
        }
        const { error: insertError } = await supabase
          .from('favorites')
          .insert({ user_id: authUser.id, property_id: propertyId })
        if (insertError && insertError.code !== '23505') {
          throw new Error(`تعذر حفظ العقار في المفضلة: ${insertError.message}`)
        }
      }

      const next = await getFavoritesForSession(null)
      return {
        favorites: next.favorites,
        isFavorite: next.favorites.includes(propertyId),
        migratedGuestSession,
      }
    }

    const admin = createSupabaseAdminClient()
    if (!admin) {
      throw new Error('تعذر تهيئة خدمة المفضلة في الخادم.')
    }

    if (!UUID_REGEX.test(propertyId)) {
      throw new FavoritePropertyUnavailableError()
    }

    const { data: existing, error: selectError } = await admin
      .from('favorites')
      .select('id')
      .eq('session_token', sessionToken)
      .is('user_id', null)
      .eq('property_id', propertyId)
      .maybeSingle()

    if (selectError) {
      throw new Error(`تعذر التحقق من حالة المفضلة: ${selectError.message}`)
    }

    if (existing) {
      const { error: deleteError } = await admin
        .from('favorites')
        .delete()
        .eq('id', existing.id)
        .eq('session_token', sessionToken)
        .is('user_id', null)
      if (deleteError) {
        throw new Error(`تعذر إزالة العقار من المفضلة: ${deleteError.message}`)
      }
    } else {
      const visible = await isPubliclyVisibleProperty(propertyId)
      if (!visible) {
        throw new FavoritePropertyUnavailableError()
      }
      const { error: insertError } = await admin
        .from('favorites')
        .insert({ session_token: sessionToken, property_id: propertyId })
      if (insertError && insertError.code !== '23505') {
        throw new Error(`تعذر حفظ العقار في المفضلة: ${insertError.message}`)
      }
    }

    const next = await getFavoritesForSession(sessionToken)
    return {
      favorites: next.favorites,
      isFavorite: next.favorites.includes(propertyId),
      migratedGuestSession: false,
    }
  }

  const store = await readLocalStore()
  const publicIdSet = new Set(
    store.properties
      .filter((p) => isLocalPublicPropertyVisible(p))
      .map((p) => p.id),
  )

  const current = new Set(store.favorites[sessionToken] || [])
  let isFavorite = false

  if (current.has(propertyId)) {
    current.delete(propertyId)
  } else {
    if (!publicIdSet.has(propertyId)) {
      throw new FavoritePropertyUnavailableError()
    }
    current.add(propertyId)
    isFavorite = true
  }

  const list = Array.from(current).filter((id) => publicIdSet.has(id))
  store.favorites[sessionToken] = list
  await writeLocalStore(store)
  return { favorites: list, isFavorite, migratedGuestSession: false }
}

// --- ADMIN OPERATIONS ---

export async function listAllPropertiesAdmin(): Promise<Property[]> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) {
      throw new Error('تعذر الاتصال بقاعدة البيانات لتحميل العقارات.')
    }
    const { data, error } = await client
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      throw new Error(`تعذر تحميل قائمة العقارات: ${error.message}`)
    }
    return (data || []).map((r) => mapSupabaseProperty(r as Record<string, unknown>))
  }
  const store = await readLocalStore()
  return store.properties
}

async function syncSupabasePropertyImages(
  client: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  propertyId: string,
  title: string,
  images: string[],
): Promise<void> {
  try {
    await client.from('property_images').delete().eq('property_id', propertyId)
    if (images.length > 0) {
      await client.from('property_images').insert(
        images.map((url, idx) => ({
          property_id: propertyId,
          storage_path: url,
          url,
          alt_text: `${title} - ${idx + 1}`,
          sort_order: idx,
        })),
      )
    }
  } catch (err) {
    console.warn('property_images sync warning:', err)
  }
}

async function cleanupLocalUploadedImages(
  images: string[],
  remainingProperties: Property[],
  remainingInquiries: Inquiry[],
): Promise<void> {
  const stillReferenced = new Set([
    ...remainingProperties.flatMap((p) => p.images),
    ...remainingInquiries.flatMap((i) => i.images || []),
  ])
  for (const url of images) {
    if (!url.startsWith('/uploads/') || stillReferenced.has(url)) continue
    const fileName = path.basename(url)
    if (!fileName || fileName.includes('..')) continue
    try {
      await fs.unlink(path.join(process.cwd(), 'public', 'uploads', fileName))
    } catch {
      // Ignore already-missing files
    }
  }
}

export async function createPropertyAdmin(
  payload: Partial<Property>,
  locale: Locale = 'ar',
): Promise<Property> {
  const mode = assertPersistenceReady()
  const catalog = await getAdminCatalog()
  const canonical = canonicalizePropertyLocation(
    catalog.locations,
    {
      region_id: payload.region_id,
      province_id: payload.province_id,
      city_id: payload.city_id,
      neighborhood_id: payload.neighborhood_id,
      location_id: payload.location_id,
      city: payload.city,
      neighborhood: payload.neighborhood,
    },
    locale,
  )
  if (!canonical.valid) {
    throw new PropertyLocationConflictError(canonical.error)
  }

  const ts = nowIso()
  const slug = payload.slug || slugifyArabicOrLatin(payload.title || 'property')
  const isPublishing = payload.status === 'published'
  const publishedAt = isPublishing ? payload.published_at || ts : null
  const expiresAt = isPublishing
    ? payload.expires_at || computeListingExpiryIso(publishedAt || ts)
    : payload.expires_at ?? null

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const insertPayload: Record<string, unknown> = {
      slug,
      title: payload.title,
      description: payload.description || '',
      property_type: payload.property_type || 'فلل ومنازل',
      property_type_code: payload.property_type_code ?? null,
      property_usage_code: payload.property_usage_code ?? null,
      transaction_type: payload.transaction_type || 'sale',
      transaction_type_code:
        payload.transaction_type_code ||
        (payload.transaction_type === 'rent' ? 'long_term_rent' : 'sale'),
      price: payload.price ?? 0,
      currency: 'MAD',
      city: canonical.city || payload.city || 'بنسليمان',
      neighborhood: canonical.neighborhood,
      address: payload.address || '',
      location_id: canonical.location_id,
      region_id: canonical.region_id,
      province_id: canonical.province_id,
      city_id: canonical.city_id,
      neighborhood_id: canonical.neighborhood_id,
      location_visibility: payload.location_visibility || 'exact',
      surface_area: payload.surface_area ?? 0,
      bedrooms: payload.bedrooms ?? 0,
      bathrooms: payload.bathrooms ?? 0,
      features: payload.features || [],
      amenities: payload.amenities || [],
      specifications: payload.specifications || {},
      translations: payload.translations || {},
      images: payload.images || [],
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      status: payload.status || 'draft',
      owner_id: payload.owner_id ?? null,
      publisher_role: payload.publisher_role || 'admin',
      published_at: publishedAt,
      expires_at: expiresAt,
      is_demo: payload.is_demo ?? false,
      featured: payload.featured ?? false,
      verified: payload.verified ?? false,
    }

    let { data, error } = await client
      .from('properties')
      .insert(insertPayload)
      .select('*')
      .single()

    if (error && isMissingTranslationsColumnError(error)) {
      delete insertPayload.translations
      const retry = await client
        .from('properties')
        .insert(insertPayload)
        .select('*')
        .single()
      data = retry.data
      error = retry.error
    }

    if (error) {
      throw new Error(error.message)
    }
    const createdProp = mapSupabaseProperty(data as Record<string, unknown>)
    await syncSupabasePropertyImages(
      client,
      createdProp.id,
      createdProp.title,
      createdProp.images,
    )
    return createdProp
  }

  const store = await readLocalStore()
  const created: Property = {
    id: crypto.randomUUID(),
    slug,
    title: payload.title || 'عقار جديد',
    description: payload.description || '',
    property_type: payload.property_type || 'فلل ومنازل',
    property_type_code: payload.property_type_code ?? null,
    property_usage_code: payload.property_usage_code ?? null,
    transaction_type: payload.transaction_type || 'sale',
    transaction_type_code:
      payload.transaction_type_code ||
      (payload.transaction_type === 'rent' ? 'long_term_rent' : 'sale'),
    price: payload.price ?? 0,
    currency: 'MAD',
    city: canonical.city || payload.city || 'بنسليمان',
    neighborhood: canonical.neighborhood,
    address: payload.address || '',
    location_id: canonical.location_id,
    region_id: canonical.region_id,
    province_id: canonical.province_id,
    city_id: canonical.city_id,
    neighborhood_id: canonical.neighborhood_id,
    location_visibility: payload.location_visibility || 'exact',
    surface_area: payload.surface_area ?? 0,
    bedrooms: payload.bedrooms ?? 0,
    bathrooms: payload.bathrooms ?? 0,
    features: payload.features || [],
    amenities: payload.amenities || [],
    specifications: payload.specifications || {},
    translations: payload.translations || {},
    images: payload.images || [],
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
    status: payload.status || 'draft',
    owner_id: payload.owner_id ?? null,
    publisher_role: payload.publisher_role || 'admin',
    published_at: publishedAt,
    expires_at: expiresAt,
    renewal_count: 0,
    is_demo: payload.is_demo ?? false,
    featured: payload.featured ?? false,
    verified: payload.verified ?? false,
    created_at: ts,
    updated_at: ts,
  }
  store.properties.unshift(created)
  await writeLocalStore(store)
  return created
}

export async function updatePropertyAdmin(
  id: string,
  payload: Partial<Property>,
  locale: Locale = 'ar',
): Promise<Property | null> {
  const mode = assertPersistenceReady()
  const ts = nowIso()

  const enrichedPayload: Partial<Property> = { ...payload }
  if (payload.status === 'published') {
    if (!enrichedPayload.published_at) enrichedPayload.published_at = ts
    if (!enrichedPayload.expires_at) {
      enrichedPayload.expires_at = computeListingExpiryIso(
        enrichedPayload.published_at,
      )
    }
  }

  const touchesLocation =
    payload.region_id !== undefined ||
    payload.province_id !== undefined ||
    payload.city_id !== undefined ||
    payload.neighborhood_id !== undefined ||
    payload.location_id !== undefined ||
    payload.city !== undefined ||
    payload.neighborhood !== undefined

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    if (touchesLocation) {
      const [{ data: existingRow }, catalog] = await Promise.all([
        client
          .from('properties')
          .select('region_id, province_id, city_id, neighborhood_id, location_id, city, neighborhood')
          .eq('id', id)
          .maybeSingle(),
        getAdminCatalog(),
      ])
      if (!existingRow) return null
      const canonical = canonicalizePropertyLocation(
        catalog.locations,
        {
          region_id:
            payload.region_id !== undefined ? payload.region_id : existingRow.region_id,
          province_id:
            payload.province_id !== undefined
              ? payload.province_id
              : existingRow.province_id,
          city_id:
            payload.city_id !== undefined ? payload.city_id : existingRow.city_id,
          neighborhood_id:
            payload.neighborhood_id !== undefined
              ? payload.neighborhood_id
              : existingRow.neighborhood_id,
          location_id:
            payload.location_id !== undefined
              ? payload.location_id
              : existingRow.location_id,
          city: payload.city !== undefined ? payload.city : existingRow.city,
          neighborhood:
            payload.neighborhood !== undefined
              ? payload.neighborhood
              : existingRow.neighborhood,
        },
        locale,
      )
      if (!canonical.valid) {
        throw new PropertyLocationConflictError(canonical.error)
      }
      enrichedPayload.region_id = canonical.region_id
      enrichedPayload.province_id = canonical.province_id
      enrichedPayload.city_id = canonical.city_id
      enrichedPayload.neighborhood_id = canonical.neighborhood_id
      enrichedPayload.location_id = canonical.location_id
      enrichedPayload.city = canonical.city
      enrichedPayload.neighborhood = canonical.neighborhood
    }

    const updatePayload: Record<string, unknown> = {
      ...enrichedPayload,
      updated_at: ts,
    }
    let { data, error } = await client
      .from('properties')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .maybeSingle()

    if (error && isMissingTranslationsColumnError(error) && 'translations' in updatePayload) {
      delete updatePayload.translations
      const retry = await client
        .from('properties')
        .update(updatePayload)
        .eq('id', id)
        .select('*')
        .maybeSingle()
      data = retry.data
      error = retry.error
    }

    if (error) throw new Error(error.message)
    if (!data) return null
    const updatedProp = mapSupabaseProperty(data as Record<string, unknown>)
    if (payload.images !== undefined) {
      await syncSupabasePropertyImages(
        client,
        updatedProp.id,
        updatedProp.title,
        updatedProp.images,
      )
    }
    return updatedProp
  }

  const store = await readLocalStore()
  const idx = store.properties.findIndex((p) => p.id === id)
  if (idx === -1) return null

  if (touchesLocation) {
    const existing = store.properties[idx]
    const catalog = await getAdminCatalog()
    const canonical = canonicalizePropertyLocation(
      catalog.locations,
      {
        region_id:
          payload.region_id !== undefined ? payload.region_id : existing.region_id,
        province_id:
          payload.province_id !== undefined
            ? payload.province_id
            : existing.province_id,
        city_id:
          payload.city_id !== undefined ? payload.city_id : existing.city_id,
        neighborhood_id:
          payload.neighborhood_id !== undefined
            ? payload.neighborhood_id
            : existing.neighborhood_id,
        location_id:
          payload.location_id !== undefined
            ? payload.location_id
            : existing.location_id,
        city: payload.city !== undefined ? payload.city : existing.city,
        neighborhood:
          payload.neighborhood !== undefined
            ? payload.neighborhood
            : existing.neighborhood,
      },
      locale,
    )
    if (!canonical.valid) {
      throw new PropertyLocationConflictError(canonical.error)
    }
    enrichedPayload.region_id = canonical.region_id
    enrichedPayload.province_id = canonical.province_id
    enrichedPayload.city_id = canonical.city_id
    enrichedPayload.neighborhood_id = canonical.neighborhood_id
    enrichedPayload.location_id = canonical.location_id
    enrichedPayload.city = canonical.city
    enrichedPayload.neighborhood = canonical.neighborhood
  }

  const updated: Property = {
    ...store.properties[idx],
    ...enrichedPayload,
    id: store.properties[idx].id,
    updated_at: ts,
  }
  store.properties[idx] = updated
  await writeLocalStore(store)
  return updated
}

export async function deletePropertyAdmin(id: string): Promise<boolean> {
  const mode = assertPersistenceReady()
  const env = getSupabaseEnv()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data: existing } = await client
      .from('properties')
      .select('images')
      .eq('id', id)
      .maybeSingle()
    const { error } = await client.from('properties').delete().eq('id', id)
    if (error) throw new Error(error.message)

    const existingImages = Array.isArray(existing?.images)
      ? existing.images.map(String)
      : []
    const storagePaths = existingImages
      .map((url) => {
        const marker = '/storage/v1/object/public/property-images/'
        const idx = url.indexOf(marker)
        return idx >= 0 ? url.slice(idx + marker.length) : ''
      })
      .filter(Boolean)
    if (storagePaths.length > 0 && env.hasServiceRole) {
      const adminStorage = createSupabaseAdminClient()
      await adminStorage?.storage.from('property-images').remove(storagePaths)
    }
    return true
  }

  const store = await readLocalStore()
  const target = store.properties.find((p) => p.id === id)
  if (!target) return false
  store.properties = store.properties.filter((p) => p.id !== id)
  for (const [token, favIds] of Object.entries(store.favorites)) {
    if (favIds.includes(id)) {
      store.favorites[token] = favIds.filter((favId) => favId !== id)
    }
  }
  await writeLocalStore(store)
  await cleanupLocalUploadedImages(
    target.images,
    store.properties,
    store.inquiries,
  )
  return true
}

export async function listInquiriesAdmin(): Promise<Inquiry[]> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data, error } = await client
      .from('inquiries')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return (data || []) as Inquiry[]
  }
  const store = await readLocalStore()
  return store.inquiries
}

export async function updateInquiryStatusAdmin(
  id: string,
  status: InquiryStatus,
): Promise<Inquiry | null> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data, error } = await client
      .from('inquiries')
      .update({ status, updated_at: nowIso() })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw new Error(error.message)
    return (data as Inquiry | null) ?? null
  }
  const store = await readLocalStore()
  const idx = store.inquiries.findIndex((i) => i.id === id)
  if (idx === -1) return null
  store.inquiries[idx] = {
    ...store.inquiries[idx],
    status,
    updated_at: nowIso(),
  }
  await writeLocalStore(store)
  return store.inquiries[idx]
}

export async function deleteInquiryAdmin(id: string): Promise<boolean> {
  const mode = assertPersistenceReady()
  const env = getSupabaseEnv()
  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data: existing } = await client
      .from('inquiries')
      .select('images')
      .eq('id', id)
      .maybeSingle()
    const { data: deleted, error } = await client
      .from('inquiries')
      .delete()
      .eq('id', id)
      .select('id')
    if (error) throw new Error(error.message)
    if (!deleted || deleted.length === 0) return false

    const existingImages = Array.isArray(existing?.images)
      ? existing.images.map(String)
      : []
    if (existingImages.length > 0) {
      const [{ data: propImgs }, { data: inqImgs }] = await Promise.all([
        client.from('properties').select('images'),
        client.from('inquiries').select('images'),
      ])
      const referenced = new Set<string>([
        ...(propImgs || []).flatMap((r) =>
          Array.isArray(r.images) ? r.images.map(String) : [],
        ),
        ...(inqImgs || []).flatMap((r) =>
          Array.isArray(r.images) ? r.images.map(String) : [],
        ),
      ])
      const orphanPaths = existingImages
        .filter((url) => !referenced.has(url))
        .map((url) => {
          const marker = '/storage/v1/object/public/property-images/'
          const idx = url.indexOf(marker)
          return idx >= 0 ? url.slice(idx + marker.length) : ''
        })
        .filter(Boolean)
      if (orphanPaths.length > 0 && env.hasServiceRole) {
        const adminStorage = createSupabaseAdminClient()
        await adminStorage?.storage.from('property-images').remove(orphanPaths)
      }
    }
    return true
  }

  const store = await readLocalStore()
  const target = store.inquiries.find((i) => i.id === id)
  if (!target) return false
  store.inquiries = store.inquiries.filter((i) => i.id !== id)
  await writeLocalStore(store)
  await cleanupLocalUploadedImages(
    target.images || [],
    store.properties,
    store.inquiries,
  )
  return true
}

export async function updateSiteSettingsAdmin(
  partial: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const mode = assertPersistenceReady()
  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const upsertPayload: Record<string, unknown> = {
      id: 1,
      ...partial,
      updated_at: nowIso(),
    }
    let { data, error } = await client
      .from('site_settings')
      .upsert(upsertPayload, { onConflict: 'id' })
      .select('*')
      .single()

    const hasTranslationsPayload = Boolean(
      partial.translations &&
        typeof partial.translations === 'object' &&
        Object.keys(partial.translations).length > 0,
    )

    if (
      error &&
      isMissingTranslationsColumnError(error) &&
      'translations' in upsertPayload
    ) {
      if (hasTranslationsPayload) {
        throw new DatabaseSchemaMigrationError()
      }
      delete upsertPayload.translations
      const retry = await client
        .from('site_settings')
        .upsert(upsertPayload, { onConflict: 'id' })
        .select('*')
        .single()
      data = retry.data
      error = retry.error
    }

    if (error) throw new Error(error.message)
    const raw = data as Record<string, unknown>
    return {
      ...(raw as unknown as SiteSettings),
      translations:
        raw.translations && typeof raw.translations === 'object'
          ? (sanitizeSiteSettingsTranslations(
              raw.translations,
            ) as SiteSettingsTranslations)
          : undefined,
    }
  }
  const store = await readLocalStore()
  store.settings = {
    ...store.settings,
    ...partial,
    id: 1,
    updated_at: nowIso(),
  }
  await writeLocalStore(store)
  return store.settings
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [properties, inquiries] = await Promise.all([
    listAllPropertiesAdmin(),
    listInquiriesAdmin(),
  ])

  return {
    totalProperties: properties.length,
    publishedProperties: properties.filter((p) => p.status === 'published')
      .length,
    reviewProperties: properties.filter((p) =>
      REVIEW_PROPERTY_STATUSES.includes(p.status),
    ).length,
    featuredProperties: properties.filter((p) => p.featured).length,
    totalInquiries: inquiries.length,
    newInquiries: inquiries.filter((i) => i.status === 'new').length,
  }
}
