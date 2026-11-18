'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  isAllowedMapUrl,
  parseCoordinatePairInput,
  parseLocationLinkOrCoords,
} from '@/lib/geo'
import {
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
  resolveLocationAncestry,
} from '@/lib/catalog-defaults'

const DynamicAdminLocationPicker = dynamic(
  () =>
    import('./AdminLocationPicker').then((mod) => mod.AdminLocationPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-60 w-full animate-pulse rounded-xl border border-[#E2DDD0] bg-[#ECE8DD] flex items-center justify-center text-xs text-[#58655E]">
        جاري تحميل خريطة تحديد الموقع...
      </div>
    ),
  },
)
import {
  ArrowDown,
  ArrowUp,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  Globe,
  Home,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Settings,
  Star,
  Tags,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { buildWhatsappUrl, formatMadPrice } from '@/lib/morocco'
import type {
  AdminDashboardStats,
  Inquiry,
  InquiryStatus,
  LocationVisibility,
  Property,
  PropertyStatus,
  SiteSettings,
  StorageBackendMode,
  TransactionType,
} from '@/lib/types'
import { usePlatform } from './PlatformProvider'
import { AdminLocationsManager } from './admin/AdminLocationsManager'
import { AdminTaxonomyManager } from './admin/AdminTaxonomyManager'

type AdminTab =
  | 'properties'
  | 'inquiries'
  | 'locations'
  | 'taxonomy'
  | 'settings'

interface PropertyFormState {
  id?: string
  title: string
  description: string
  property_type: string
  property_type_code: string
  property_usage_code: string
  transaction_type: TransactionType
  transaction_type_code: string
  price: string
  region_id: string
  province_id: string
  city_id: string
  neighborhood_id: string
  city: string
  neighborhood: string
  address: string
  location_visibility: LocationVisibility
  surface_area: string
  bedrooms: string
  bathrooms: string
  featuresText: string
  amenitiesText: string
  images: string[]
  latitude: string
  longitude: string
  status: PropertyStatus
  featured: boolean
  verified: boolean
  is_demo: boolean
  sourceInquiryId?: string
  sourceInquiryOwner?: string
}

const EMPTY_FORM: PropertyFormState = {
  title: '',
  description: '',
  property_type: 'فيلا',
  property_type_code: 'villa',
  property_usage_code: 'residential',
  transaction_type: 'sale',
  transaction_type_code: 'sale',
  price: '',
  region_id: '',
  province_id: '',
  city_id: '',
  neighborhood_id: '',
  city: 'بنسليمان',
  neighborhood: '',
  address: '',
  location_visibility: 'exact',
  surface_area: '',
  bedrooms: '0',
  bathrooms: '0',
  featuresText: '',
  amenitiesText: '',
  images: [],
  latitude: '',
  longitude: '',
  status: 'published',
  featured: false,
  verified: false,
  is_demo: false,
}

const STATUS_AR: Record<PropertyStatus, string> = {
  draft: 'مسودة',
  pending_review: 'في انتظار المراجعة',
  under_review: 'قيد الفحص',
  changes_requested: 'مطلوب تعديلات',
  published: 'منشور',
  rejected: 'مرفوض',
  sold: 'تم البيع',
  rented: 'تم الكراء',
  unavailable: 'غير متاح',
  expired: 'منتهي الصلاحية',
  archived: 'مؤرشف',
}

const INQUIRY_STATUS_AR: Record<InquiryStatus, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  in_progress: 'قيد المتابعة',
  completed: 'مكتمل',
  archived: 'مؤرشف',
}

const INQUIRY_TYPE_AR: Record<string, string> = {
  general: 'استفسار عام',
  buy: 'شراء عقار',
  rent: 'كراء عقار',
  sell: 'بيع عقار',
  lease_out: 'عرض للكراء',
}

export interface AdminInitialProps {
  initialAuth?: {
    authenticated: boolean
    authConfigured: boolean
    storageMode: StorageBackendMode
    adminEmail: string
    authMode: string
  }
  initialData?: {
    properties: Property[]
    stats: AdminDashboardStats
    inquiries: Inquiry[]
    settings: SiteSettings
  }
}

