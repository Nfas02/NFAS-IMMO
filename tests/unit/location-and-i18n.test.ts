import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildDefaultCatalog,
  canonicalizePropertyLocation,
  findNearestCatalogLocation,
  getCityCoordinates,
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
} from '@/lib/catalog-defaults'
import {
  getDictionary,
  getLocaleDirection,
  localizePath,
  stripLocalePrefix,
  translations,
} from '@/lib/i18n'
import {
  containsArabicText,
  getLocalizedMapMarker,
  getLocalizedProperty,
  getLocalizedSiteSettings,
  getLocalizedTestimonial,
} from '@/lib/i18n-content'
import { API_MESSAGES } from '@/lib/api-messages'
import { formatMadPrice, formatPropertyPrice } from '@/lib/morocco'
import type { MapPropertyMarker, Property, SiteSettings, Testimonial } from '@/lib/types'
import { validateInquiryPayload, validateLocationInput } from '@/lib/validation'

function collectLeafKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string') return [prefix]
  if (Array.isArray(obj)) {
    return obj.flatMap((item, idx) => collectLeafKeys(item, `${prefix}[${idx}]`))
  }
  if (obj && typeof obj === 'object') {
    return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) =>
      collectLeafKeys(v, prefix ? `${prefix}.${k}` : k),
    )
  }
  return [prefix]
}

describe('Task 1 — Location Hierarchy & Canonicalization Audit', () => {
  const catalog = buildDefaultCatalog('local-demo')

  it('cascades Region -> Province -> City -> Neighborhood cleanly across all levels', () => {
    const casaProvinces = getFilteredProvinces(catalog.locations, 'loc-reg-06')
    expect(casaProvinces.map((p) => p.id)).toEqual(
      expect.arrayContaining([
        'loc-prov-benslimane',
        'loc-prov-casablanca',
        'loc-prov-mohammedia',
      ]),
    )

    const benslimaneCities = getFilteredCities(catalog.locations, {
      regionId: 'loc-reg-06',
      provinceId: 'loc-prov-benslimane',
    })
    expect(benslimaneCities.map((c) => c.id)).toEqual(
      expect.arrayContaining([
        'loc-city-benslimane',
        'loc-city-mansouria',
        'loc-city-bouznika',
      ]),
    )

    const rabatCities = getFilteredCities(catalog.locations, {
      regionId: 'loc-reg-04',
    })
    expect(rabatCities.map((c) => c.id)).toEqual(['loc-city-rabat'])
  })

  it('scopes duplicate Arabic neighborhood names strictly by parent city_id', () => {
    const benslimaneNhs = getFilteredNeighborhoods(catalog.locations, {
      cityId: 'loc-city-benslimane',
    })
    const bouznikaNhs = getFilteredNeighborhoods(catalog.locations, {
      cityId: 'loc-city-bouznika',
    })
    const rabatNhs = getFilteredNeighborhoods(catalog.locations, {
      cityId: 'loc-city-rabat',
    })

    // "وسط المدينة" exists in both Benslimane and Bouznika with distinct IDs
    const benslimaneCenter = benslimaneNhs.find((n) => n.name_ar === 'وسط المدينة')
    const bouznikaCenter = bouznikaNhs.find((n) => n.name_ar === 'وسط المدينة')
    expect(benslimaneCenter?.id).toBe('loc-nh-bs-1')
    expect(bouznikaCenter?.id).toBe('loc-nh-bz-3')
    expect(benslimaneCenter?.parent_id).toBe('loc-city-benslimane')
    expect(bouznikaCenter?.parent_id).toBe('loc-city-bouznika')

    // "حي الرياض" exists in both Bouznika and Rabat with distinct IDs
    const bouznikaRiad = bouznikaNhs.find((n) => n.name_ar === 'حي الرياض')
    const rabatRiad = rabatNhs.find((n) => n.name_ar === 'حي الرياض')
    expect(bouznikaRiad?.id).toBe('loc-nh-bz-2')
    expect(rabatRiad?.id).toBe('loc-nh-rb-2')

    // Canonicalizing with city_id + duplicate neighborhood name resolves to that city's exact ID
    const canonicalBouznika = canonicalizePropertyLocation(catalog.locations, {
      city_id: 'loc-city-bouznika',
      neighborhood: 'وسط المدينة',
    })
    expect(canonicalBouznika.valid).toBe(true)
    if (canonicalBouznika.valid) {
      expect(canonicalBouznika.neighborhood_id).toBe('loc-nh-bz-3')
      expect(canonicalBouznika.province_id).toBe('loc-prov-benslimane')
      expect(canonicalBouznika.region_id).toBe('loc-reg-06')
    }
  })

  it('rejects inconsistent hierarchy combinations and backfills full ancestry when valid', () => {
    const mismatch = canonicalizePropertyLocation(catalog.locations, {
      region_id: 'loc-reg-04', // Rabat region
      city_id: 'loc-city-benslimane', // Benslimane (Casa-Settat)
    })
    expect(mismatch.valid).toBe(false)

    const nhMismatch = canonicalizePropertyLocation(catalog.locations, {
      city_id: 'loc-city-benslimane',
      neighborhood_id: 'loc-nh-rb-2', // Hay Riad (Rabat)
    })
    expect(nhMismatch.valid).toBe(false)

    const backfillFromCity = canonicalizePropertyLocation(catalog.locations, {
      city_id: 'loc-city-mansouria',
    })
    expect(backfillFromCity.valid).toBe(true)
    if (backfillFromCity.valid) {
      expect(backfillFromCity.region_id).toBe('loc-reg-06')
      expect(backfillFromCity.province_id).toBe('loc-prov-benslimane')
      expect(backfillFromCity.city_id).toBe('loc-city-mansouria')
      expect(backfillFromCity.city).toBe('المنصورية')
    }
  })

  it('resolves DB city viewport coordinates and suggests nearest Moroccan catalog locations', () => {
    const bsCoords = getCityCoordinates(catalog.locations, {
      cityId: 'loc-city-benslimane',
    })
    expect(bsCoords).not.toBeNull()
    expect(bsCoords![0]).toBeCloseTo(33.6167, 2)
    expect(bsCoords![1]).toBeCloseTo(-7.1167, 2)

    const suggested = findNearestCatalogLocation(
      catalog.locations,
      33.6167,
      -7.1167,
      ['Benslimane', 'Hay Al Amal'],
    )
    expect(suggested).not.toBeNull()
    expect(suggested?.city_id).toBe('loc-city-benslimane')
    expect(suggested?.province_id).toBe('loc-prov-benslimane')
    expect(suggested?.region_id).toBe('loc-reg-06')
    expect(suggested?.neighborhood_id).toBe('loc-nh-bs-2')

    const farAway = findNearestCatalogLocation(catalog.locations, 48.8566, 2.3522)
    expect(farAway).toBeNull()

    const wrongRegionCity = canonicalizePropertyLocation(catalog.locations, {
      region_id: 'loc-reg-06', // Casa-Settat
      province_id: 'loc-prov-benslimane',
      city_id: 'loc-city-rabat', // Rabat city
    })
    expect(wrongRegionCity.valid).toBe(false)
  })
})

