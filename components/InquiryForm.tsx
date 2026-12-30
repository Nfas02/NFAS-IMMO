'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  CheckCircle2,
  Info,
  LogIn,
  MessageCircle,
  Send,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
} from '@/lib/catalog-defaults'
import { LOCALE_HEADER_NAME, localizePath } from '@/lib/i18n'
import {
  getLocalizedLocationName,
  getLocalizedTaxonomyName,
} from '@/lib/i18n-content'
import { buildWhatsappUrl } from '@/lib/morocco'
import { getVisiblePropertyTypes } from '@/lib/site-content'
import type { InquiryType } from '@/lib/types'
import { usePlatform } from './PlatformProvider'

interface InquiryFormProps {
  defaultType?: InquiryType
  propertyId?: string
  propertyTitle?: string
  heading?: string
  subtitle?: string
  showTypeSelector?: boolean
}

const INQUIRY_TYPE_VALUES: InquiryType[] = [
  'general',
  'buy',
  'rent',
  'sell',
  'lease_out',
]

const MAX_OWNER_FILE_BYTES = 4 * 1024 * 1024
const ALLOWED_OWNER_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const NO_ROOMS_PROPERTY_TYPES = new Set([
  'أراضٍ',
  'فلاحي',
  'أرض صالحة للبناء',
  'أرض فلاحية',
  'ضيعة فلاحية',
  'مرآب (كراج)',
  'موقف سيارات',
  'buildable_land',
  'agricultural_land',
  'farm',
  'garage',
  'parking',
])

