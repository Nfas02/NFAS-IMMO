'use client'

import { useMemo, useState } from 'react'
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import {
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
} from '@/lib/catalog-defaults'
import { usePlatform } from './PlatformProvider'

export interface FilterValues {
  q: string
  type: string
  regionId?: string
  provinceId?: string
  city: string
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
  city: '',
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
  const { catalog } = usePlatform()
  const [showAdvanced, setShowAdvanced] = useState(!compact)

  const regions = useMemo(
    () => getLocationsByType(catalog.locations, 'region'),
    [catalog.locations],
  )
  const provinces = useMemo(
    () => getFilteredProvinces(catalog.locations, values.regionId || null),
    [catalog.locations, values.regionId],
  )
  const cities = useMemo(
    () =>
      getFilteredCities(catalog.locations, {
        regionId: values.regionId || null,
        provinceId: values.provinceId || null,
      }),
    [catalog.locations, values.regionId, values.provinceId],
  )
  const neighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        cityNameAr: values.city || null,
      }),
    [catalog.locations, values.city],
  )

  const updateField = (key: keyof FilterValues, val: string) => {
    const next: FilterValues = { ...values, [key]: val }
    if (key === 'regionId') {
      next.provinceId = ''
      next.city = ''
      next.neighborhood = ''
    } else if (key === 'provinceId') {
      next.city = ''
      next.neighborhood = ''
    } else if (key === 'city') {
      next.neighborhood = ''
    }
    onChange(next)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(values)
      }}
      className="rounded-2xl bg-white border border-[#E2DDD0] p-4 sm:p-5 text-[#202923] shadow-lg"
    >
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>بحث بالكلمة المفتاحية</span>
          <input
            type="text"
            value={values.q}
            onChange={(e) => updateField('q', e.target.value)}
            placeholder="فيلا، شقة، حي..."
            className="bg-transparent text-sm font-medium text-[#202923] placeholder:text-[#86928B] outline-none"
          />
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>نوع المعاملة</span>
          <select
            value={values.transaction}
            onChange={(e) => updateField('transaction', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">بيع أو كراء</option>
            {catalog.transactionTypes.map((tx) => (
              <option key={tx.id} value={tx.code}>
                {tx.name_ar}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>نوع العقار</span>
          <select
            value={values.type}
            onChange={(e) => updateField('type', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">جميع الأنواع</option>
            {catalog.propertyTypes.map((pt) => (
              <option key={pt.id} value={pt.code}>
                {pt.name_ar}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>المدينة</span>
          <select
            value={values.city}
            onChange={(e) => updateField('city', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">كل المدن</option>
            {cities.map((city) => (
              <option key={city.id} value={city.name_ar}>
                {city.name_ar}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
          <span>الحي</span>
          <select
            value={values.neighborhood}
            onChange={(e) => updateField('neighborhood', e.target.value)}
            className="bg-transparent text-sm font-medium text-[#202923] outline-none"
          >
            <option value="">كل الأحياء</option>
            {neighborhoods.map((n) => (
              <option key={n.id} value={n.name_ar}>
                {n.name_ar}
              </option>
            ))}
          </select>
        </label>
      </div>

      {showAdvanced && (
        <div className="mt-3 pt-3 border-t border-[#ECE8DD] space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>الجهة (تصفية هرمية للمغرب)</span>
              <select
                value={values.regionId || ''}
                onChange={(e) => updateField('regionId', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">جميع جهات المغرب (12 جهة)</option>
                {regions.map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {reg.name_ar}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>الإقليم / العمالة</span>
              <select
                value={values.provinceId || ''}
                onChange={(e) => updateField('provinceId', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">جميع الأقاليم والعمالات</option>
                {provinces.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name_ar}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>الحد الأدنى للسعر (د.م.)</span>
              <input
                type="number"
                min={0}
                value={values.minPrice}
                onChange={(e) => updateField('minPrice', e.target.value)}
                placeholder="مثال: 500000"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>الحد الأقصى للسعر (د.م.)</span>
              <input
                type="number"
                min={0}
                value={values.maxPrice}
                onChange={(e) => updateField('maxPrice', e.target.value)}
                placeholder="مثال: 3500000"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>المساحة الدنيا (م²)</span>
              <input
                type="number"
                min={0}
                value={values.minArea}
                onChange={(e) => updateField('minArea', e.target.value)}
                placeholder="مثال: 100"
                className="bg-transparent text-sm font-medium tabular-nums text-[#202923] placeholder:text-[#86928B] outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>عدد الغرف (على الأقل)</span>
              <select
                value={values.bedrooms}
                onChange={(e) => updateField('bedrooms', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">الكل</option>
                <option value="1">1+</option>
                <option value="2">2+</option>
                <option value="3">3+</option>
                <option value="4">4+</option>
                <option value="5">5+</option>
              </select>
            </label>

            <label className="flex flex-col gap-1 rounded-xl bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#58655E]">
              <span>عدد الحمامات (على الأقل)</span>
              <select
                value={values.bathrooms}
                onChange={(e) => updateField('bathrooms', e.target.value)}
                className="bg-transparent text-sm font-medium text-[#202923] outline-none"
              >
                <option value="">الكل</option>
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
              <span>
                {showAdvanced
                  ? 'إخفاء الفلاتر المتقدمة'
                  : 'فلاتر متقدمة (الجهة، السعر، المساحة، الغرف)'}
              </span>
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
            <span>إعادة تعيين</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] transition-colors whitespace-nowrap"
          >
            <Search className="size-3.5" />
            <span>بحث عن العقارات</span>
          </button>
        </div>
      </div>
    </form>
  )
}
