'use client'

import { useMemo, useState } from 'react'
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import {
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
} from '@/lib/catalog-defaults'
import {
  getLocalizedLocationName,
  getLocalizedTaxonomyName,
} from '@/lib/i18n-content'
import { getVisiblePropertyTypes } from '@/lib/site-content'
import { usePlatform } from './PlatformProvider'

export interface FilterValues {
  q: string
  type: string
  regionId?: string
  provinceId?: string
  cityId?: string
  city: string
  neighborhoodId?: string
  neighborhood: string
  transaction: string
  minPrice: string
  maxPrice: string
  minArea: string
  bedrooms: string
  bathrooms: string
}

export const EMPTY_FILTER_VALUES: FilterValues = {
  q: '',
  type: '',
  regionId: '',
  provinceId: '',
  cityId: '',
  city: '',
  neighborhoodId: '',
  neighborhood: '',
  transaction: '',
  minPrice: '',
  maxPrice: '',
  minArea: '',
  bedrooms: '',
  bathrooms: '',
}

interface SearchFilterBarProps {
  values: FilterValues
  onChange: (next: FilterValues) => void
  onSubmit: (next: FilterValues) => void
  onReset: () => void
  compact?: boolean
}

export function SearchFilterBar({
  values,
  onChange,
  onSubmit,
  onReset,
  compact = false,
}: SearchFilterBarProps) {
  const { catalog, locale, t, settings } = usePlatform()
  const [showAdvanced, setShowAdvanced] = useState(!compact)
  const visiblePropertyTypes = useMemo(
    () => getVisiblePropertyTypes(catalog.propertyTypes, settings),
    [catalog.propertyTypes, settings],
  )

  const regions = useMemo(
    () => getLocationsByType(catalog.locations, 'region'),
    [catalog.locations],
  )
  const provinces = useMemo(
    () =>
      getFilteredProvinces(catalog.locations, values.regionId || null, {
        requireParent: true,
      }),
    [catalog.locations, values.regionId],
  )
  const cities = useMemo(
    () =>
      getFilteredCities(
        catalog.locations,
        {
          regionId: values.regionId || null,
          provinceId: values.provinceId || null,
          requireParent: true,
        },
      ),
    [catalog.locations, values.regionId, values.provinceId],
  )

  const selectedCityNode = useMemo(() => {
    if (values.cityId) {
      return cities.find((c) => c.id === values.cityId) || null
    }
    if (values.city) {
      const clean = values.city.trim().toLowerCase()
      return (
        cities.find(
          (c) =>
            c.name_ar === values.city.trim() ||
            c.name_fr.toLowerCase() === clean ||
            (c.name_en || '').toLowerCase() === clean,
        ) || null
      )
    }
    return null
  }, [cities, values.cityId, values.city])

  const neighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        regionId: values.regionId || null,
        provinceId: values.provinceId || null,
        cityId: selectedCityNode?.id || values.cityId || null,
        cityNameAr: selectedCityNode ? null : values.city || null,
        requireParent: true,
      }),
    [
      catalog.locations,
      values.regionId,
      values.provinceId,
      selectedCityNode,
      values.cityId,
      values.city,
    ],
  )

  const selectedNeighborhoodNode = useMemo(() => {
    if (values.neighborhoodId) {
      return neighborhoods.find((n) => n.id === values.neighborhoodId) || null
    }
    if (values.neighborhood) {
      const clean = values.neighborhood.trim().toLowerCase()
      return (
        neighborhoods.find(
          (n) =>
            n.name_ar === values.neighborhood.trim() ||
            n.name_fr.toLowerCase() === clean ||
            (n.name_en || '').toLowerCase() === clean,
        ) || null
      )
    }
    return null
  }, [neighborhoods, values.neighborhoodId, values.neighborhood])

  const updateField = (key: keyof FilterValues, val: string) => {
    const next: FilterValues = { ...values, [key]: val }
    if (key === 'regionId') {
      next.provinceId = ''
      next.cityId = ''
      next.city = ''
      next.neighborhoodId = ''
      next.neighborhood = ''
    } else if (key === 'provinceId') {
      next.cityId = ''
      next.city = ''
      next.neighborhoodId = ''
      next.neighborhood = ''
    }
    onChange(next)
  }

  const handleCitySelect = (cityId: string) => {
    if (!cityId) {
      onChange({
        ...values,
        cityId: '',
        city: '',
        neighborhoodId: '',
        neighborhood: '',
      })
      return
    }
    const chosen = cities.find((c) => c.id === cityId)
    onChange({
      ...values,
      cityId,
      city: chosen ? chosen.name_ar : '',
      neighborhoodId: '',
      neighborhood: '',
    })
  }

  const handleNeighborhoodSelect = (neighborhoodId: string) => {
    if (!neighborhoodId) {
      onChange({
        ...values,
        neighborhoodId: '',
        neighborhood: '',
      })
      return
    }
    const chosen = neighborhoods.find((n) => n.id === neighborhoodId)
    onChange({
      ...values,
      neighborhoodId,
      neighborhood: chosen ? chosen.name_ar : '',
    })
  }

  const provinceDisabled = !values.regionId || provinces.length === 0
  const cityDisabled =
    (!values.provinceId && cities.length === 0) || cities.length === 0
  const neighborhoodDisabled =
    (!selectedCityNode && !values.cityId) || neighborhoods.length === 0

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(values)
      }}
      className="rounded-2xl bg-white border border-[#E2DDD0] p-4 sm:p-5 text-[#202923] shadow-lg"
    >
      <div className="grid gap-3 md:grid-cols-3">
        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.searchAria}</span>
          <input
            type="text"
            value={values.q}
            onChange={(e) => updateField('q', e.target.value)}
            placeholder={t.search.searchPlaceholder}
            className="bg-transparent text-sm font-medium text-[#202923] placeholder:text-[#86928B] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.transactionLabel}</span>
          <select
            value={values.transaction}
            onChange={(e) => updateField('transaction', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">{t.search.allTransactions}</option>
            {catalog.transactionTypes.map((tx) => (
              <option key={tx.id} value={tx.code}>
                {getLocalizedTaxonomyName(tx, 'transaction_types', locale)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.typeLabel}</span>
          <select
            value={values.type}
            onChange={(e) => updateField('type', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">{t.search.allTypes}</option>
            {visiblePropertyTypes.map((pt) => (
              <option key={pt.id} value={pt.code}>
                {getLocalizedTaxonomyName(pt, 'property_types', locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Deterministic 4-level Moroccan Location Cascade: Region -> Province -> City -> Neighborhood */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.regionLabel}</span>
          <select
            data-location-level="region"
            value={values.regionId || ''}
            onChange={(e) => updateField('regionId', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">{t.search.allRegions}</option>
            {regions.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {getLocalizedLocationName(reg, locale)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.provinceLabel}</span>
          <select
            data-location-level="province"
            value={values.provinceId || ''}
            disabled={provinceDisabled}
            onChange={(e) => updateField('provinceId', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">
              {!values.regionId
                ? t.search.selectRegionFirst
                : provinces.length === 0
                  ? t.search.noProvinces
                  : t.search.allProvinces}
            </option>
            {provinces.map((prov) => (
              <option key={prov.id} value={prov.id}>
                {getLocalizedLocationName(prov, locale)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.cityLabel}</span>
          <select
            data-location-level="city"
            value={selectedCityNode?.id || values.cityId || ''}
            disabled={cityDisabled}
            onChange={(e) => handleCitySelect(e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">
              {!values.regionId
                ? t.search.selectRegionFirst
                : !values.provinceId && cities.length === 0
                  ? t.search.selectProvinceFirst
                  : cities.length === 0
                    ? t.search.noCities
                    : t.search.allCities}
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {getLocalizedLocationName(city, locale)}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>{t.search.neighborhoodLabel}</span>
          <select
            data-location-level="neighborhood"
            value={selectedNeighborhoodNode?.id || values.neighborhoodId || ''}
            disabled={neighborhoodDisabled}
            onChange={(e) => handleNeighborhoodSelect(e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="">
              {!selectedCityNode && !values.cityId
                ? t.search.selectCityFirst
                : neighborhoods.length === 0
                  ? t.search.noNeighborhoods
                  : t.search.allNeighborhoods}
            </option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.id}>
                {getLocalizedLocationName(n, locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {showAdvanced && (
        <div className="mt-3 pt-3 border-t border-[#ECE8DD] space-y-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>{t.search.minPriceLabel}</span>
              <input
                type="number"
                min={0}
                value={values.minPrice}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder={t.map.minPlaceholder}
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>{t.search.maxPriceLabel}</span>
              <input
                type="number"
                min={0}
                value={values.maxPrice}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder={t.map.maxPlaceholder}
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>{t.search.minAreaLabel}</span>
              <input
                type="number"
                min={0}
                value={values.minArea}
                onChange={(e) => updateField('minArea', e.target.value)}
                placeholder="100"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>{t.search.bedroomsLabel}</span>
              <select
                value={values.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">{t.search.anyCount}</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>{t.search.bathroomsLabel}</span>
              <select
                value={values.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">{t.search.anyCount}</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
              </select>
            </label>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {compact && (
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] px-3.5 py-2 text-xs font-medium text-[#202923] hover:bg-[#F7F5EF] transition-colors whitespace-nowrap"
            >
              <SlidersHorizontal className="size-3.5 text-[#123D32]" />
              <span>{t.search.toggleAdvanced}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] px-4 py-2.5 text-xs font-medium text-[#58655E] hover:text-[#202923] hover:bg-[#F7F5EF] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="size-3.5" />
            <span>{t.search.resetFilters}</span>
          </button>

          <button
            type="submit"
            aria-label={t.search.searchAria}
            className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors whitespace-nowrap"
          >
            <Search className="size-3.5" />
            <span>{t.search.submitSearch}</span>
          </button>
        </div>
      </div>
    </form>
  )
}