export function AdminDashboardClient({
  initialAuth,
  initialData,
}: AdminInitialProps = {}) {
  const { catalog, refreshCatalog } = usePlatform()
  const [checkingAuth, setCheckingAuth] = useState(!initialAuth)
  const [authenticated, setAuthenticated] = useState(
    initialAuth?.authenticated ?? false,
  )
  const [authConfigured, setAuthConfigured] = useState(
    initialAuth?.authConfigured ?? false,
  )
  const [storageMode, setStorageMode] = useState<StorageBackendMode>(
    initialAuth?.storageMode ?? 'local-demo',
  )
  const [authMode, setAuthMode] = useState<string>(initialAuth?.authMode ?? '')
  const [adminEmail, setAdminEmail] = useState(initialAuth?.adminEmail ?? '')

  // Login form (zero hardcoded credentials)
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Dashboard state
  const [tab, setTab] = useState<AdminTab>('properties')
  const [properties, setProperties] = useState<Property[]>(
    initialData?.properties ?? [],
  )
  const [stats, setStats] = useState<AdminDashboardStats | null>(
    initialData?.stats ?? null,
  )
  const [inquiries, setInquiries] = useState<Inquiry[]>(
    initialData?.inquiries ?? [],
  )
  const [inquiryFilter, setInquiryFilter] = useState<'all' | InquiryStatus>('all')
  const [inquiryTypeFilter, setInquiryTypeFilter] = useState<'all' | 'owners' | 'seekers'>('all')
  const [propertySearch, setPropertySearch] = useState('')
  const [propertyStatusFilter, setPropertyStatusFilter] = useState<'all' | PropertyStatus>('all')
  const [propertyPage, setPropertyPage] = useState(1)
  const [inquirySearch, setInquirySearch] = useState('')
  const [inquiryPage, setInquiryPage] = useState(1)
  const [deleteCandidate, setDeleteCandidate] = useState<Property | null>(null)
  const [deletingProperty, setDeletingProperty] = useState(false)
  const [deleteInquiryCandidate, setDeleteInquiryCandidate] = useState<Inquiry | null>(null)
  const [deletingInquiry, setDeletingInquiry] = useState(false)
  const [settings, setSettings] = useState<SiteSettings | null>(
    initialData?.settings ?? null,
  )

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
    jumpToTab?: AdminTab
  } | null>(null)

  // Property modal form
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [savingProperty, setSavingProperty] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadProgressText, setUploadProgressText] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)
  const [locationLinkInput, setLocationLinkInput] = useState('')
  const [resolvingLocationLink, setResolvingLocationLink] = useState(false)
  const [locationLinkStatus, setLocationLinkStatus] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const locationDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inFlightLocationUrlRef = useRef<string | null>(null)
  const locationAbortRef = useRef<AbortController | null>(null)

  const loadDashboardData = useCallback(async () => {
    try {
      const [propsRes, inqRes, setRes] = await Promise.all([
        fetch('/api/admin/properties'),
        fetch('/api/admin/inquiries'),
        fetch('/api/settings'),
      ])
      if (propsRes.ok) {
        const pData = (await propsRes.json()) as {
          properties: Property[]
          stats: AdminDashboardStats
        }
        setProperties(pData.properties)
        setStats(pData.stats)
      }
      if (inqRes.ok) {
        const iData = (await inqRes.json()) as { inquiries: Inquiry[] }
        setInquiries(iData.inquiries)
      }
      if (setRes.ok) {
        const sData = (await setRes.json()) as { settings: SiteSettings }
        setSettings(sData.settings)
      }
    } catch {
      setFeedback({ type: 'error', text: 'تعذر تحميل بيانات لوحة التحكم.' })
    }
  }, [])

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth')
      if (!res.ok) return
      const data = (await res.json()) as {
        authenticated: boolean
        authConfigured: boolean
        storageMode: StorageBackendMode
        user?: { email?: string; mode?: string }
      }
      setAuthenticated(data.authenticated)
      setAuthConfigured(data.authConfigured)
      setStorageMode(data.storageMode)
      setAuthMode(data.user?.mode || '')
      setAdminEmail(data.user?.email || '')
      if (data.authenticated) {
        await loadDashboardData()
      }
    } catch {
      setFeedback({ type: 'error', text: 'تعذر التحقق من جلسة المسؤول.' })
    } finally {
      setCheckingAuth(false)
    }
  }, [loadDashboardData])

  useEffect(() => {
    if (initialAuth) return
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) {
        void checkSession()
      }
    })
    return () => {
      cancelled = true
    }
  }, [checkSession, initialAuth])

  useEffect(() => {
    if (!formOpen && !deleteCandidate && !deleteInquiryCandidate) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteCandidate && !deletingProperty) setDeleteCandidate(null)
        else if (deleteInquiryCandidate && !deletingInquiry)
          setDeleteInquiryCandidate(null)
        else if (formOpen && !savingProperty) setFormOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    formOpen,
    deleteCandidate,
    deleteInquiryCandidate,
    deletingProperty,
    deletingInquiry,
    savingProperty,
  ])

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setFeedback(null)
    setLoginLoading(true)
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      })
      const data = (await res.json()) as { error?: string; authenticated?: boolean }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر تسجيل الدخول.',
        })
      } else {
        setLoginPassword('')
        await checkSession()
      }
    } catch {
      setFeedback({ type: 'error', text: 'حدث خطأ أثناء الاتصال بالخادم.' })
    } finally {
      setLoginLoading(false)
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' })
    setAuthenticated(false)
    setProperties([])
    setInquiries([])
    setStats(null)
  }

  function resetLocationResolverState() {
    if (locationDebounceRef.current) {
      clearTimeout(locationDebounceRef.current)
      locationDebounceRef.current = null
    }
    if (locationAbortRef.current) {
      locationAbortRef.current.abort()
      locationAbortRef.current = null
    }
    inFlightLocationUrlRef.current = null
    setLocationLinkInput('')
    setResolvingLocationLink(false)
    setLocationLinkStatus(null)
  }

  const formRegions = useMemo(
    () => getLocationsByType(catalog.locations, 'region'),
    [catalog.locations],
  )
  const formProvinces = useMemo(
    () => getFilteredProvinces(catalog.locations, form.region_id || null),
    [catalog.locations, form.region_id],
  )
  const formCities = useMemo(
    () =>
      getFilteredCities(catalog.locations, {
        regionId: form.region_id || null,
        provinceId: form.province_id || null,
      }),
    [catalog.locations, form.region_id, form.province_id],
  )
  const formNeighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        cityId: form.city_id || null,
        cityNameAr: form.city || null,
      }),
    [catalog.locations, form.city_id, form.city],
  )

  function resolvePropertyTypeOption(labelOrCode: string | null | undefined) {
    const clean = (labelOrCode || '').trim()
    if (!clean) return catalog.propertyTypes[0] || null
    return (
      catalog.propertyTypes.find(
        (pt) =>
          pt.code === clean ||
          pt.name_ar === clean ||
          pt.legacy_labels.includes(clean),
      ) || null
    )
  }

  function resolveCityHierarchy(cityName: string, existingCityId?: string | null) {
    const matchedCity =
      (existingCityId
        ? catalog.locations.find((l) => l.id === existingCityId)
        : null) ||
      catalog.locations.find(
        (l) => l.location_type === 'city_commune' && l.name_ar === cityName,
      )
    if (!matchedCity) {
      return {
        region_id: '',
        province_id: '',
        city_id: '',
      }
    }
    const ancestry = resolveLocationAncestry(catalog.locations, matchedCity.id)
    return {
      region_id: ancestry.region_id || '',
      province_id: ancestry.province_id || '',
      city_id: matchedCity.id,
    }
  }

  function openNewPropertyForm() {
    const defaultType = catalog.propertyTypes[0]
    const defaultCity = getLocationsByType(catalog.locations, 'city_commune')[0]
    const hierarchy = defaultCity
      ? resolveCityHierarchy(defaultCity.name_ar, defaultCity.id)
      : { region_id: '', province_id: '', city_id: '' }

    setForm({
      ...EMPTY_FORM,
      property_type: defaultType?.name_ar || EMPTY_FORM.property_type,
      property_type_code: defaultType?.code || EMPTY_FORM.property_type_code,
      city: defaultCity?.name_ar || EMPTY_FORM.city,
      ...hierarchy,
    })
    setFormError(null)
    resetLocationResolverState()
    setFormOpen(true)
  }

  function openPropertyFromInquiry(inq: Inquiry) {
    setFormError(null)
    resetLocationResolverState()
    const txType: TransactionType =
      inq.inquiry_type === 'lease_out' || inq.inquiry_type === 'rent'
        ? 'rent'
        : 'sale'
    const txCode = txType === 'rent' ? 'long_term_rent' : 'sale'
    const matchedType = resolvePropertyTypeOption(inq.property_type)
    const cityLabel = inq.city || 'بنسليمان'
    const hierarchy = resolveCityHierarchy(cityLabel, null)
    const matchedNh = inq.neighborhood
      ? getFilteredNeighborhoods(catalog.locations, {
          cityId: hierarchy.city_id || null,
          cityNameAr: cityLabel,
        }).find((n) => n.name_ar === inq.neighborhood)
      : null

    const fallbackTitle = `${inq.property_type || 'عقار'} ${
      txType === 'rent' ? 'للكراء' : 'للبيع'
    } في ${cityLabel}${inq.neighborhood ? ` - ${inq.neighborhood}` : ''}`

    const roomsMatch = inq.message.match(/الغرف:\s*(\d+)/)
    const bathsMatch = inq.message.match(/الحمامات:\s*(\d+)/)
    const cleanDescription = inq.message
      .replace(/^الغرف:\s*\d+(?:\s*\|\s*الحمامات:\s*\d+)?\s*\n?/m, '')
      .replace(/^الحمامات:\s*\d+\s*\n?/m, '')
      .trim()

    setForm({
      title: inq.property_title || fallbackTitle,
      description: cleanDescription || inq.message,
      property_type: matchedType?.name_ar || inq.property_type || 'فيلا',
      property_type_code: matchedType?.code || '',
      property_usage_code: 'residential',
      transaction_type: txType,
      transaction_type_code: txCode,
      price: inq.asking_price ? String(inq.asking_price) : '',
      region_id: hierarchy.region_id,
      province_id: hierarchy.province_id,
      city_id: hierarchy.city_id,
      neighborhood_id: matchedNh?.id || '',
      city: cityLabel,
      neighborhood: inq.neighborhood || '',
      address: inq.neighborhood ? `${inq.neighborhood}، ${cityLabel}` : cityLabel,
      location_visibility: 'exact',
      surface_area: inq.surface_area ? String(inq.surface_area) : '',
      bedrooms: roomsMatch ? roomsMatch[1] : '0',
      bathrooms: bathsMatch ? bathsMatch[1] : '0',
      featuresText: '',
      amenitiesText: '',
      images: Array.isArray(inq.images) ? [...inq.images] : [],
      latitude: '',
      longitude: '',
      status: 'pending_review',
      featured: false,
      verified: false,
      is_demo: false,
      sourceInquiryId: inq.id,
      sourceInquiryOwner: `${inq.customer_name} (${inq.phone})`,
    })
    setFormOpen(true)
  }

  function openEditPropertyForm(p: Property) {
    setFormError(null)
    resetLocationResolverState()
    const matchedType = resolvePropertyTypeOption(
      p.property_type_code || p.property_type,
    )
    const hierarchy = resolveCityHierarchy(p.city, p.city_id)
    const matchedNh =
      (p.neighborhood_id
        ? catalog.locations.find((l) => l.id === p.neighborhood_id)
        : null) ||
      (p.neighborhood
        ? getFilteredNeighborhoods(catalog.locations, {
            cityId: hierarchy.city_id || null,
            cityNameAr: p.city,
          }).find((n) => n.name_ar === p.neighborhood)
        : null)

    setForm({
      id: p.id,
      title: p.title,
      description: p.description,
      property_type: p.property_type,
      property_type_code: p.property_type_code || matchedType?.code || '',
      property_usage_code: p.property_usage_code || 'residential',
      transaction_type: p.transaction_type,
      transaction_type_code:
        p.transaction_type_code ||
        (p.transaction_type === 'rent' ? 'long_term_rent' : 'sale'),
      price: String(p.price),
      region_id: p.region_id || hierarchy.region_id,
      province_id: p.province_id || hierarchy.province_id,
      city_id: p.city_id || hierarchy.city_id,
      neighborhood_id: p.neighborhood_id || matchedNh?.id || '',
      city: p.city,
      neighborhood: p.neighborhood,
      address: p.address,
      location_visibility: p.location_visibility || 'exact',
      surface_area: String(p.surface_area),
      bedrooms: String(p.bedrooms),
      bathrooms: String(p.bathrooms),
      featuresText: p.features.join('، '),
      amenitiesText: p.amenities.join('، '),
      images: p.images,
      latitude: p.latitude !== null ? String(p.latitude) : '',
      longitude: p.longitude !== null ? String(p.longitude) : '',
      status: p.status,
      featured: p.featured,
      verified: p.verified,
      is_demo: p.is_demo,
    })
    setFormOpen(true)
  }

  async function handleImageUpload(files: FileList | null) {
    if (!files || files.length === 0) return
    const list = Array.from(files)
    setUploadingImage(true)
    setUploadProgressText(`جاري رفع 1 من ${list.length}...`)
    setFeedback(null)

    const uploadedUrls: string[] = []
    try {
      for (let i = 0; i < list.length; i++) {
        setUploadProgressText(`جاري رفع ${i + 1} من ${list.length}...`)
        const fd = new FormData()
        fd.append('file', list[i])
        const res = await fetch('/api/upload', { method: 'POST', body: fd })
        const data = (await res.json()) as { url?: string; error?: string }
        if (!res.ok || !data.url) {
          throw new Error(data.error || 'فشل رفع إحدى الصور.')
        }
        uploadedUrls.push(data.url)
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }))
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'تعذر رفع الصور.',
      })
    } finally {
      setUploadingImage(false)
      setUploadProgressText('')
    }
  }

  function moveImage(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const target = index + direction
      if (target < 0 || target >= prev.images.length) return prev
      const copy = [...prev.images]
      const [item] = copy.splice(index, 1)
      copy.splice(target, 0, item)
      return { ...prev, images: copy }
    })
  }

  function removeImage(index: number) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
    }))
  }

  async function resolveLocationLink(
    rawValue: string,
    allowRemoteResolve: boolean,
  ) {
    const trimmed = rawValue.trim()
    if (!trimmed) {
      if (allowRemoteResolve) {
        setLocationLinkStatus({
          type: 'error',
          text: 'يرجى لصق رابط خرائط جوجل أو الإحداثيات أولاً.',
        })
      } else {
        setLocationLinkStatus(null)
      }
      return
    }

    const direct = parseLocationLinkOrCoords(trimmed)
    if (direct) {
      setForm((prev) => ({
        ...prev,
        latitude: String(direct.latitude),
        longitude: String(direct.longitude),
      }))
      setLocationLinkStatus({
        type: 'success',
        text: `تم استخراج الإحداثيات (${direct.latitude}, ${direct.longitude}) وتحديث الخريطة بنجاح.`,
      })
      return
    }

    if (!allowRemoteResolve) {
      return
    }

    if (!isAllowedMapUrl(trimmed)) {
      setLocationLinkStatus({
        type: 'error',
        text: 'الرابط المدخل غير مدعوم. يرجى لصق رابط خرائط جوجل صالح (مثل maps.app.goo.gl أو google.com/maps) أو الإحداثيات مثل: 33.7798961, -7.1591167',
      })
      return
    }

    // Prevent duplicate concurrent requests for the same URL
    if (inFlightLocationUrlRef.current === trimmed) {
      return
    }

    if (locationAbortRef.current) {
      locationAbortRef.current.abort()
    }
    const controller = new AbortController()
    locationAbortRef.current = controller
    inFlightLocationUrlRef.current = trimmed

    setResolvingLocationLink(true)
    setLocationLinkStatus(null)
    try {
      const res = await fetch('/api/maps/resolve-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
        signal: controller.signal,
      })
      const data = (await res.json()) as {
        latitude?: number
        longitude?: number
        error?: string
      }
      if (
        !res.ok ||
        typeof data.latitude !== 'number' ||
        typeof data.longitude !== 'number'
      ) {
        setLocationLinkStatus({
          type: 'error',
          text: data.error || 'تعذر استخراج الإحداثيات من هذا الرابط.',
        })
        return
      }
      setForm((prev) => ({
        ...prev,
        latitude: String(data.latitude),
        longitude: String(data.longitude),
      }))
      setLocationLinkStatus({
        type: 'success',
        text: `تم فك الرابط وتحديد الإحداثيات (${data.latitude}, ${data.longitude}) على الخريطة بنجاح.`,
      })
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return
      }
      setLocationLinkStatus({
        type: 'error',
        text: 'حدث خطأ أثناء قراءة رابط الموقع. يمكنك النقر مباشرة على الخريطة أو المحاولة مجدداً.',
      })
    } finally {
      if (inFlightLocationUrlRef.current === trimmed) {
        inFlightLocationUrlRef.current = null
        setResolvingLocationLink(false)
      }
    }
  }

  async function handleSaveProperty(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setFeedback(null)

    const coordCheck = parseCoordinatePairInput(form.latitude, form.longitude)
    if (coordCheck.error) {
      setFormError(coordCheck.error)
      return
    }

    setSavingProperty(true)

    const splitTags = (txt: string) =>
      txt
        .split(/[,،\n]/)
        .map((s) => s.trim())
        .filter(Boolean)

    const deepestLocationId =
      form.neighborhood_id ||
      form.city_id ||
      form.province_id ||
      form.region_id ||
      null

    const payload = {
      title: form.title,
      description: form.description,
      property_type: form.property_type,
      property_type_code: form.property_type_code || null,
      property_usage_code: form.property_usage_code || null,
      transaction_type: form.transaction_type,
      transaction_type_code: form.transaction_type_code || null,
      price: Number(form.price || 0),
      city: form.city,
      neighborhood: form.neighborhood,
      address: form.address,
      location_id: deepestLocationId,
      region_id: form.region_id || null,
      province_id: form.province_id || null,
      city_id: form.city_id || null,
      neighborhood_id: form.neighborhood_id || null,
      location_visibility: form.location_visibility,
      surface_area: Number(form.surface_area || 0),
      bedrooms: Number(form.bedrooms || 0),
      bathrooms: Number(form.bathrooms || 0),
      features: splitTags(form.featuresText),
      amenities: splitTags(form.amenitiesText),
      images: form.images,
      latitude: coordCheck.latitude,
      longitude: coordCheck.longitude,
      status: form.status,
      featured: form.featured,
      verified: form.verified,
      is_demo: form.is_demo,
    }

    try {
      const endpoint = form.id
        ? `/api/admin/properties/${form.id}`
        : '/api/admin/properties'
      const method = form.id ? 'PATCH' : 'POST'
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFormError(data.error || 'تعذر حفظ بيانات العقار.')
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر حفظ بيانات العقار.',
        })
      } else {
        if (!form.id && form.sourceInquiryId) {
          const nextInqStatus: InquiryStatus =
            form.status === 'published' ? 'completed' : 'in_progress'
          await fetch('/api/admin/inquiries', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: form.sourceInquiryId,
              status: nextInqStatus,
            }),
          }).catch(() => undefined)
        }
        setFormOpen(false)
        setFeedback({
          type: 'success',
          text: form.sourceInquiryId
            ? 'تم تحويل طلب المالك إلى إعلان عقاري وتحديث حالة الطلب بنجاح.'
            : data.message || 'تم حفظ العقار بنجاح.',
          jumpToTab: form.sourceInquiryId ? 'properties' : undefined,
        })
        await loadDashboardData()
      }
    } catch {
      setFormError('تعذر الاتصال بالخادم.')
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' })
    } finally {
      setSavingProperty(false)
    }
  }

  async function handleQuickToggle(
    property: Property,
    field: 'status' | 'featured',
  ) {
    const body =
      field === 'status'
        ? { status: property.status === 'published' ? 'draft' : 'published' }
        : { featured: !property.featured }

    const res = await fetch(`/api/admin/properties/${property.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (res.ok) {
      await loadDashboardData()
    }
  }

  async function confirmDeleteProperty() {
    if (!deleteCandidate) return
    setDeletingProperty(true)
    try {
      const res = await fetch(`/api/admin/properties/${deleteCandidate.id}`, {
        method: 'DELETE',
      })
      if (res.ok) {
        setFeedback({ type: 'success', text: 'تم حذف العقار بنجاح.' })
        setDeleteCandidate(null)
        await loadDashboardData()
      } else {
        setFeedback({ type: 'error', text: 'تعذر حذف العقار.' })
      }
    } catch {
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' })
    } finally {
      setDeletingProperty(false)
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    const res = await fetch('/api/admin/inquiries', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    })
    if (res.ok) {
      await loadDashboardData()
    }
  }

  async function confirmDeleteInquiry() {
    if (!deleteInquiryCandidate) return
    setDeletingInquiry(true)
    try {
      const res = await fetch(
        `/api/admin/inquiries?id=${encodeURIComponent(deleteInquiryCandidate.id)}`,
        { method: 'DELETE' },
      )
      if (res.ok) {
        setFeedback({ type: 'success', text: 'تم حذف الطلب بنجاح.' })
        setDeleteInquiryCandidate(null)
        await loadDashboardData()
      } else {
        setFeedback({ type: 'error', text: 'تعذر حذف الطلب.' })
      }
    } catch {
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' })
    } finally {
      setDeletingInquiry(false)
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!settings) return
    setSavingSettings(true)
    setFeedback(null)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر حفظ الإعدادات.',
        })
      } else {
        setFeedback({
          type: 'success',
          text: data.message || 'تم تحديث الإعدادات بنجاح.',
        })
      }
    } finally {
      setSavingSettings(false)
    }
  }

  if (checkingAuth) {
    return (
      <main
        dir="rtl"
        className="min-h-screen flex items-center justify-center bg-[#0C2D26] text-white"
      >
        <p className="text-sm font-medium">جاري التحقق من الصلاحيات...</p>
      </main>
    )
  }

  if (!authenticated) {
    return (
      <main
        dir="rtl"
        className="min-h-screen flex items-center justify-center bg-[#0C2D26] p-6"
      >
        <section className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-8 space-y-6">
          <div className="text-center space-y-2">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full border-2 border-[#C6A052] text-2xl font-bold text-[#123D32]">
              ن
            </span>
            <h1 className="text-2xl font-bold text-[#123D32]">
              بوابة إدارة NFAS IMMO
            </h1>
            <p className="text-xs text-[#58655E]">
              دخول محمي لإدارة العقارات والطلبات وإعدادات المنصة
            </p>
          </div>

          {!authConfigured && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs leading-6 text-amber-900 space-y-1">
              <p className="font-bold">تنبيه التهيئة الأمنية</p>
              <p>
                لم يتم ربط متغيرات المصادقة في الخادم بعد. أضف إعدادات Supabase (
                <span dir="ltr" className="font-mono">
                  NEXT_PUBLIC_SUPABASE_URL
                </span>
                ) أو{' '}
                <span dir="ltr" className="font-mono">
                  ADMIN_EMAIL
                </span>{' '}
                و{' '}
                <span dir="ltr" className="font-mono">
                  ADMIN_PASSWORD
                </span>{' '}
                في ملف البيئة على الخادم لتفعيل الدخول.
              </p>
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
              <span>البريد الإلكتروني للمسؤول</span>
              <input
                type="email"
                required
                dir="ltr"
                autoComplete="username"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@nfas-immo.ma"
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-3 text-sm text-right text-[#202923] outline-none focus:border-[#123D32]"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
              <span>كلمة المرور</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-3 text-sm text-[#202923] outline-none focus:border-[#123D32]"
              />
            </label>

            {feedback && (
              <p
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700"
              >
                {feedback.text}
              </p>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D32] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 transition-colors"
            >
              <Lock className="size-4 text-[#C6A052]" />
              <span>{loginLoading ? 'جاري التحقق...' : 'دخول آمن'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[#ECE8DD] text-center">
            <Link
              href="/"
              className="text-xs font-medium text-[#123D32] hover:underline"
            >
              العودة إلى الموقع الرئيسي
            </Link>
          </div>
        </section>
      </main>
    )
  }

  const ADMIN_PAGE_SIZE = 10

  const filteredProperties = properties.filter((p) => {
    if (propertyStatusFilter !== 'all' && p.status !== propertyStatusFilter) {
      return false
    }
    if (propertySearch.trim()) {
      const q = propertySearch.trim().toLowerCase()
      const text = `${p.title} ${p.city} ${p.neighborhood} ${p.property_type}`.toLowerCase()
      if (!text.includes(q)) return false
    }
    return true
  })
  const propertyTotalPages = Math.max(1, Math.ceil(filteredProperties.length / ADMIN_PAGE_SIZE))
  const safePropertyPage = Math.min(propertyPage, propertyTotalPages)
  const pagedProperties = filteredProperties.slice(
    (safePropertyPage - 1) * ADMIN_PAGE_SIZE,
    safePropertyPage * ADMIN_PAGE_SIZE,
  )

  const filteredInquiries = inquiries.filter((inq) => {
    const isOwnerOffer =
      inq.inquiry_type === 'sell' || inq.inquiry_type === 'lease_out'
    if (inquiryTypeFilter === 'owners' && !isOwnerOffer) {
      return false
    }
    if (inquiryTypeFilter === 'seekers' && isOwnerOffer) {
      return false
    }
    if (inquiryFilter !== 'all' && inq.status !== inquiryFilter) {
      return false
    }
    if (inquirySearch.trim()) {
      const q = inquirySearch.trim().toLowerCase()
      const text = `${inq.customer_name} ${inq.phone} ${inq.email} ${inq.property_title} ${inq.city || ''} ${inq.neighborhood || ''} ${inq.message}`.toLowerCase()
      if (!text.includes(q)) return false
    }
    return true
  })
  const inquiryTotalPages = Math.max(1, Math.ceil(filteredInquiries.length / ADMIN_PAGE_SIZE))
  const safeInquiryPage = Math.min(inquiryPage, inquiryTotalPages)
  const pagedInquiries = filteredInquiries.slice(
    (safeInquiryPage - 1) * ADMIN_PAGE_SIZE,
    safeInquiryPage * ADMIN_PAGE_SIZE,
  )

  return (
    <div dir="rtl" className="min-h-screen bg-[#F7F5EF] text-[#202923]">
      <header className="sticky top-0 z-30 bg-[#123D32] text-white border-b border-[#C6A052]/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-full border border-[#C6A052] text-base font-bold text-[#C6A052]">
              ن
            </span>
            <div>
              <strong className="text-sm sm:text-base font-bold block">
                لوحة تحكم NFAS IMMO
              </strong>
              <span className="text-[11px] text-white/70">
                {adminEmail} ·{' '}
                {storageMode === 'supabase'
                  ? 'قاعدة بيانات Supabase'
                  : 'وضع التخزين المحلي التجريبي'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
            >
              <Home className="size-3.5" />
              <span className="hidden sm:inline">الموقع</span>
            </Link>
            {authMode !== 'dev-preview' && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C6A052] px-3.5 py-2 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064]"
              >
                <LogOut className="size-3.5" />
                <span>خروج</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-8 space-y-8">
        {authMode === 'dev-preview' && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs leading-6 text-amber-900">
            <strong className="font-bold">وضع المعاينة التطويري (بيئة التطوير فقط):</strong>{' '}
            تفتح لوحة التحكم الآن مباشرة بدون تسجيل دخول لتسهيل المعاينة في وضع التطوير (
            <span dir="ltr" className="font-mono">
              NODE_ENV=development
            </span>
            ). تظل المصادقة الكاملة مفعّلة وإلزامية في بيئة الإنتاج وعند ربط Supabase أو إعداد بيانات الإدارة.
          </div>
        )}
        {stats && (
          <section
            aria-label="إحصائيات لوحة الإدارة"
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">إجمالي العقارات</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#123D32]">
                {stats.totalProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">العقارات المنشورة</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
                {stats.publishedProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">العقارات قيد المراجعة</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-700">
                {stats.reviewProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">العقارات المميزة</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#9B7732]">
                {stats.featuredProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">إجمالي الاستفسارات</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#123D32]">
                {stats.totalInquiries}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">أحدث الاستفسارات</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#123D32]">
                {stats.newInquiries}
              </p>
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-white border border-[#E2DDD0] p-1">
            <button
              type="button"
              onClick={() => setTab('properties')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === 'properties'
                  ? 'bg-[#123D32] text-white'
                  : 'text-[#58655E] hover:text-[#202923]'
              }`}
            >
              <Building2 className="size-4" />
              <span>إدارة العقارات</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('inquiries')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === 'inquiries'
                  ? 'bg-[#123D32] text-white'
                  : 'text-[#58655E] hover:text-[#202923]'
              }`}
            >
              <Users className="size-4" />
              <span>الاستفسارات والطلبات</span>
              {stats && stats.newInquiries > 0 && (
                <span className="rounded-full bg-[#C6A052] px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-[#0C2D26]">
                  {stats.newInquiries}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('locations')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === 'locations'
                  ? 'bg-[#123D32] text-white'
                  : 'text-[#58655E] hover:text-[#202923]'
              }`}
            >
              <Globe className="size-4" />
              <span>المواقع الجغرافية</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('taxonomy')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === 'taxonomy'
                  ? 'bg-[#123D32] text-white'
                  : 'text-[#58655E] hover:text-[#202923]'
              }`}
            >
              <Tags className="size-4" />
              <span>التصنيفات والأنواع</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === 'settings'
                  ? 'bg-[#123D32] text-white'
                  : 'text-[#58655E] hover:text-[#202923]'
              }`}
            >
              <Settings className="size-4" />
              <span>إعدادات الوكالة</span>
            </button>
          </div>

          {tab === 'properties' && (
            <button
              type="button"
              onClick={openNewPropertyForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C6A052] px-5 py-2.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064]"
            >
              <Plus className="size-4" />
              <span>إضافة عقار جديد</span>
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{feedback.text}</span>
            </span>
            <div className="flex items-center gap-2">
              {feedback.jumpToTab && feedback.jumpToTab !== tab && (
                <button
                  type="button"
                  onClick={() => {
                    setTab(feedback.jumpToTab as AdminTab)
                    setFeedback(null)
                  }}
                  className="rounded-lg bg-[#123D32] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#0C2D26]"
                >
                  عرض في إدارة العقارات
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="إغلاق التنبيه"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'properties' && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#E2DDD0] p-4">
              <input
                type="search"
                value={propertySearch}
                onChange={(e) => {
                  setPropertySearch(e.target.value)
                  setPropertyPage(1)
                }}
                placeholder="ابحث بالعنوان، المدينة، أو الحي..."
                aria-label="بحث في العقارات"
                className="w-full sm:w-72 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
              />
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    'all',
                    'published',
                    'pending_review',
                    'under_review',
                    'changes_requested',
                    'draft',
                    'rejected',
                    'sold',
                    'rented',
                    'expired',
                    'unavailable',
                    'archived',
                  ] as const
                ).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setPropertyStatusFilter(st)
                        setPropertyPage(1)
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        propertyStatusFilter === st
                          ? 'bg-[#123D32] text-white'
                          : 'bg-[#F7F5EF] text-[#58655E] hover:text-[#202923]'
                      }`}
                    >
                      {st === 'all' ? 'الكل' : STATUS_AR[st]}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
              {filteredProperties.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-[#202923]">
                    {properties.length === 0
                      ? 'لا توجد عقارات مسجلة حالياً.'
                      : 'لا توجد عقارات مطابقة لعوامل التصفية.'}
                  </p>
                  {properties.length === 0 && (
                    <button
                      type="button"
                      onClick={openNewPropertyForm}
                      className="rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      أضف أول عقار
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E2DDD0] bg-[#F7F5EF] text-xs text-[#58655E]">
                        <th className="py-3 px-5">العقار</th>
                        <th className="py-3 px-4">الموقع</th>
                        <th className="py-3 px-4">المعاملة</th>
                        <th className="py-3 px-4">السعر</th>
                        <th className="py-3 px-4">الحالة</th>
                        <th className="py-3 px-5 text-left">إجراءات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DD] text-xs sm:text-sm">
                      {pagedProperties.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F7F5EF]/50">
                          <td className="py-3.5 px-5">
                            <p className="font-bold text-[#123D32]">{p.title}</p>
                            <p className="text-xs text-[#58655E]">
                              {p.property_type} · {p.surface_area} م²
                              {p.is_demo ? ' · عرض تجريبي' : ''}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#202923]">
                            {p.neighborhood ? `${p.city} - ${p.neighborhood}` : p.city}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {p.transaction_type === 'rent' ? 'للكراء' : 'للبيع'}
                          </td>
                          <td className="py-3.5 px-4 font-bold tabular-nums text-[#123D32] whitespace-nowrap">
                            {formatMadPrice(p.price)}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            {STATUS_AR[p.status]}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleQuickToggle(p, 'status')}
                                title={
                                  p.status === 'published'
                                    ? 'إلغاء النشر'
                                    : 'نشر العقار'
                                }
                                className="rounded-lg border border-[#E2DDD0] p-2 text-[#123D32] hover:bg-[#F7F5EF]"
                              >
                                {p.status === 'published' ? (
                                  <Eye className="size-4" />
                                ) : (
                                  <EyeOff className="size-4 text-[#58655E]" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleQuickToggle(p, 'featured')}
                                title={p.featured ? 'إلغاء التمييز' : 'تمييز العقار'}
                                className="rounded-lg border border-[#E2DDD0] p-2 hover:bg-[#F7F5EF]"
                              >
                                <Star
                                  className={`size-4 ${
                                    p.featured
                                      ? 'fill-[#C6A052] text-[#C6A052]'
                                      : 'text-[#58655E]'
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditPropertyForm(p)}
                                title="تعديل"
                                className="rounded-lg border border-[#E2DDD0] p-2 text-[#123D32] hover:bg-[#F7F5EF]"
                              >
                                <Pencil className="size-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteCandidate(p)}
                                title="حذف"
                                className="rounded-lg border border-[#E2DDD0] p-2 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {propertyTotalPages > 1 && (
              <div className="flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  disabled={safePropertyPage <= 1}
                  onClick={() => setPropertyPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  السابق
                </button>
                <span className="tabular-nums text-[#58655E]">
                  صفحة {safePropertyPage} من {propertyTotalPages}
                </span>
                <button
                  type="button"
                  disabled={safePropertyPage >= propertyTotalPages}
                  onClick={() => setPropertyPage((p) => Math.min(propertyTotalPages, p + 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  التالي
                </button>
              </div>
            )}
          </section>
        )}

        {tab === 'inquiries' && (
          <section className="space-y-4">
            <div className="rounded-2xl bg-white border border-[#E2DDD0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="search"
                  value={inquirySearch}
                  onChange={(e) => {
                    setInquirySearch(e.target.value)
                    setInquiryPage(1)
                  }}
                  placeholder="ابحث بالاسم، الهاتف، أو المدينة..."
                  aria-label="بحث في الاستفسارات"
                  className="w-full sm:w-72 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
                />
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'كل الأنواع' },
                      { id: 'owners', label: 'عروض عقارات الملاك (بيع / كراء)' },
                      { id: 'seekers', label: 'استفسارات العملاء' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setInquiryTypeFilter(item.id)
                        setInquiryPage(1)
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                        inquiryTypeFilter === item.id
                          ? 'bg-[#C6A052] text-[#0C2D26]'
                          : 'bg-[#F7F5EF] text-[#58655E] hover:text-[#202923]'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#ECE8DD]">
                {(['all', 'new', 'contacted', 'in_progress', 'completed', 'archived'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setInquiryFilter(st)
                        setInquiryPage(1)
                      }}
                      className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
                        inquiryFilter === st
                          ? 'bg-[#123D32] text-white'
                          : 'bg-[#F7F5EF] text-[#58655E] hover:text-[#202923]'
                      }`}
                    >
                      {st === 'all' ? 'كل الحالات' : INQUIRY_STATUS_AR[st]}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
              {filteredInquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#58655E]">
                  لا توجد استفسارات مطابقة لهذه الحالة حالياً.
                </div>
              ) : (
                <div className="divide-y divide-[#ECE8DD]">
                  {pagedInquiries.map((inq) => {
                    const isOwnerOffer =
                      inq.inquiry_type === 'sell' ||
                      inq.inquiry_type === 'lease_out'
                    const waHref = buildWhatsappUrl(
                      inq.phone,
                      `السلام عليكم ${inq.customer_name}، نتواصل معكم من فريق NFAS IMMO بخصوص طلبكم${
                        inq.property_title ? `: ${inq.property_title}` : '.'
                      }`,
                    )

                    return (
                      <article
                        key={inq.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                      >
                        <div className="space-y-2.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <strong className="text-sm text-[#123D32]">
                              {inq.customer_name}
                            </strong>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                isOwnerOffer
                                  ? 'bg-[#123D32]/10 text-[#123D32]'
                                  : 'bg-[#F7F5EF] text-[#58655E]'
                              }`}
                            >
                              {INQUIRY_TYPE_AR[inq.inquiry_type] ||
                                inq.inquiry_type}
                            </span>
                            <span className="rounded-md bg-[#ECE8DD] px-2 py-0.5 text-[11px] font-medium text-[#202923]">
                              {INQUIRY_STATUS_AR[inq.status]}
                            </span>
                            {inq.property_title && (
                              <span className="font-semibold text-[#9B7732]">
                                {inq.property_title}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-[#202923]">
                            <span dir="ltr" className="font-mono">
                              {inq.phone}
                            </span>
                            {inq.email && (
                              <span dir="ltr" className="text-[#58655E]">
                                · {inq.email}
                              </span>
                            )}
                            <a
                              href={`tel:${inq.phone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E2DDD0] bg-[#F7F5EF] px-2 py-1 text-[11px] font-medium text-[#123D32] hover:bg-[#ECE8DD]"
                            >
                              <Phone className="size-3" />
                              <span>اتصال</span>
                            </a>
                            {waHref.startsWith('http') && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                              >
                                <MessageCircle className="size-3" />
                                <span>واتساب</span>
                              </a>
                            )}
                          </div>

                          {(inq.city ||
                            inq.property_type ||
                            inq.surface_area ||
                            inq.asking_price) && (
                            <div className="flex flex-wrap gap-3 rounded-lg bg-[#F7F5EF] border border-[#E2DDD0] px-3 py-2 text-xs text-[#123D32]">
                              {inq.property_type && (
                                <span>النوع: {inq.property_type}</span>
                              )}
                              {inq.city && (
                                <span>
                                  الموقع:{' '}
                                  {inq.neighborhood
                                    ? `${inq.city} - ${inq.neighborhood}`
                                    : inq.city}
                                </span>
                              )}
                              {inq.surface_area ? (
                                <span className="tabular-nums">
                                  المساحة: {inq.surface_area} م²
                                </span>
                              ) : null}
                              {inq.asking_price ? (
                                <span className="tabular-nums font-bold">
                                  السعر المقترح: {formatMadPrice(inq.asking_price)}
                                  {inq.inquiry_type === 'lease_out'
                                    ? ' / شهر'
                                    : ''}
                                </span>
                              ) : null}
                            </div>
                          )}

                          <p className="text-sm text-[#58655E] leading-6 whitespace-pre-line">
                            {inq.message}
                          </p>

                          {inq.images && inq.images.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {inq.images.map((imgUrl, idx) => (
                                <a
                                  key={`${imgUrl}-${idx}`}
                                  href={imgUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="معاينة الصورة بالحجم الكامل"
                                  className="group relative size-18 rounded-lg overflow-hidden border border-[#E2DDD0] bg-[#ECE8DD] block"
                                >
                                  <Image
                                    src={imgUrl}
                                    alt={`صورة عقار مالك ${idx + 1}`}
                                    fill
                                    sizes="72px"
                                    referrerPolicy="no-referrer"
                                    className="object-cover"
                                  />
                                  <span className="absolute bottom-1 left-1 rounded bg-black/65 p-0.5 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                                    <ExternalLink className="size-3" />
                                  </span>
                                </a>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap lg:flex-col items-stretch lg:items-end gap-2 shrink-0">
                          {isOwnerOffer && (
                            <button
                              type="button"
                              onClick={() => openPropertyFromInquiry(inq)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#123D32] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
                            >
                              <FilePlus2 className="size-3.5 text-[#C6A052]" />
                              <span>تحويل إلى إعلان عقاري</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`تغيير حالة طلب ${inq.customer_name}`}
                              value={inq.status}
                              onChange={(e) =>
                                void handleInquiryStatus(
                                  inq.id,
                                  e.target.value as InquiryStatus,
                                )
                              }
                              className="rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2 text-xs font-medium text-[#202923]"
                            >
                              <option value="new">جديد</option>
                              <option value="contacted">تم التواصل</option>
                              <option value="in_progress">قيد المتابعة</option>
                              <option value="completed">مكتمل</option>
                              <option value="archived">مؤرشف</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => setDeleteInquiryCandidate(inq)}
                              title="حذف الطلب"
                              aria-label={`حذف طلب ${inq.customer_name}`}
                              className="rounded-lg border border-[#E2DDD0] p-2 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="size-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>

            {inquiryTotalPages > 1 && (
              <div className="flex items-center justify-center gap-3 text-xs">
                <button
                  type="button"
                  disabled={safeInquiryPage <= 1}
                  onClick={() => setInquiryPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  السابق
                </button>
                <span className="tabular-nums text-[#58655E]">
                  صفحة {safeInquiryPage} من {inquiryTotalPages}
                </span>
                <button
                  type="button"
                  disabled={safeInquiryPage >= inquiryTotalPages}
                  onClick={() => setInquiryPage((p) => Math.min(inquiryTotalPages, p + 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  التالي
                </button>
              </div>
            )}
          </section>
        )}

        {tab === 'locations' && (
          <AdminLocationsManager onCatalogMutated={refreshCatalog} />
        )}

        {tab === 'taxonomy' && (
          <AdminTaxonomyManager onCatalogMutated={refreshCatalog} />
        )}

        {tab === 'settings' && settings && (
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-8 space-y-5 max-w-3xl"
          >
            <h2 className="text-lg font-bold text-[#123D32]">
              إعدادات التواصل والواجهة الرئيسية
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>اسم الوكالة</span>
                <input
                  type="text"
                  value={settings.agency_name}
                  onChange={(e) =>
                    setSettings({ ...settings, agency_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>رقم الهاتف</span>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-right text-[#202923]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>رقم واتساب (مع رمز الدولة مثل 2126...)</span>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.whatsapp}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-right text-[#202923]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>البريد الإلكتروني</span>
                <input
                  type="email"
                  dir="ltr"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-right text-[#202923]"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>العنوان</span>
              <input
                type="text"
                value={settings.address}
                onChange={(e) =>
                  setSettings({ ...settings, address: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>العنوان الرئيسي في الواجهة</span>
              <input
                type="text"
                value={settings.hero_title}
                onChange={(e) =>
                  setSettings({ ...settings, hero_title: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>النص التوضيحي في الواجهة</span>
              <textarea
                rows={2}
                value={settings.hero_subtitle}
                onChange={(e) =>
                  setSettings({ ...settings, hero_subtitle: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>عنوان محركات البحث (SEO Title)</span>
              <input
                type="text"
                value={settings.seo_title}
                onChange={(e) =>
                  setSettings({ ...settings, seo_title: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>وصف محركات البحث (SEO Description)</span>
              <textarea
                rows={2}
                value={settings.seo_description}
                onChange={(e) =>
                  setSettings({ ...settings, seo_description: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-[#123D32] px-6 py-3 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
            >
              {savingSettings ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
            </button>
          </form>
        )}
      </main>

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="property-form-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#ECE8DD] pb-4">
              <h2 id="property-form-modal-title" className="text-xl font-bold text-[#123D32]">
                {form.id
                  ? 'تعديل بيانات العقار'
                  : form.sourceInquiryId
                    ? 'تحويل طلب المالك إلى إعلان عقاري'
                    : 'إضافة عقار جديد'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="إغلاق النموذج"
                className="rounded-lg p-1.5 text-[#58655E] hover:text-[#202923]"
              >
                <X className="size-5" />
              </button>
            </div>

            {form.sourceInquiryId && (
              <div className="rounded-xl bg-[#F7F5EF] border border-[#C6A052]/50 px-4 py-3 text-xs leading-6 text-[#123D32]">
                <strong className="font-bold">تحويل طلب المالك:</strong>{' '}
                تم استيراد بيانات وصور العقار المرسلة من{' '}
                <span dir="ltr" className="font-semibold">
                  {form.sourceInquiryOwner}
                </span>
                . راجع التفاصيل وحدد الموقع على الخريطة، ثم احفظ كمسودة (قيد المراجعة) أو اختر «منشور» لإظهاره فوراً في الموقع.
              </div>
            )}

            <form
              onSubmit={(e) => void handleSaveProperty(e)}
              className="space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#58655E]">
                  <span>عنوان العقار *</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>نوع العقار *</span>
                  <select
                    value={form.property_type_code || form.property_type}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = catalog.propertyTypes.find(
                        (pt) => pt.code === val || pt.name_ar === val,
                      )
                      setForm({
                        ...form,
                        property_type: matched ? matched.name_ar : val,
                        property_type_code: matched ? matched.code : '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    {form.property_type &&
                      !catalog.propertyTypes.some(
                        (pt) =>
                          pt.code === form.property_type_code ||
                          pt.name_ar === form.property_type,
                      ) && (
                        <option value={form.property_type}>
                          {form.property_type}
                        </option>
                      )}
                    {catalog.propertyTypes.map((pt) => (
                      <option key={pt.id} value={pt.code}>
                        {pt.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>استعمال العقار</span>
                  <select
                    value={form.property_usage_code}
                    onChange={(e) =>
                      setForm({ ...form, property_usage_code: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="">غير محدد</option>
                    {catalog.propertyUsages.map((usage) => (
                      <option key={usage.id} value={usage.code}>
                        {usage.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>نوع المعاملة *</span>
                  <select
                    value={form.transaction_type_code || form.transaction_type}
                    onChange={(e) => {
                      const code = e.target.value
                      const matched = catalog.transactionTypes.find(
                        (tx) => tx.code === code,
                      )
                      const legacyTx: TransactionType =
                        matched?.legacy_code === 'rent' || code.includes('rent')
                          ? 'rent'
                          : 'sale'
                      setForm({
                        ...form,
                        transaction_type: legacyTx,
                        transaction_type_code: code,
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    {catalog.transactionTypes.map((tx) => (
                      <option key={tx.id} value={tx.code}>
                        {tx.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>السعر (درهم مغربي) *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm tabular-nums text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>المساحة (م²) *</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.surface_area}
                    onChange={(e) =>
                      setForm({ ...form, surface_area: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm tabular-nums text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>إظهار الموقع على الخريطة العامة</span>
                  <select
                    value={form.location_visibility}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        location_visibility: e.target.value as LocationVisibility,
                      })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="exact">موقع دقيق (Exact)</option>
                    <option value="approximate">موقع تقريبي (Approximate)</option>
                    <option value="city_only">المدينة فقط بدون نقطة (City only)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>الجهة</span>
                  <select
                    value={form.region_id}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        region_id: e.target.value,
                        province_id: '',
                        city_id: '',
                        neighborhood_id: '',
                      })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="">كل الجهات</option>
                    {formRegions.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>الإقليم / العمالة</span>
                  <select
                    value={form.province_id}
                    onChange={(e) => {
                      const provId = e.target.value
                      const prov = catalog.locations.find((l) => l.id === provId)
                      setForm({
                        ...form,
                        region_id: prov?.parent_id || form.region_id,
                        province_id: provId,
                        city_id: '',
                        neighborhood_id: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="">كل الأقاليم والعمالات</option>
                    {formProvinces.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {prov.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>المدينة *</span>
                  <select
                    value={form.city}
                    onChange={(e) => {
                      const cityName = e.target.value
                      const hierarchy = resolveCityHierarchy(cityName, null)
                      setForm({
                        ...form,
                        city: cityName,
                        region_id: hierarchy.region_id || form.region_id,
                        province_id: hierarchy.province_id || form.province_id,
                        city_id: hierarchy.city_id,
                        neighborhood: '',
                        neighborhood_id: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    {form.city &&
                      !formCities.some((c) => c.name_ar === form.city) && (
                        <option value={form.city}>{form.city}</option>
                      )}
                    {formCities.map((city) => (
                      <option key={city.id} value={city.name_ar}>
                        {city.name_ar}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>الحي</span>
                  <input
                    type="text"
                    list="admin-form-neighborhoods"
                    value={form.neighborhood}
                    onChange={(e) => {
                      const val = e.target.value
                      const matched = formNeighborhoods.find(
                        (n) => n.name_ar === val,
                      )
                      setForm({
                        ...form,
                        neighborhood: val,
                        neighborhood_id: matched?.id || '',
                      })
                    }}
                    placeholder="اختر الحي أو أدخله..."
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                  <datalist id="admin-form-neighborhoods">
                    {formNeighborhoods.map((nh) => (
                      <option key={nh.id} value={nh.name_ar} />
                    ))}
                  </datalist>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>عدد الغرف</span>
                  <input
                    type="number"
                    min={0}
                    value={form.bedrooms}
                    onChange={(e) =>
                      setForm({ ...form, bedrooms: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm tabular-nums text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>عدد الحمامات</span>
                  <input
                    type="number"
                    min={0}
                    value={form.bathrooms}
                    onChange={(e) =>
                      setForm({ ...form, bathrooms: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm tabular-nums text-[#202923]"
                  />
                </label>

                <div className="sm:col-span-2 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="admin-location-link-input"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123D32]"
                    >
                      <Link2 className="size-3.5 text-[#C6A052]" />
                      <span>رابط الموقع (Google Maps أو إحداثيات مباشرة)</span>
                    </label>
                    <span className="text-[11px] text-[#58655E]">
                      يدعم روابط maps.app.goo.gl و google.com/maps أو (33.6167, -7.1167)
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="admin-location-link-input"
                      type="text"
                      dir="ltr"
                      value={locationLinkInput}
                      onChange={(e) => {
                        const val = e.target.value
                        setLocationLinkInput(val)
                        if (locationDebounceRef.current) {
                          clearTimeout(locationDebounceRef.current)
                          locationDebounceRef.current = null
                        }
                        const immediate = parseLocationLinkOrCoords(val)
                        if (immediate) {
                          void resolveLocationLink(val, false)
                          return
                        }
                        if (isAllowedMapUrl(val.trim())) {
                          locationDebounceRef.current = setTimeout(() => {
                            void resolveLocationLink(val, true)
                          }, 350)
                        } else if (!val.trim()) {
                          setLocationLinkStatus(null)
                        }
                      }}
                      onPaste={(e) => {
                        const pasted = e.clipboardData.getData('text')
                        if (pasted) {
                          if (locationDebounceRef.current) {
                            clearTimeout(locationDebounceRef.current)
                            locationDebounceRef.current = null
                          }
                          void resolveLocationLink(pasted, true)
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          if (locationDebounceRef.current) {
                            clearTimeout(locationDebounceRef.current)
                            locationDebounceRef.current = null
                          }
                          void resolveLocationLink(locationLinkInput, true)
                        }
                      }}
                      placeholder="https://maps.app.goo.gl/... أو https://www.google.com/maps/... أو 33.7798961,-7.1591167"
                      className="flex-1 rounded-xl border border-[#E2DDD0] bg-white px-3.5 py-2.5 text-xs text-left text-[#202923] outline-none focus:border-[#123D32]"
                    />
                    <button
                      type="button"
                      disabled={resolvingLocationLink}
                      onClick={() => {
                        if (locationDebounceRef.current) {
                          clearTimeout(locationDebounceRef.current)
                          locationDebounceRef.current = null
                        }
                        void resolveLocationLink(locationLinkInput, true)
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#123D32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 shrink-0"
                    >
                      {resolvingLocationLink ? (
                        <Loader2 className="size-3.5 animate-spin text-[#C6A052]" />
                      ) : (
                        <MapPin className="size-3.5 text-[#C6A052]" />
                      )}
                      <span>
                        {resolvingLocationLink ? 'جاري الاستخراج...' : 'استخراج الموقع'}
                      </span>
                    </button>
                  </div>
                  {resolvingLocationLink && (
                    <p
                      role="status"
                      className="flex items-center gap-1.5 text-[11px] font-medium text-[#58655E]"
                    >
                      <Loader2 className="size-3 animate-spin text-[#C6A052]" />
                      <span>جاري قراءة الرابط المختصر واستخراج الإحداثيات...</span>
                    </p>
                  )}
                  {locationLinkStatus && (
                    <p
                      role="status"
                      className={`text-[11px] font-medium ${
                        locationLinkStatus.type === 'success'
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {locationLinkStatus.text}
                    </p>
                  )}
                </div>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>خط العرض (Latitude)</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="33.6167"
                    value={form.latitude}
                    onChange={(e) =>
                      setForm({ ...form, latitude: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-right text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>خط الطول (Longitude)</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="-7.1167"
                    value={form.longitude}
                    onChange={(e) =>
                      setForm({ ...form, longitude: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-right text-[#202923]"
                  />
                </label>
              </div>

              <DynamicAdminLocationPicker
                latitude={form.latitude}
                longitude={form.longitude}
                city={form.city}
                onChangeCoordinates={(lat, lng) =>
                  setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
              />

              <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                <span>الوصف التفصيلي بالعربية</span>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>المميزات (مفصولة بفاصلة)</span>
                  <input
                    type="text"
                    value={form.featuresText}
                    onChange={(e) =>
                      setForm({ ...form, featuresText: e.target.value })
                    }
                    placeholder="مسبح، حديقة، مرآب"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>المرافق القريبة (مفصولة بفاصلة)</span>
                  <input
                    type="text"
                    value={form.amenitiesText}
                    onChange={(e) =>
                      setForm({ ...form, amenitiesText: e.target.value })
                    }
                    placeholder="قرب الشاطئ، مدارس، متاجر"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>
              </div>

              <div className="space-y-3 rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#123D32]">
                    صور العقار ({form.images.length})
                  </span>
                  <label className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-3.5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0C2D26]">
                    <Upload className="size-3.5" />
                    <span>{uploadingImage ? (uploadProgressText || 'جاري الرفع...') : 'رفع صور'}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={(e) => void handleImageUpload(e.target.files)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {form.images.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {form.images.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white border border-[#E2DDD0] p-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative size-12 rounded overflow-hidden shrink-0 bg-[#ECE8DD]">
                            <Image
                              src={url}
                              alt={`صورة ${idx + 1}`}
                              fill
                              sizes="48px"
                              referrerPolicy="no-referrer"
                              className="object-cover"
                            />
                          </div>
                          <span className="text-xs font-mono text-[#58655E] truncate">
                            #{idx + 1}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            aria-label="تقديم الصورة"
                            className="p-1 text-[#58655E] disabled:opacity-30"
                          >
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            aria-label="تأخير الصورة"
                            className="p-1 text-[#58655E] disabled:opacity-30"
                          >
                            <ArrowDown className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            aria-label="حذف الصورة"
                            className="p-1 text-red-700"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#202923]">
                <label className="flex items-center gap-2">
                  <span>الحالة:</span>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as PropertyStatus,
                      })
                    }
                    className="rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-1.5"
                  >
                    {(Object.keys(STATUS_AR) as PropertyStatus[]).map((st) => (
                      <option key={st} value={st}>
                        {STATUS_AR[st]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) =>
                      setForm({ ...form, featured: e.target.checked })
                    }
                  />
                  <span>عقار مميز</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.verified}
                    onChange={(e) =>
                      setForm({ ...form, verified: e.target.checked })
                    }
                  />
                  <span>معطيات موثقة</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_demo}
                    onChange={(e) =>
                      setForm({ ...form, is_demo: e.target.checked })
                    }
                  />
                  <span>عقار تجريبي</span>
                </label>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#ECE8DD]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#E2DDD0] px-5 py-2.5 text-xs font-medium text-[#58655E]"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingProperty}
                  className="rounded-xl bg-[#123D32] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
                >
                  {savingProperty ? 'جاري الحفظ...' : 'حفظ العقار'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-4 shadow-xl">
            <h3
              id="confirm-delete-title"
              className="text-lg font-bold text-[#123D32]"
            >
              تأكيد حذف العقار
            </h3>
            <p className="text-sm text-[#58655E] leading-6">
              هل أنت متأكد من رغبتك في حذف العقار{' '}
              <strong className="text-[#202923]">
                &ldquo;{deleteCandidate.title}&rdquo;
              </strong>
              ؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingProperty}
                onClick={() => setDeleteCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deletingProperty}
                onClick={() => void confirmDeleteProperty()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deletingProperty ? 'جاري الحذف...' : 'نعم، احذف العقار'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteInquiryCandidate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-inquiry-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-4 shadow-xl">
            <h3
              id="confirm-delete-inquiry-title"
              className="text-lg font-bold text-[#123D32]"
            >
              تأكيد حذف الطلب
            </h3>
            <p className="text-sm text-[#58655E] leading-6">
              هل أنت متأكد من رغبتك في حذف طلب{' '}
              <strong className="text-[#202923]">
                {deleteInquiryCandidate.customer_name}
              </strong>
              ؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingInquiry}
                onClick={() => setDeleteInquiryCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deletingInquiry}
                onClick={() => void confirmDeleteInquiry()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deletingInquiry ? 'جاري الحذف...' : 'نعم، احذف الطلب'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