describe('Task 2 — Complete Multilingual I18N (ar | fr | en)', () => {
  it('maintains identical translation dictionary leaf keys across ar, fr, and en', () => {
    const arKeys = collectLeafKeys(translations.ar).sort()
    const frKeys = collectLeafKeys(translations.fr).sort()
    const enKeys = collectLeafKeys(translations.en).sort()

    expect(frKeys).toEqual(arKeys)
    expect(enKeys).toEqual(arKeys)

    expect(getLocaleDirection('ar')).toBe('rtl')
    expect(getLocaleDirection('fr')).toBe('ltr')
    expect(getLocaleDirection('en')).toBe('ltr')
    expect(getDictionary('fr').brandName).toBe('NFAS IMMO')
    expect(getDictionary('en').brandName).toBe('NFAS IMMO')
  })

  it('localizes and strips locale path prefixes cleanly while preserving API/callback paths', () => {
    expect(localizePath('/', 'ar')).toBe('/')
    expect(localizePath('/', 'fr')).toBe('/fr')
    expect(localizePath('/', 'en')).toBe('/en')
    expect(localizePath('/properties?city=بنسليمان', 'fr')).toBe(
      '/fr/properties?city=بنسليمان',
    )
    expect(localizePath('/fr/properties/demo-villa', 'en')).toBe(
      '/en/properties/demo-villa',
    )
    expect(localizePath('/en/privacy', 'ar')).toBe('/privacy')
    expect(localizePath('/api/properties', 'fr')).toBe('/api/properties')
    expect(localizePath('/auth/callback', 'en')).toBe('/auth/callback')

    expect(stripLocalePrefix('/fr/properties')).toEqual({
      locale: 'fr',
      pathname: '/properties',
    })
    expect(stripLocalePrefix('/en')).toEqual({
      locale: 'en',
      pathname: '/',
    })
    expect(stripLocalePrefix('/properties')).toEqual({
      locale: null,
      pathname: '/properties',
    })
  })

  it('produces zero Arabic script leaks in FR and EN localized content & price formatting', () => {
    const catalog = buildDefaultCatalog('local-demo')
    const sampleProp: Property = {
      id: 'demo-villa-benslimane',
      slug: 'demo-villa-benslimane',
      title: 'فيلا معاصرة بحديقة ومسبح خاص',
      description: 'فيلا مميزة في بنسليمان.',
      price: 2950000,
      currency: 'MAD',
      transaction_type: 'sale',
      transaction_type_code: 'sale',
      property_type: 'فلل ومنازل',
      property_type_code: 'villa',
      property_usage_code: 'residential',
      region_id: 'loc-reg-06',
      province_id: 'loc-prov-benslimane',
      city_id: 'loc-city-benslimane',
      neighborhood_id: 'loc-nh-bs-1',
      city: 'بنسليمان',
      neighborhood: 'وسط المدينة',
      address: 'بنسليمان، جهة الدار البيضاء - سطات',
      surface_area: 420,
      bedrooms: 4,
      bathrooms: 3,
      features: ['مسبح خاص', 'حديقة مشجرة'],
      amenities: ['قرب الغابة', 'قرب المرافق'],
      images: ['/images/villa-benslimane.jpg'],
      status: 'published',
      featured: true,
      verified: true,
      is_demo: true,
      latitude: 33.6167,
      longitude: -7.1167,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }

    const sampleMarker: MapPropertyMarker = {
      id: 'demo-villa-benslimane',
      slug: 'demo-villa-benslimane',
      title: sampleProp.title,
      price: sampleProp.price,
      currency: 'MAD',
      transaction_type: 'sale',
      transaction_type_code: 'sale',
      property_type: 'فلل ومنازل',
      property_type_code: 'villa',
      city: 'بنسليمان',
      neighborhood: 'وسط المدينة',
      surface_area: 420,
      bedrooms: 4,
      bathrooms: 3,
      latitude: 33.6167,
      longitude: -7.1167,
      cover_image: '/images/villa-benslimane.jpg',
      status: 'published',
      featured: true,
      verified: true,
      is_demo: true,
    }

    const sampleSettings: SiteSettings = {
      id: 1,
      agency_name: 'NFAS IMMO',
      phone: '+212 6 00 00 00 00',
      whatsapp: '212600000000',
      email: 'contact@nfas-immo.ma',
      address: 'بنسليمان، المغرب',
      hero_title: 'نجد لك المكان المناسب',
      hero_subtitle: 'وصف بالعربية',
      seo_title: 'عنوان بالعربية',
      seo_description: 'وصف بالعربية',
      updated_at: '2026-01-01T00:00:00Z',
    }

    const sampleTestimonial: Testimonial = {
      id: 'placeholder-1',
      name: 'تجربة عميل',
      quote: 'خدمة ممتازة.',
      role: 'مشتري في بنسليمان',
      is_placeholder: true,
      sort_order: 1,
      published: true,
    }

    for (const loc of ['fr', 'en'] as const) {
      const lp = getLocalizedProperty(sampleProp, loc, catalog)
      expect(containsArabicText(lp.title)).toBe(false)
      expect(containsArabicText(lp.description)).toBe(false)
      expect(containsArabicText(lp.property_type)).toBe(false)
      expect(containsArabicText(lp.city)).toBe(false)
      expect(containsArabicText(lp.neighborhood)).toBe(false)
      expect(containsArabicText(lp.address)).toBe(false)
      expect(lp.features.some((f) => containsArabicText(f))).toBe(false)
      expect(lp.amenities.some((a) => containsArabicText(a))).toBe(false)

      const lm = getLocalizedMapMarker(sampleMarker, loc, catalog)
      expect(containsArabicText(lm.title)).toBe(false)
      expect(containsArabicText(lm.city)).toBe(false)
      expect(containsArabicText(lm.neighborhood)).toBe(false)

      const ls = getLocalizedSiteSettings(sampleSettings, loc)
      expect(containsArabicText(ls.address)).toBe(false)
      expect(containsArabicText(ls.hero_title)).toBe(false)
      expect(containsArabicText(ls.hero_subtitle)).toBe(false)

      const lt = getLocalizedTestimonial(sampleTestimonial, loc)
      expect(containsArabicText(lt.name)).toBe(false)
      expect(containsArabicText(lt.quote)).toBe(false)
      expect(containsArabicText(lt.role)).toBe(false)

      expect(containsArabicText(formatMadPrice(2950000, loc))).toBe(false)
      expect(containsArabicText(formatPropertyPrice(6500, 'rent', loc))).toBe(
        false,
      )
    }
  })

  it('006_phase2_multilingual_i18n.sql is strictly additive and defines name_en + translations columns', () => {
    const sql = readFileSync(
      path.join(
        process.cwd(),
        'supabase',
        'migrations',
        '006_phase2_multilingual_i18n.sql',
      ),
      'utf8',
    )
    expect(sql).not.toMatch(/\bDROP\s+TABLE\b/i)
    expect(sql).not.toMatch(/\bTRUNCATE\s+TABLE\b/i)
    const lower = sql.toLowerCase()
    expect(lower).toContain('alter table public.locations')
    expect(lower).toContain('add column if not exists name_en')
    expect(lower).toContain('alter table public.properties')
    expect(lower).toContain('add column if not exists translations jsonb')
    expect(lower).toContain('alter table public.site_settings')
    expect(lower).toContain('public.approve_property_revision')
  })

  it('maintains API_MESSAGES key parity across ar/fr/en and localizes validation messages and map markers', () => {
    const arKeys = Object.keys(API_MESSAGES.ar).sort()
    const frKeys = Object.keys(API_MESSAGES.fr).sort()
    const enKeys = Object.keys(API_MESSAGES.en).sort()
    expect(frKeys).toEqual(arKeys)
    expect(enKeys).toEqual(arKeys)

    for (const loc of ['fr', 'en'] as const) {
      for (const val of Object.values(API_MESSAGES[loc])) {
        const rendered = typeof val === 'function' ? val(10) : val
        expect(containsArabicText(rendered)).toBe(false)
      }
    }

    const frLatErr = validateLocationInput(
      { location_type: 'city_commune', name_ar: 'تيست', latitude: 200, longitude: -7 },
      false,
      'fr',
    )
    expect(frLatErr.error).toBe('Latitude invalide.')

    const enLngErr = validateLocationInput(
      { location_type: 'city_commune', name_ar: 'تيست', latitude: 33.5, longitude: 400 },
      false,
      'en',
    )
    expect(enLngErr.error).toBe('Invalid longitude.')

    const enInquiry = validateInquiryPayload(
      {
        customer_name: 'Karim',
        phone: '+212600000000',
        inquiry_type: 'sell',
        property_type: 'Villa',
        city: 'Benslimane',
        message: 'Selling my villa with garden',
      },
      'en',
    )
    expect(enInquiry.data?.property_title).toBe('Villa for sale in Benslimane')

    const frInquiry = validateInquiryPayload(
      {
        customer_name: 'Salma',
        phone: '+212600000000',
        inquiry_type: 'lease_out',
        property_type: 'Appartement',
        city: 'Bouznika',
        message: 'Appartement à louer',
      },
      'fr',
    )
    expect(frInquiry.data?.property_title).toBe('Appartement à louer à Bouznika')

    const catalog = buildDefaultCatalog('local-demo')
    const customMarker: MapPropertyMarker = {
      id: 'custom-1',
      slug: 'custom-1',
      title: 'فيلا حديثة',
      property_type: 'فلل ومنازل',
      property_type_code: 'villa',
      transaction_type: 'sale',
      transaction_type_code: 'sale',
      price: 1900000,
      currency: 'MAD',
      city: 'بوزنيقة',
      neighborhood: 'وسط المدينة',
      city_id: 'loc-city-bouznika',
      neighborhood_id: 'loc-nh-bz-3',
      translations: {
        fr: { title: 'Villa Moderne Bouznika' },
        en: { title: 'Modern Villa Bouznika' },
      },
      surface_area: 300,
      bedrooms: 3,
      bathrooms: 2,
      cover_image: '/images/villa-benslimane.jpg',
      latitude: 33.7894,
      longitude: -7.1597,
      status: 'published',
      is_demo: false,
      featured: false,
      verified: true,
    }
    const localizedFr = getLocalizedMapMarker(customMarker, 'fr', catalog)
    expect(localizedFr.title).toBe('Villa Moderne Bouznika')
    expect(localizedFr.city).toBe('Bouznika')
    expect(localizedFr.neighborhood).toBe('Centre-ville')

    const localizedEn = getLocalizedMapMarker(customMarker, 'en', catalog)
    expect(localizedEn.title).toBe('Modern Villa Bouznika')
    expect(localizedEn.city).toBe('Bouznika')
    expect(localizedEn.neighborhood).toBe('City Center')
  })
})