export function InquiryForm({
  defaultType = 'general',
  propertyId,
  propertyTitle,
  heading,
  subtitle,
  showTypeSelector = true,
}: InquiryFormProps) {
  const { locale, t, catalog, currentUser, settings } = usePlatform()

  const regions = useMemo(
    () => getLocationsByType(catalog.locations, 'region'),
    [catalog.locations],
  )
  const visiblePropertyTypes = useMemo(
    () => getVisiblePropertyTypes(catalog.propertyTypes, settings),
    [catalog.propertyTypes, settings],
  )
  const defaultPropertyTypeLabel =
    visiblePropertyTypes[0]?.name_ar || catalog.propertyTypes[0]?.name_ar || 'فيلا'

  const [customerName, setCustomerName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [inquiryType, setInquiryType] = useState<InquiryType>(defaultType)
  const [ownerTitle, setOwnerTitle] = useState('')
  const [propertyType, setPropertyType] = useState<string>(
    defaultPropertyTypeLabel,
  )
  const [regionId, setRegionId] = useState('')
  const [provinceId, setProvinceId] = useState('')
  const [cityId, setCityId] = useState('')
  const [city, setCity] = useState('')
  const [neighborhoodId, setNeighborhoodId] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [surfaceArea, setSurfaceArea] = useState('')
  const [askingPrice, setAskingPrice] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [bathrooms, setBathrooms] = useState('')
  const [ownerImages, setOwnerImages] = useState<string[]>([])
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadProgressText, setUploadProgressText] = useState('')
  const [message, setMessage] = useState(
    propertyTitle
      ? locale === 'fr'
        ? `Je souhaite obtenir plus de détails et planifier une visite pour le bien : ${propertyTitle}`
        : locale === 'en'
          ? `I would like more details and to schedule a viewing for: ${propertyTitle}`
          : `أرغب في الحصول على تفاصيل إضافية ومعاينة العقار: ${propertyTitle}`
      : '',
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const canUploadOwnerPhotos = Boolean(
    currentUser &&
      currentUser.accountStatus === 'active' &&
      (currentUser.role === 'owner' ||
        currentUser.role === 'agent' ||
        currentUser.role === 'admin' ||
        currentUser.role === 'super_admin'),
  )

  const isOwnerSubmission =
    inquiryType === 'sell' || inquiryType === 'lease_out'
  const showRoomsInputs =
    isOwnerSubmission && !NO_ROOMS_PROPERTY_TYPES.has(propertyType)

  const provinces = useMemo(
    () =>
      getFilteredProvinces(catalog.locations, regionId || null, {
        requireParent: true,
      }),
    [catalog.locations, regionId],
  )

  const cities = useMemo(
    () =>
      getFilteredCities(
        catalog.locations,
        {
          regionId: regionId || null,
          provinceId: provinceId || null,
          requireParent: true,
        },
      ),
    [catalog.locations, regionId, provinceId],
  )

  const cityNeighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        regionId: regionId || null,
        provinceId: provinceId || null,
        cityId: cityId || null,
        requireParent: true,
      }),
    [catalog.locations, regionId, provinceId, cityId],
  )

  const selectedCityNode = useMemo(
    () => cities.find((c) => c.id === cityId),
    [cities, cityId],
  )
  const localizedCityDisplay = selectedCityNode
    ? getLocalizedLocationName(selectedCityNode, locale)
    : city

  const whatsappPhotoUrl = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    locale === 'fr'
      ? `Bonjour NFAS IMMO, je souhaite partager les photos d'un bien ${
          inquiryType === 'lease_out' ? 'à louer' : 'à vendre'
        }${localizedCityDisplay ? ` à ${localizedCityDisplay}` : ''}.`
      : locale === 'en'
        ? `Hello NFAS IMMO, I would like to send photos of a property ${
            inquiryType === 'lease_out' ? 'for rent' : 'for sale'
          }${localizedCityDisplay ? ` in ${localizedCityDisplay}` : ''}.`
        : `مرحباً فريق NFAS IMMO، أرغب في إرسال صور عقار معروض ${
            inquiryType === 'lease_out' ? 'للكراء' : 'للبيع'
          }${city ? ` بمدينة ${city}` : ''}.`,
  )

  async function handleOwnerPhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const files = input.files
    if (!files || files.length === 0) return

    if (!canUploadOwnerPhotos) {
      setError(
        locale === 'fr'
          ? "L'envoi direct de photos nécessite un compte propriétaire ou agent actif."
          : locale === 'en'
            ? 'Direct photo uploads require signing in with an active owner or agent account.'
            : 'يتطلب رفع الصور مباشرة تسجيل الدخول بحساب مالك أو وكيل عقاري نشط.',
      )
      input.value = ''
      return
    }

    const remainingSlots = Math.max(0, 5 - ownerImages.length)
    if (remainingSlots === 0) {
      setError(
        locale === 'fr'
          ? 'Vous pouvez joindre 5 photos maximum par bien.'
          : locale === 'en'
            ? 'You can attach up to 5 photos per property.'
            : 'يمكنك إرفاق 5 صور كحد أقصى لكل عقار.',
      )
      input.value = ''
      return
    }

    const selected = Array.from(files).slice(0, remainingSlots)
    for (const file of selected) {
      if (!ALLOWED_OWNER_MIMES.has(file.type)) {
        setError(
          locale === 'fr'
            ? 'Seules les images JPG, PNG ou WEBP sont autorisées.'
            : locale === 'en'
              ? 'Only JPG, PNG, or WEBP images are allowed.'
              : 'يُسمح فقط برفع صور بصيغة JPG أو PNG أو WEBP.',
        )
        input.value = ''
        return
      }
      if (file.size > MAX_OWNER_FILE_BYTES) {
        setError(
          locale === 'fr'
            ? `Le fichier "${file.name}" dépasse 4 Mo.`
            : locale === 'en'
              ? `Image "${file.name}" exceeds 4 MB.`
              : `حجم الصورة "${file.name}" يتجاوز 4 ميغابايت.`,
        )
        input.value = ''
        return
      }
    }

    setUploadingPhoto(true)
    setUploadProgressText(t.inquiry.uploading)
    setError(null)
    try {
      const uploaded: string[] = []
      for (let i = 0; i < selected.length; i++) {
        setUploadProgressText(`${t.inquiry.uploading} (${i + 1}/${selected.length})`)
        const fd = new FormData()
        fd.append('file', selected[i])
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { [LOCALE_HEADER_NAME]: locale },
          body: fd,
        })
        const data = (await res.json()) as { url?: string; error?: string }
        if (!res.ok || !data.url) {
          throw new Error(data.error || t.inquiry.uploadError)
        }
        uploaded.push(data.url)
      }
      setOwnerImages((prev) => [...prev, ...uploaded])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.inquiry.uploadError)
    } finally {
      setUploadingPhoto(false)
      setUploadProgressText('')
      input.value = ''
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setSubmitting(true)

    const roomNotes: string[] = []
    if (showRoomsInputs && bedrooms.trim()) {
      roomNotes.push(`${t.propertyDetail.bedrooms}: ${bedrooms.trim()}`)
    }
    if (showRoomsInputs && bathrooms.trim()) {
      roomNotes.push(`${t.propertyDetail.bathrooms}: ${bathrooms.trim()}`)
    }
    const composedMessage =
      isOwnerSubmission && roomNotes.length > 0
        ? `${roomNotes.join(' | ')}\n${message.trim()}`
        : message

    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [LOCALE_HEADER_NAME]: locale,
        },
        body: JSON.stringify({
          locale,
          customer_name: customerName,
          phone,
          email,
          inquiry_type: inquiryType,
          property_id: propertyId ?? null,
          property_title: isOwnerSubmission
            ? ownerTitle.trim()
            : propertyTitle ?? '',
          message: composedMessage,
          ...(isOwnerSubmission
            ? {
                property_type: propertyType,
                region_id: regionId || null,
                province_id: provinceId || null,
                city_id: cityId || null,
                city,
                neighborhood_id: neighborhoodId || null,
                neighborhood,
                surface_area: surfaceArea ? Number(surfaceArea) : null,
                asking_price: askingPrice ? Number(askingPrice) : null,
                images: ownerImages,
              }
            : {}),
        }),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setError(data.error || t.inquiry.errorDefault)
      } else {
        setSuccess(data.message || t.inquiry.successDefault)
        setCustomerName('')
        setPhone('')
        setEmail('')
        setOwnerTitle('')
        setRegionId('')
        setProvinceId('')
        setCityId('')
        setCity('')
        setNeighborhoodId('')
        setNeighborhood('')
        setSurfaceArea('')
        setAskingPrice('')
        setBedrooms('')
        setBathrooms('')
        setOwnerImages([])
        if (!propertyTitle) setMessage('')
      }
    } catch {
      setError(t.common.connectionError)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-8 space-y-5"
    >
      {(heading || subtitle) && (
        <div className="space-y-1.5">
          {heading && (
            <h3 className="text-xl font-bold text-[#123D32]">{heading}</h3>
          )}
          {subtitle && <p className="text-sm text-[#58655E]">{subtitle}</p>}
        </div>
      )}

      {showTypeSelector && (
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#58655E]">
            {t.admin.inquiries.headers.type}
          </span>
          <div className="flex flex-wrap gap-2">
            {INQUIRY_TYPE_VALUES.map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setInquiryType(val)}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  inquiryType === val
                    ? 'bg-[#123D32] text-white'
                    : 'bg-[#F7F5EF] text-[#202923] hover:bg-[#ECE8DD]'
                }`}
              >
                {t.inquiryTypes[val]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>{t.inquiry.fullNameLabel}</span>
          <input
            type="text"
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder={t.inquiry.fullNamePlaceholder}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>

        <label className="space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>{t.inquiry.phoneLabel}</span>
          <input
            type="tel"
            required
            dir="ltr"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.inquiry.phonePlaceholder}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>
      </div>

      <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
        <span>{t.inquiry.emailLabel}</span>
        <input
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t.inquiry.emailPlaceholder}
          className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
        />
      </label>

      {isOwnerSubmission && (
        <div className="rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-4 space-y-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-[#123D32]">
              {t.inquiry.ownerSectionHeading} (
              {inquiryType === 'sell'
                ? t.transactions.sale
                : t.transactions.rent}
              )
            </p>
            <p className="flex items-start gap-1.5 text-[11px] leading-5 text-[#58655E]">
              <Info className="size-3.5 text-[#C6A052] shrink-0 mt-0.5" />
              <span>
                {locale === 'fr'
                  ? 'Les détails et photos de votre bien sont transmis à notre équipe pour révision, géolocalisation et publication.'
                  : locale === 'en'
                    ? 'Your property details and photos are sent to our advisory team for review, map placement, and publication.'
                    : 'ترسل بيانات العقار وصوره إلى فريق الإدارة للمراجعة والتواصل معك لتحديد الموقع ونشره في الكتالوج العام.'}
              </span>
            </p>
          </div>

          <label className="block space-y-1 text-xs font-medium text-[#58655E]">
            <span>
              {locale === 'fr'
                ? 'Titre court proposé (optionnel)'
                : locale === 'en'
                  ? 'Proposed short title (optional)'
                  : 'عنوان مختصر مقترح للعقار (اختياري)'}
            </span>
            <input
              type="text"
              value={ownerTitle}
              onChange={(e) => setOwnerTitle(e.target.value)}
              placeholder={
                locale === 'fr'
                  ? inquiryType === 'lease_out'
                    ? 'Ex : Appartement meublé à louer proche plage'
                    : 'Ex : Villa moderne avec jardin à Benslimane'
                  : locale === 'en'
                    ? inquiryType === 'lease_out'
                      ? 'e.g., Furnished apartment for rent near beach'
                      : 'e.g., Modern villa with garden in Benslimane'
                    : inquiryType === 'lease_out'
                      ? 'مثال: شقة مفروشة للكراء قرب الشاطئ'
                      : 'مثال: فيلا حديثة بحديقة في بنسليمان'
              }
              className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32]"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.propertyTypeLabel}</span>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32]"
              >
                {visiblePropertyTypes.map((pt) => (
                  <option key={pt.id} value={pt.name_ar}>
                    {getLocalizedTaxonomyName(pt, 'property_types', locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.regionLabel}</span>
              <select
                required={isOwnerSubmission}
                value={regionId}
                onChange={(e) => {
                  setRegionId(e.target.value)
                  setProvinceId('')
                  setCityId('')
                  setCity('')
                  setNeighborhoodId('')
                  setNeighborhood('')
                }}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32]"
              >
                <option value="">{t.inquiry.selectRegion}</option>
                {regions.map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {getLocalizedLocationName(reg, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.provinceLabel}</span>
              <select
                required={isOwnerSubmission && provinces.length > 0}
                disabled={!regionId || provinces.length === 0}
                value={provinceId}
                onChange={(e) => {
                  setProvinceId(e.target.value)
                  setCityId('')
                  setCity('')
                  setNeighborhoodId('')
                  setNeighborhood('')
                }}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!regionId
                    ? t.inquiry.selectRegionFirst
                    : provinces.length === 0
                      ? t.inquiry.noProvinces
                      : t.inquiry.selectProvince}
                </option>
                {provinces.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {getLocalizedLocationName(prov, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.cityLabel}</span>
              <select
                required={isOwnerSubmission}
                disabled={(!provinceId && cities.length === 0) || cities.length === 0}
                value={cityId}
                onChange={(e) => {
                  const chosenId = e.target.value
                  const chosenCity = cities.find((c) => c.id === chosenId)
                  setCityId(chosenId)
                  setCity(chosenCity ? chosenCity.name_ar : '')
                  setNeighborhoodId('')
                  setNeighborhood('')
                }}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!regionId
                    ? t.inquiry.selectRegionFirst
                    : !provinceId && cities.length === 0
                      ? t.inquiry.selectProvinceFirst
                      : cities.length === 0
                        ? t.inquiry.noCities
                        : t.inquiry.selectCity}
                </option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getLocalizedLocationName(c, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.neighborhoodLabel}</span>
              <select
                disabled={!cityId || cityNeighborhoods.length === 0}
                value={neighborhoodId}
                onChange={(e) => {
                  const chosenId = e.target.value
                  const chosenNh = cityNeighborhoods.find(
                    (n) => n.id === chosenId,
                  )
                  setNeighborhoodId(chosenId)
                  setNeighborhood(chosenNh ? chosenNh.name_ar : '')
                }}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="">
                  {!cityId
                    ? t.inquiry.selectCityFirst
                    : cityNeighborhoods.length === 0
                      ? t.inquiry.noNeighborhoods
                      : t.inquiry.selectNeighborhood}
                </option>
                {cityNeighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {getLocalizedLocationName(n, locale)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.surfaceLabel}</span>
              <input
                type="number"
                min={0}
                value={surfaceArea}
                onChange={(e) => setSurfaceArea(e.target.value)}
                placeholder="220"
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm tabular-nums text-[#202923] outline-none focus:border-[#123D32]"
              />
            </label>

            {showRoomsInputs && (
              <>
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.propertyDetail.bedrooms}</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={bedrooms}
                    onChange={(e) => setBedrooms(e.target.value)}
                    placeholder="3"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm tabular-nums text-[#202923] outline-none focus:border-[#123D32]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.propertyDetail.bathrooms}</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={bathrooms}
                    onChange={(e) => setBathrooms(e.target.value)}
                    placeholder="2"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm tabular-nums text-[#202923] outline-none focus:border-[#123D32]"
                  />
                </label>
              </>
            )}

            <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.inquiry.askingPriceLabel}</span>
              <input
                type="number"
                min={0}
                value={askingPrice}
                onChange={(e) => setAskingPrice(e.target.value)}
                placeholder={inquiryType === 'lease_out' ? '6500' : '1450000'}
                className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm tabular-nums text-[#202923] outline-none focus:border-[#123D32]"
              />
            </label>
          </div>

          <div className="space-y-2.5">
            {canUploadOwnerPhotos ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#58655E]">
                    {t.inquiry.photosLabel}
                  </span>
                  <label className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D32] px-3 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0C2D26]">
                    <Upload className="size-3.5" />
                    <span>
                      {uploadingPhoto
                        ? uploadProgressText || t.inquiry.uploading
                        : t.inquiry.uploadButton}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingPhoto || ownerImages.length >= 5}
                      onChange={(e) => void handleOwnerPhotoUpload(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {ownerImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {ownerImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="relative size-16 rounded-lg overflow-hidden border border-[#E2DDD0] bg-white"
                      >
                        <Image
                          src={url}
                          alt={`${t.inquiry.propertyImageAlt} ${idx + 1}`}
                          fill
                          sizes="64px"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setOwnerImages((prev) =>
                              prev.filter((_, i) => i !== idx),
                            )
                          }
                          aria-label={t.inquiry.removeImageAria}
                          className="absolute top-0.5 end-0.5 rounded bg-black/70 p-0.5 text-white hover:bg-red-700"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-[#E2DDD0] bg-white px-3.5 py-3 space-y-2">
                <p className="text-xs font-semibold text-[#123D32]">
                  {locale === 'fr'
                    ? 'L’ajout direct de photos est réservé aux annonceurs connectés'
                    : locale === 'en'
                      ? 'Direct photo upload is reserved for signed-in property owners & agents'
                      : 'إرفاق صور العقار محمي للمعلنين المسجلين'}
                </p>
                <p className="text-[11px] leading-5 text-[#58655E]">
                  {locale === 'fr'
                    ? 'Vous pouvez envoyer les informations de votre bien dès maintenant : notre équipe vous contactera par WhatsApp pour récupérer les photos, ou connectez-vous avec un compte propriétaire/agence.'
                    : locale === 'en'
                      ? 'You can submit your property details now and our team will reach out via WhatsApp to collect photos, or sign in with an owner/agent account to upload them directly.'
                      : 'يمكنك إرسال تفاصيل عقارك الآن، وسيتواصل معك فريق NFAS IMMO لاستلام الصور عبر واتساب، أو يمكنك تسجيل الدخول بحساب مالك/وكيل لرفع الصور مباشرة.'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Link
                    href={localizePath(
                      `/auth/login?next=${encodeURIComponent(localizePath('/#contact', locale))}`,
                      locale,
                    )}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D32] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0C2D26] transition-colors"
                  >
                    <LogIn className="size-3.5" />
                    <span>{t.nav.login}</span>
                  </Link>
                  <a
                    href={whatsappPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-1.5 text-[11px] font-semibold text-[#123D32] hover:border-[#123D32] transition-colors"
                  >
                    <MessageCircle className="size-3.5 text-[#123D32]" />
                    <span>{t.overlays.whatsappLabel}</span>
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
        <span>{t.inquiry.messageLabel}</span>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            isOwnerSubmission
              ? t.inquiry.messageOwnerPlaceholder
              : t.inquiry.messageGeneralPlaceholder
          }
          className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-[#202923] outline-none focus:border-[#123D32]"
        />
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800"
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || uploadingPhoto}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D32] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 transition-colors"
      >
        <Send className="size-4" />
        <span>
          {submitting ? t.inquiry.submitting : t.inquiry.submitBtn}
        </span>
      </button>
    </form>
  )
}

