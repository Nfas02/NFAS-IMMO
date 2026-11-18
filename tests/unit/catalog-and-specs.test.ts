import { describe, expect, it } from 'vitest'
import { sanitizeNextRedirect } from '@/lib/auth'
import {
  buildDefaultCatalog,
  DEFAULT_LOCATIONS,
  DEFAULT_PROPERTY_TYPES,
  DEFAULT_PROPERTY_USAGES,
  DEFAULT_TRANSACTION_TYPES,
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
  matchesPropertyTypeFilter,
  matchesTransactionFilter,
  resolveLocationAncestry,
} from '@/lib/catalog-defaults'
import { validatePropertySpecifications } from '@/lib/specifications'
import { validateLocationInput, validateTaxonomyInput } from '@/lib/validation'

describe('lib/catalog-defaults — Moroccan dynamic catalog & cascading hierarchy', () => {
  it('seeds all 12 official Moroccan regions and 17 canonical property types', () => {
    const regions = getLocationsByType(DEFAULT_LOCATIONS, 'region')
    const provinces = getLocationsByType(DEFAULT_LOCATIONS, 'province_prefecture')
    const cities = getLocationsByType(DEFAULT_LOCATIONS, 'city_commune')
    const neighborhoods = getLocationsByType(DEFAULT_LOCATIONS, 'neighborhood')

    expect(regions).toHaveLength(12)
    expect(provinces.length).toBeGreaterThanOrEqual(4)
    expect(cities.length).toBeGreaterThanOrEqual(6)
    expect(neighborhoods.length).toBeGreaterThanOrEqual(24)

    expect(DEFAULT_PROPERTY_TYPES).toHaveLength(17)
    expect(DEFAULT_PROPERTY_USAGES).toHaveLength(8)
    expect(DEFAULT_TRANSACTION_TYPES).toHaveLength(3)
  })

  it('cascades Region -> Province -> City -> Neighborhood and resolves full ancestry', () => {
    const catalog = buildDefaultCatalog('local-demo')
    const casaRegionProvinces = getFilteredProvinces(
      catalog.locations,
      'loc-reg-06',
    )
    expect(casaRegionProvinces.some((p) => p.id === 'loc-prov-benslimane')).toBe(
      true,
    )

    const benslimaneCities = getFilteredCities(catalog.locations, {
      provinceId: 'loc-prov-benslimane',
    })
    expect(benslimaneCities.map((c) => c.name_ar)).toEqual(
      expect.arrayContaining(['بنسليمان', 'المنصورية', 'بوزنيقة']),
    )

    const benslimaneNeighborhoods = getFilteredNeighborhoods(catalog.locations, {
      cityNameAr: 'بنسليمان',
    })
    expect(benslimaneNeighborhoods.length).toBeGreaterThanOrEqual(4)

    const ancestry = resolveLocationAncestry(catalog.locations, 'loc-nh-bs-3')
    expect(ancestry).toEqual({
      region_id: 'loc-reg-06',
      province_id: 'loc-prov-benslimane',
      city_id: 'loc-city-benslimane',
      neighborhood_id: 'loc-nh-bs-3',
    })
  })

  it('matches canonical codes and legacy Arabic labels bidirectionally', () => {
    expect(
      matchesPropertyTypeFilter(
        { property_type: 'فلل ومنازل', property_type_code: null },
        'villa',
        DEFAULT_PROPERTY_TYPES,
      ),
    ).toBe(true)
    expect(
      matchesPropertyTypeFilter(
        { property_type: 'شقق سكنية', property_type_code: 'apartment' },
        'شقة',
        DEFAULT_PROPERTY_TYPES,
      ),
    ).toBe(true)
    expect(
      matchesPropertyTypeFilter(
        { property_type: 'أراضٍ', property_type_code: null },
        'buildable_land',
        DEFAULT_PROPERTY_TYPES,
      ),
    ).toBe(true)

    expect(
      matchesTransactionFilter(
        { transaction_type: 'rent', transaction_type_code: 'seasonal_rent' },
        'rent',
      ),
    ).toBe(true)
    expect(
      matchesTransactionFilter(
        { transaction_type: 'rent', transaction_type_code: null },
        'long_term_rent',
      ),
    ).toBe(true)
    expect(
      matchesTransactionFilter(
        { transaction_type: 'sale', transaction_type_code: 'sale' },
        'long_term_rent',
      ),
    ).toBe(false)
  })
})

describe('lib/specifications & lib/validation — structured property specs and catalog inputs', () => {
  it('validates structured Moroccan specifications cleanly', () => {
    const ok = validatePropertySpecifications({
      bedrooms: 3,
      bathrooms: 2,
      floor: 2,
      building_floors: 5,
      elevator: true,
      parking: true,
      frontage_meters: 18.5,
      agricultural_irrigation: false,
      furnished_status: 'furnished',
      legal_tenure: 'titre_foncier',
    })
    expect(ok.error).toBeUndefined()
    expect(ok.data?.legal_tenure).toBe('titre_foncier')
    expect(ok.data?.frontage_meters).toBe(18.5)

    expect(
      validatePropertySpecifications({ legal_tenure: 'invalid_tenure' }).error,
    ).toBeTruthy()
    expect(
      validatePropertySpecifications({ elevator: 'yes' }).error,
    ).toBeTruthy()
    expect(
      validatePropertySpecifications({ floor: 999 }).error,
    ).toBeTruthy()
  })

  it('validates location and taxonomy admin payloads', () => {
    const validCity = validateLocationInput({
      location_type: 'city_commune',
      parent_id: 'loc-reg-07',
      name_ar: 'مراكش',
      name_fr: 'Marrakech',
      latitude: 31.6295,
      longitude: -7.9811,
    })
    expect(validCity.error).toBeUndefined()
    expect(validCity.data?.slug).toBe('marrakech')

    const partialCoords = validateLocationInput({
      location_type: 'city_commune',
      name_ar: 'مراكش',
      latitude: 31.6295,
    })
    expect(partialCoords.error).toBeTruthy()

    const validType = validateTaxonomyInput('property_types', {
      code: 'penthouse',
      name_ar: 'بنتهاوس',
      name_fr: 'Penthouse',
      legacy_labels: ['بنتهاوس'],
    })
    expect(validType.error).toBeUndefined()
    expect(validType.data?.code).toBe('penthouse')

    const badCode = validateTaxonomyInput('property_types', {
      code: 'DROP TABLE;',
      name_ar: 'نوع',
    })
    expect(badCode.error).toBeTruthy()
  })

  it('prevents open redirects in auth callback sanitization', () => {
    expect(sanitizeNextRedirect('/properties')).toBe('/properties')
    expect(sanitizeNextRedirect('/admin?tab=locations')).toBe('/admin?tab=locations')
    expect(sanitizeNextRedirect('https://evil.example.com')).toBe('/')
    expect(sanitizeNextRedirect('//evil.example.com/phish')).toBe('/')
    expect(sanitizeNextRedirect('/\\evil.example.com')).toBe('/')
    expect(sanitizeNextRedirect(null)).toBe('/')
  })
})
