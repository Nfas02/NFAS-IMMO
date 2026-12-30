'use client'

import dynamic from 'next/dynamic'
import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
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
  Moon,
  Pencil,
  Phone,
  Plus,
  Settings,
  Star,
  Sun,
  Tags,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  getCityCoordinates,
  getFilteredCities,
  getFilteredNeighborhoods,
  getFilteredProvinces,
  getLocationsByType,
  inspectAndRepairPropertyLocation,
  resolveCityHierarchy,
} from '@/lib/catalog-defaults'
import {
  isAllowedMapUrl,
  parseCoordinatePairInput,
  parseLocationLinkOrCoords,
} from '@/lib/geo'
import {
  LOCALE_SWITCHER_LABELS,
  SUPPORTED_LOCALES,
  localizePath,
} from '@/lib/i18n'
import {
  getLocalizedLocationName,
  getLocalizedProperty,
  getLocalizedTaxonomyName,
  resolveTransactionBadgeLabel,
} from '@/lib/i18n-content'
import { buildWhatsappUrl, formatMadPrice } from '@/lib/morocco'
import { getResolvedLogo } from '@/lib/site-content'
import type {
  AdminDashboardStats,
  Inquiry,
  InquiryStatus,
  LocationVisibility,
  Property,
  PropertyStatus,
  PropertyTranslations,
  SiteSettings,
  SiteSettingsTranslations,
  StorageBackendMode,
  SuggestedLocation,
  TransactionType,
} from '@/lib/types'
import { usePlatform } from './PlatformProvider'
import { AdminLocationsManager } from './admin/AdminLocationsManager'
import { AdminSiteControlPanel } from './admin/AdminSiteControlPanel'
import { AdminTaxonomyManager } from './admin/AdminTaxonomyManager'

function AdminPickerLoading() {
  const { t } = usePlatform()
  return (
    <div className="h-60 w-full animate-pulse rounded-xl border border-[#E2DDD0] bg-[#ECE8DD] flex items-center justify-center text-xs text-[#58655E]">
      {t.map.loadingText}
    </div>
  )
}

const DynamicAdminLocationPicker = dynamic(
  () =>
    import('./AdminLocationPicker').then((mod) => mod.AdminLocationPicker),
  {
    ssr: false,
    loading: () => <AdminPickerLoading />,
  },
)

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
  title_fr: string
  description_fr: string
  address_fr: string
  featuresText_fr: string
  amenitiesText_fr: string
  title_en: string
  description_en: string
  address_en: string
  featuresText_en: string
  amenitiesText_en: string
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
  title_fr: '',
  description_fr: '',
  address_fr: '',
  featuresText_fr: '',
  amenitiesText_fr: '',
  title_en: '',
  description_en: '',
  address_en: '',
  featuresText_en: '',
  amenitiesText_en: '',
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

const PROPERTY_STATUS_KEYS: PropertyStatus[] = [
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
  const {
    locale,
    dir,
    t,
    setLocale,
    theme,
    toggleTheme,
    catalog,
    refreshCatalog,
    refreshSettings,
  } = usePlatform()

  const themeToggleLabel =
    theme === 'dark'
      ? locale === 'fr'
        ? 'Activer le mode clair'
        : locale === 'en'
          ? 'Switch to light mode'
          : 'تفعيل الوضع الفاتح'
      : locale === 'fr'
        ? 'Activer le mode sombre'
        : locale === 'en'
          ? 'Switch to dark mode'
          : 'تفعيل الوضع الداكن'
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
  const [hierarchyWarning, setHierarchyWarning] = useState<string | null>(null)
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
        fetch('/api/admin/properties', { cache: 'no-store' }),
        fetch('/api/admin/inquiries', { cache: 'no-store' }),
        fetch('/api/settings', { cache: 'no-store' }),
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
      if (!propsRes.ok || !inqRes.ok || !setRes.ok) {
        setFeedback({ type: 'error', text: t.admin.messages.loadError })
      }
    } catch {
      setFeedback({ type: 'error', text: t.admin.messages.loadError })
    }
  }, [t.admin.messages.loadError])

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
      setFeedback({ type: 'error', text: t.admin.messages.connectError })
    } finally {
      setCheckingAuth(false)
    }
  }, [loadDashboardData, t.admin.messages.connectError])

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
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      })
      const data = (await res.json()) as { error?: string; authenticated?: boolean }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.loginError,
        })
      } else {
        setLoginPassword('')
        await checkSession()
      }
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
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
    () =>
      getFilteredProvinces(catalog.locations, form.region_id || null, {
        requireParent: true,
      }),
    [catalog.locations, form.region_id],
  )
  const formCities = useMemo(
    () =>
      getFilteredCities(
        catalog.locations,
        {
          regionId: form.region_id || null,
          provinceId: form.province_id || null,
          requireParent: true,
        },
      ),
    [catalog.locations, form.region_id, form.province_id],
  )
  const formNeighborhoods = useMemo(
    () =>
      getFilteredNeighborhoods(catalog.locations, {
        regionId: form.region_id || null,
        provinceId: form.province_id || null,
        cityId: form.city_id || null,
        requireParent: true,
      }),
    [catalog.locations, form.region_id, form.province_id, form.city_id],
  )

  const selectedCityCenter = useMemo(
    () =>
      getCityCoordinates(catalog.locations, {
        cityId: form.city_id || null,
        cityName: form.city || null,
      }),
    [catalog.locations, form.city_id, form.city],
  )

  const pickerDisplayCity = useMemo(() => {
    const matched =
      (form.city_id
        ? catalog.locations.find((l) => l.id === form.city_id)
        : null) ||
      formCities.find(
        (c) =>
          c.name_ar === form.city ||
          c.name_fr.toLowerCase() === form.city.toLowerCase() ||
          (c.name_en || '').toLowerCase() === form.city.toLowerCase(),
      )
    return matched ? getLocalizedLocationName(matched, locale) : form.city
  }, [catalog.locations, formCities, form.city_id, form.city, locale])

  function resolvePropertyTypeOption(labelOrCode: string | null | undefined) {
    const clean = (labelOrCode || '').trim()
    if (!clean) return catalog.propertyTypes[0] || null
    return (
      catalog.propertyTypes.find(
        (pt) =>
          pt.code === clean ||
          pt.name_ar === clean ||
          pt.name_fr.toLowerCase() === clean.toLowerCase() ||
          (pt.name_en || '').toLowerCase() === clean.toLowerCase() ||
          pt.legacy_labels.includes(clean),
      ) || null
    )
  }

  function openNewPropertyForm() {
    const defaultType = catalog.propertyTypes[0]
    const defaultCity = getLocationsByType(catalog.locations, 'city_commune')[0]
    const hierarchy = defaultCity
      ? resolveCityHierarchy(catalog.locations, {
          cityId: defaultCity.id,
          cityName: defaultCity.name_ar,
        })
      : { region_id: null, province_id: null, city_id: null, cityNode: null }

    setForm({
      ...EMPTY_FORM,
      property_type: defaultType?.name_ar || EMPTY_FORM.property_type,
      property_type_code: defaultType?.code || EMPTY_FORM.property_type_code,
      city: hierarchy.cityNode?.name_ar || defaultCity?.name_ar || EMPTY_FORM.city,
      region_id: hierarchy.region_id || '',
      province_id: hierarchy.province_id || '',
      city_id: hierarchy.city_id || '',
    })
    setFormError(null)
    setHierarchyWarning(null)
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
    const repairedLoc = inspectAndRepairPropertyLocation(catalog.locations, {
      region_id: inq.region_id,
      province_id: inq.province_id,
      city_id: inq.city_id,
      neighborhood_id: inq.neighborhood_id,
      city: inq.city || 'بنسليمان',
      neighborhood: inq.neighborhood || '',
    })
    setHierarchyWarning(
      repairedLoc.hadConflict ? t.admin.form.hierarchyConflictNotice : null,
    )

    const fallbackTitle = `${inq.property_type || 'عقار'} ${
      txType === 'rent' ? 'للكراء' : 'للبيع'
    } في ${repairedLoc.city}${repairedLoc.neighborhood ? ` - ${repairedLoc.neighborhood}` : ''}`

    const roomsMatch = inq.message.match(/(?:الغرف|Chambres|Bedrooms):\s*(\d+)/i)
    const bathsMatch = inq.message.match(/(?:الحمامات|Salles de bain|Bathrooms):\s*(\d+)/i)
    const cleanDescription = inq.message
      .replace(
        /^(?:الغرف|Chambres|Bedrooms):\s*\d+(?:\s*\|\s*(?:الحمامات|Salles de bain|Bathrooms):\s*\d+)?\s*\n?/im,
        '',
      )
      .replace(/^(?:الحمامات|Salles de bain|Bathrooms):\s*\d+\s*\n?/im, '')
      .trim()

    setForm({
      ...EMPTY_FORM,
      title: inq.property_title || fallbackTitle,
      description: cleanDescription || inq.message,
      property_type: matchedType?.name_ar || inq.property_type || 'فيلا',
      property_type_code: matchedType?.code || '',
      property_usage_code: 'residential',
      transaction_type: txType,
      transaction_type_code: txCode,
      price: inq.asking_price ? String(inq.asking_price) : '',
      region_id: repairedLoc.region_id,
      province_id: repairedLoc.province_id,
      city_id: repairedLoc.city_id,
      neighborhood_id: repairedLoc.neighborhood_id,
      city: repairedLoc.city,
      neighborhood: repairedLoc.neighborhood,
      address: repairedLoc.neighborhood
        ? `${repairedLoc.neighborhood}، ${repairedLoc.city}`
        : repairedLoc.city,
      location_visibility: 'exact',
      surface_area: inq.surface_area ? String(inq.surface_area) : '',
      bedrooms: roomsMatch ? roomsMatch[1] : '0',
      bathrooms: bathsMatch ? bathsMatch[1] : '0',
      images: Array.isArray(inq.images) ? [...inq.images] : [],
      status: 'pending_review',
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
    const repairedLoc = inspectAndRepairPropertyLocation(catalog.locations, {
      region_id: p.region_id,
      province_id: p.province_id,
      city_id: p.city_id,
      neighborhood_id: p.neighborhood_id,
      city: p.city,
      neighborhood: p.neighborhood,
    })
    setHierarchyWarning(
      repairedLoc.hadConflict ? t.admin.form.hierarchyConflictNotice : null,
    )

    const frTx = p.translations?.fr
    const enTx = p.translations?.en
    const tagSeparator = locale === 'ar' ? '، ' : ', '

    setForm({
      id: p.id,
      title: p.title,
      description: p.description,
      title_fr: frTx?.title || '',
      description_fr: frTx?.description || '',
      address_fr: frTx?.address || '',
      featuresText_fr: (frTx?.features || []).join(', '),
      amenitiesText_fr: (frTx?.amenities || []).join(', '),
      title_en: enTx?.title || '',
      description_en: enTx?.description || '',
      address_en: enTx?.address || '',
      featuresText_en: (enTx?.features || []).join(', '),
      amenitiesText_en: (enTx?.amenities || []).join(', '),
      property_type: p.property_type,
      property_type_code: p.property_type_code || matchedType?.code || '',
      property_usage_code: p.property_usage_code || 'residential',
      transaction_type: p.transaction_type,
      transaction_type_code:
        p.transaction_type_code ||
        (p.transaction_type === 'rent' ? 'long_term_rent' : 'sale'),
      price: String(p.price),
      region_id: repairedLoc.region_id,
      province_id: repairedLoc.province_id,
      city_id: repairedLoc.city_id,
      neighborhood_id: repairedLoc.neighborhood_id,
      city: repairedLoc.city,
      neighborhood: repairedLoc.neighborhood,
      address: p.address,
      location_visibility: p.location_visibility || 'exact',
      surface_area: String(p.surface_area),
      bedrooms: String(p.bedrooms),
      bathrooms: String(p.bathrooms),
      featuresText: p.features.join(tagSeparator),
      amenitiesText: p.amenities.join(tagSeparator),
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
    setUploadProgressText(`1 / ${list.length}`)
    setFeedback(null)

    const uploadedUrls: string[] = []
    try {
      for (let i = 0; i < list.length; i++) {
        setUploadProgressText(`${i + 1} / ${list.length}`)
        const fd = new FormData()
        fd.append('file', list[i])
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'x-nfas-locale': locale },
          body: fd,
        })
        const data = (await res.json()) as { url?: string; error?: string }
        if (!res.ok || !data.url) {
          throw new Error(data.error || t.admin.messages.uploadError)
        }
        uploadedUrls.push(data.url)
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }))
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : t.admin.messages.uploadError,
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
          text: t.admin.messages.resolveError,
        })
      } else {
        setLocationLinkStatus(null)
      }
      return
    }

    const direct = parseLocationLinkOrCoords(trimmed)
    if (direct && !allowRemoteResolve) {
      setForm((prev) => ({
        ...prev,
        latitude: String(direct.latitude),
        longitude: String(direct.longitude),
      }))
      setLocationLinkStatus({
        type: 'success',
        text: `${t.admin.messages.coordsUpdated} (${direct.latitude}, ${direct.longitude})`,
      })
      return
    }

    if (!allowRemoteResolve) {
      return
    }

    if (!direct && !isAllowedMapUrl(trimmed)) {
      setLocationLinkStatus({
        type: 'error',
        text: t.admin.messages.resolveError,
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
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({ url: trimmed }),
        signal: controller.signal,
      })
      const data = (await res.json()) as {
        latitude?: number
        longitude?: number
        suggestedLocation?: SuggestedLocation | null
        error?: string
      }
      if (
        !res.ok ||
        typeof data.latitude !== 'number' ||
        typeof data.longitude !== 'number'
      ) {
        if (direct) {
          setForm((prev) => ({
            ...prev,
            latitude: String(direct.latitude),
            longitude: String(direct.longitude),
          }))
          setLocationLinkStatus({
            type: 'success',
            text: `${t.admin.messages.coordsUpdated} (${direct.latitude}, ${direct.longitude})`,
          })
          return
        }
        setLocationLinkStatus({
          type: 'error',
          text: data.error || t.admin.messages.resolveError,
        })
        return
      }
      const sl = data.suggestedLocation
      if (sl) {
        setHierarchyWarning(null)
      }
      setForm((prev) => {
        if (!sl) {
          return {
            ...prev,
            latitude: String(data.latitude),
            longitude: String(data.longitude),
          }
        }
        const resolved = inspectAndRepairPropertyLocation(catalog.locations, {
          region_id: sl.region_id || null,
          province_id: sl.province_id || null,
          city_id: sl.city_id || null,
          neighborhood_id: sl.neighborhood_id || null,
          city: sl.city || '',
          neighborhood: sl.neighborhood || '',
        })
        return {
          ...prev,
          latitude: String(data.latitude),
          longitude: String(data.longitude),
          region_id: resolved.region_id,
          province_id: resolved.province_id,
          city_id: resolved.city_id,
          city: resolved.city,
          neighborhood_id: resolved.neighborhood_id,
          neighborhood: resolved.neighborhood,
        }
      })
      setLocationLinkStatus({
        type: 'success',
        text: `${
          sl ? t.admin.messages.coordsWithSuggested : t.admin.messages.coordsUpdated
        } (${data.latitude}, ${data.longitude})`,
      })
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        return
      }
      setLocationLinkStatus({
        type: 'error',
        text: t.admin.messages.resolveError,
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

    if (!form.city.trim() && !form.city_id) {
      setFormError(t.admin.messages.noCityMatchWarning)
      return
    }

    const coordCheck = parseCoordinatePairInput(form.latitude, form.longitude, locale)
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

    const translationsPayload: PropertyTranslations = {}
    const frFeatures = splitTags(form.featuresText_fr)
    const frAmenities = splitTags(form.amenitiesText_fr)
    if (
      form.title_fr.trim() ||
      form.description_fr.trim() ||
      form.address_fr.trim() ||
      frFeatures.length > 0 ||
      frAmenities.length > 0
    ) {
      translationsPayload.fr = {
        ...(form.title_fr.trim() ? { title: form.title_fr.trim() } : {}),
        ...(form.description_fr.trim()
          ? { description: form.description_fr.trim() }
          : {}),
        ...(form.address_fr.trim() ? { address: form.address_fr.trim() } : {}),
        ...(frFeatures.length > 0 ? { features: frFeatures } : {}),
        ...(frAmenities.length > 0 ? { amenities: frAmenities } : {}),
      }
    }

    const enFeatures = splitTags(form.featuresText_en)
    const enAmenities = splitTags(form.amenitiesText_en)
    if (
      form.title_en.trim() ||
      form.description_en.trim() ||
      form.address_en.trim() ||
      enFeatures.length > 0 ||
      enAmenities.length > 0
    ) {
      translationsPayload.en = {
        ...(form.title_en.trim() ? { title: form.title_en.trim() } : {}),
        ...(form.description_en.trim()
          ? { description: form.description_en.trim() }
          : {}),
        ...(form.address_en.trim() ? { address: form.address_en.trim() } : {}),
        ...(enFeatures.length > 0 ? { features: enFeatures } : {}),
        ...(enAmenities.length > 0 ? { amenities: enAmenities } : {}),
      }
    }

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
      translations: translationsPayload,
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
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFormError(data.error || t.admin.messages.propertySaveError)
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.propertySaveError,
        })
      } else {
        if (!form.id && form.sourceInquiryId) {
          const nextInqStatus: InquiryStatus =
            form.status === 'published' ? 'completed' : 'in_progress'
          await fetch('/api/admin/inquiries', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'x-nfas-locale': locale,
            },
            body: JSON.stringify({
              id: form.sourceInquiryId,
              status: nextInqStatus,
            }),
          }).catch(() => undefined)
        }
        setFormOpen(false)
        setFeedback({
          type: 'success',
          text: data.message || t.admin.messages.propertySaved,
          jumpToTab: form.sourceInquiryId ? 'properties' : undefined,
        })
        await loadDashboardData()
      }
    } catch {
      setFormError(t.common.connectionError)
      setFeedback({ type: 'error', text: t.common.connectionError })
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

    try {
      const res = await fetch(`/api/admin/properties/${property.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify(body),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.propertySaveError,
        })
        return
      }
      await loadDashboardData()
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    }
  }

  async function confirmDeleteProperty() {
    if (!deleteCandidate) return
    setDeletingProperty(true)
    try {
      const res = await fetch(`/api/admin/properties/${deleteCandidate.id}`, {
        method: 'DELETE',
        headers: { 'x-nfas-locale': locale },
      })
      if (res.ok) {
        setFeedback({ type: 'success', text: t.admin.messages.propertyDeleted })
        setDeleteCandidate(null)
        await loadDashboardData()
      } else {
        setFeedback({ type: 'error', text: t.admin.messages.propertySaveError })
      }
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    } finally {
      setDeletingProperty(false)
    }
  }

  async function handleInquiryStatus(id: string, status: InquiryStatus) {
    try {
      const res = await fetch('/api/admin/inquiries', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({ id, status }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        message?: string
      }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.connectError,
        })
        return
      }
      setFeedback({
        type: 'success',
        text: data.message || t.admin.messages.inquiryUpdated,
      })
      await loadDashboardData()
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    }
  }

  async function confirmDeleteInquiry() {
    if (!deleteInquiryCandidate) return
    setDeletingInquiry(true)
    try {
      const res = await fetch(
        `/api/admin/inquiries?id=${encodeURIComponent(deleteInquiryCandidate.id)}`,
        {
          method: 'DELETE',
          headers: { 'x-nfas-locale': locale },
        },
      )
      if (res.ok) {
        setFeedback({ type: 'success', text: t.admin.messages.inquiryUpdated })
        setDeleteInquiryCandidate(null)
        await loadDashboardData()
      } else {
        setFeedback({ type: 'error', text: t.admin.messages.connectError })
      }
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    } finally {
      setDeletingInquiry(false)
    }
  }

  async function persistSettings(
    nextSettings: SiteSettings,
    customSuccessMessage?: string,
  ): Promise<boolean> {
    setSavingSettings(true)
    setFeedback(null)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify(nextSettings),
      })
      const data = (await res.json()) as {
        error?: string
        message?: string
        settings?: SiteSettings
      }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.settingsError,
        })
        return false
      }
      if (data.settings) {
        setSettings(data.settings)
      }
      await refreshSettings()
      setFeedback({
        type: 'success',
        text: customSuccessMessage || data.message || t.admin.messages.settingsSaved,
      })
      return true
    } catch {
      setFeedback({
        type: 'error',
        text: t.admin.messages.settingsError,
      })
      return false
    } finally {
      setSavingSettings(false)
    }
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault()
    if (!settings) return
    await persistSettings(settings)
  }

  function updateSettingsTranslation(
    lang: 'fr' | 'en',
    field:
      | 'agency_name'
      | 'address'
      | 'hero_title'
      | 'hero_subtitle'
      | 'seo_title'
      | 'seo_description',
    value: string,
  ) {
    if (!settings) return
    const currentTx: SiteSettingsTranslations = settings.translations || {}
    const entry = currentTx[lang] || {}
    setSettings({
      ...settings,
      translations: {
        ...currentTx,
        [lang]: {
          ...entry,
          [field]: value,
        },
      },
    })
  }

  if (checkingAuth) {
    return (
      <main
        dir={dir}
        className="min-h-screen flex items-center justify-center bg-[#0C2D26] text-white"
      >
        <p className="text-sm font-medium">{t.admin.checkingLogin}</p>
      </main>
    )
  }

  if (!authenticated) {
    return (
      <main
        dir={dir}
        className="min-h-screen flex items-center justify-center bg-[#0C2D26] p-6"
      >
        <section className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-8 space-y-6">
          <div className="flex justify-center">
            <div
              role="group"
              aria-label={t.nav.languageLabel}
              className="inline-flex items-center rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] p-0.5 text-[11px] font-semibold"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocale(loc)}
                  aria-pressed={locale === loc}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    locale === loc
                      ? 'bg-[#123D32] text-white font-bold'
                      : 'text-[#58655E] hover:text-[#123D32]'
                  }`}
                >
                  {LOCALE_SWITCHER_LABELS[loc]}
                </button>
              ))}
            </div>
          </div>

          <div className="text-center space-y-2">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full border-2 border-[#C6A052] text-2xl font-bold text-[#123D32]">
              {locale === 'ar' ? 'ن' : 'N'}
            </span>
            <h1 className="text-2xl font-bold text-[#123D32]">
              {t.admin.loginHeading}
            </h1>
            <p className="text-xs text-[#58655E]">
              {t.admin.loginSubheading}
            </p>
          </div>

          {!authConfigured && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs leading-6 text-amber-900 space-y-1">
              <p className="font-bold">{t.auth.demoTitle}</p>
              <p>{t.admin.authUnconfiguredNote}</p>
            </div>
          )}

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
              <span>{t.admin.adminEmailLabel}</span>
              <input
                type="email"
                required
                dir="ltr"
                autoComplete="username"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@nfas-immo.ma"
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
              <span>{t.admin.adminPasswordLabel}</span>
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
              <span>{loginLoading ? t.admin.checkingLogin : t.admin.secureLoginBtn}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-[#ECE8DD] text-center">
            <Link
              href={localizePath('/', locale)}
              className="text-xs font-medium text-[#123D32] hover:underline"
            >
              {t.admin.returnHome}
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
      const locProp = getLocalizedProperty(p, locale, catalog)
      const text = `${p.title} ${locProp.title} ${p.city} ${locProp.city} ${p.neighborhood} ${locProp.neighborhood} ${p.property_type} ${locProp.property_type}`.toLowerCase()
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
    <div dir={dir} className="min-h-screen bg-[#F7F5EF] text-[#202923]">
      <header className="sticky top-0 z-30 bg-[#123D32] text-white border-b border-[#C6A052]/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {(() => {
              const adminLogo = getResolvedLogo(settings)
              return adminLogo.url ? (
                <img
                  src={adminLogo.url}
                  alt={adminLogo.alt}
                  referrerPolicy="no-referrer"
                  className="h-9 w-auto max-w-[140px] object-contain"
                />
              ) : (
                <span className="flex size-9 items-center justify-center rounded-full border border-[#C6A052] text-base font-bold text-[#C6A052]">
                  {locale === 'ar' ? 'ن' : 'N'}
                </span>
              )
            })()}
            <div>
              <strong className="text-sm sm:text-base font-bold block">
                {t.admin.headerBadge}
              </strong>
              <span className="text-[11px] text-white/70">
                {authMode === 'dev-preview'
                  ? locale === 'fr'
                    ? 'Aperçu développement (DEV)'
                    : locale === 'en'
                      ? 'Dev Preview (DEV)'
                      : 'معاينة تطويرية (DEV)'
                  : adminEmail}{' '}
                ·{' '}
                {storageMode === 'supabase'
                  ? t.admin.modeSupabase
                  : t.admin.modeDemo}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              data-testid="language-switcher"
              aria-label={t.nav.languageLabel}
              className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 text-[11px] font-semibold"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  data-testid={`lang-btn-${loc}`}
                  onClick={() => setLocale(loc)}
                  aria-pressed={locale === loc}
                  className={`rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
                    locale === loc
                      ? 'bg-[#C6A052] text-[#0C2D26] font-bold'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  {LOCALE_SWITCHER_LABELS[loc]}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="admin-theme-toggle"
              onClick={toggleTheme}
              aria-label={themeToggleLabel}
              aria-pressed={theme === 'dark'}
              title={themeToggleLabel}
              className="inline-flex size-8 items-center justify-center rounded-lg border border-white/20 text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="size-4 text-[#C6A052]" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>

            <Link
              href={localizePath('/', locale)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
            >
              <Home className="size-3.5" />
              <span className="hidden sm:inline">{t.admin.viewPublicSite}</span>
            </Link>
            {authMode !== 'dev-preview' && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C6A052] px-3.5 py-2 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064]"
              >
                <LogOut className="size-3.5" />
                <span>{t.admin.logoutBtn}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-8 space-y-8">
        {authMode === 'dev-preview' && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs leading-6 text-amber-900">
            <strong className="font-bold">dev-preview:</strong>{' '}
            {t.admin.authUnconfiguredNote}
          </div>
        )}

        {stats && (
          <section
            aria-label={t.admin.headerBadge}
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.admin.stats.totalProperties}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#123D32]">
                {stats.totalProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.admin.stats.published}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-700">
                {stats.publishedProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.statuses.pending_review}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-700">
                {stats.reviewProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.admin.stats.featured}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#9B7732]">
                {stats.featuredProperties}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.admin.tabs.inquiries}</p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#123D32]">
                {stats.totalInquiries}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#E2DDD0] p-4">
              <p className="text-xs text-[#58655E]">{t.admin.stats.newInquiries}</p>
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
              <span>{t.admin.tabs.properties}</span>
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
              <MessageCircle className="size-4" />
              <span>{t.admin.tabs.inquiries}</span>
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
              <span>{t.admin.tabs.locations}</span>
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
              <span>{t.admin.tabs.taxonomy}</span>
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
              <span>{t.admin.tabs.settings}</span>
            </button>
          </div>

          {tab === 'properties' && (
            <button
              type="button"
              onClick={openNewPropertyForm}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C6A052] px-5 py-2.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064]"
            >
              <Plus className="size-4" />
              <span>{t.admin.addNewProperty}</span>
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
                  {t.admin.tabs.properties}
                </button>
              )}
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label={t.common.close}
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
                placeholder={t.admin.propertiesSearchPlaceholder}
                aria-label={t.admin.propertiesSearchPlaceholder}
                className="w-full sm:w-72 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
              />
              <div className="flex flex-wrap items-center gap-2">
                {(['all', ...PROPERTY_STATUS_KEYS] as const).map((st) => (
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
                    {st === 'all' ? t.admin.allStatuses : t.statuses[st]}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
              {filteredProperties.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-[#202923]">
                    {t.admin.emptyProperties}
                  </p>
                  {properties.length === 0 && (
                    <button
                      type="button"
                      onClick={openNewPropertyForm}
                      className="rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      {t.admin.addNewProperty}
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E2DDD0] bg-[#F7F5EF] text-xs text-[#58655E]">
                        <th className="py-3 px-5 text-start">{t.admin.tableHeaders.property}</th>
                        <th className="py-3 px-4 text-start">{t.admin.tableHeaders.location}</th>
                        <th className="py-3 px-4 text-start">{t.admin.tableHeaders.typeTx}</th>
                        <th className="py-3 px-4 text-start">{t.admin.tableHeaders.price}</th>
                        <th className="py-3 px-4 text-start">{t.admin.tableHeaders.status}</th>
                        <th className="py-3 px-5 text-end">{t.admin.tableHeaders.actions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE8DD] text-xs sm:text-sm">
                      {pagedProperties.map((p) => {
                        const localizedProp = getLocalizedProperty(p, locale, catalog)
                        const txBadge = resolveTransactionBadgeLabel(
                          p.transaction_type,
                          p.transaction_type_code,
                          catalog.transactionTypes,
                          locale,
                          t.transactions,
                        )
                        return (
                          <tr key={p.id} className="hover:bg-[#F7F5EF]/50">
                            <td className="py-3.5 px-5">
                              <p className="font-bold text-[#123D32]">
                                {localizedProp.title}
                              </p>
                              <p className="text-xs text-[#58655E]">
                                {localizedProp.property_type} · {p.surface_area} {t.common.sqm}
                                {p.is_demo ? ` · ${t.common.demoBadge}` : ''}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#202923]">
                              {localizedProp.neighborhood
                                ? `${localizedProp.city} - ${localizedProp.neighborhood}`
                                : localizedProp.city}
                            </td>
                            <td className="py-3.5 px-4 text-xs">{txBadge}</td>
                            <td className="py-3.5 px-4 font-bold tabular-nums text-[#123D32] whitespace-nowrap">
                              {formatMadPrice(p.price, locale)}
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              {t.statuses[p.status]}
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleQuickToggle(p, 'status')}
                                  title={
                                    p.status === 'published'
                                      ? t.statuses.draft
                                      : t.statuses.published
                                  }
                                  aria-label={
                                    p.status === 'published'
                                      ? `${t.statuses.draft}: ${localizedProp.title}`
                                      : `${t.statuses.published}: ${localizedProp.title}`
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
                                  title={
                                    p.featured
                                      ? t.admin.toggleFeatureOff
                                      : t.admin.toggleFeatureOn
                                  }
                                  aria-label={
                                    p.featured
                                      ? `${t.admin.toggleFeatureOff}: ${localizedProp.title}`
                                      : `${t.admin.toggleFeatureOn}: ${localizedProp.title}`
                                  }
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
                                  title={t.common.edit}
                                  aria-label={`${t.common.edit}: ${localizedProp.title}`}
                                  className="rounded-lg border border-[#E2DDD0] p-2 text-[#123D32] hover:bg-[#F7F5EF]"
                                >
                                  <Pencil className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteCandidate(p)}
                                  title={t.common.delete}
                                  aria-label={`${t.common.delete}: ${localizedProp.title}`}
                                  className="rounded-lg border border-[#E2DDD0] p-2 text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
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
                  {t.catalog.previous}
                </button>
                <span className="tabular-nums text-[#58655E]">
                  {t.catalog.pageLabel} {safePropertyPage} {t.catalog.ofLabel} {propertyTotalPages}
                </span>
                <button
                  type="button"
                  disabled={safePropertyPage >= propertyTotalPages}
                  onClick={() => setPropertyPage((p) => Math.min(propertyTotalPages, p + 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  {t.catalog.next}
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
                  placeholder={t.admin.inquiries.searchPlaceholder}
                  aria-label={t.admin.inquiries.searchPlaceholder}
                  className="w-full sm:w-72 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
                />
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: t.admin.inquiries.allTypes },
                      {
                        id: 'owners',
                        label: `${t.inquiryTypes.sell} / ${t.inquiryTypes.lease_out}`,
                      },
                      {
                        id: 'seekers',
                        label: `${t.inquiryTypes.buy} / ${t.inquiryTypes.rent}`,
                      },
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
                      {st === 'all'
                        ? t.admin.inquiries.allStatuses
                        : t.inquiryStatuses[st]}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
              {filteredInquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#58655E]">
                  {t.admin.inquiries.empty}
                </div>
              ) : (
                <div className="divide-y divide-[#ECE8DD]">
                  {pagedInquiries.map((inq) => {
                    const isOwnerOffer =
                      inq.inquiry_type === 'sell' ||
                      inq.inquiry_type === 'lease_out'
                    const waHref = buildWhatsappUrl(
                      inq.phone,
                      locale === 'fr'
                        ? `Bonjour ${inq.customer_name}, l'équipe NFAS IMMO vous contacte suite à votre demande${
                            inq.property_title ? ` : ${inq.property_title}` : '.'
                          }`
                        : locale === 'en'
                          ? `Hello ${inq.customer_name}, NFAS IMMO is contacting you regarding your inquiry${
                              inq.property_title ? `: ${inq.property_title}` : '.'
                            }`
                          : `السلام عليكم ${inq.customer_name}، نتواصل معكم من فريق NFAS IMMO بخصوص طلبكم${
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
                              {t.inquiryTypes[inq.inquiry_type] || inq.inquiry_type}
                            </span>
                            <span className="rounded-md bg-[#ECE8DD] px-2 py-0.5 text-[11px] font-medium text-[#202923]">
                              {t.inquiryStatuses[inq.status]}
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
                              <span dir="ltr">{inq.phone}</span>
                            </a>
                            {waHref.startsWith('http') && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800"
                              >
                                <MessageCircle className="size-3" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                          </div>

                          {(inq.city ||
                            inq.property_type ||
                            inq.surface_area ||
                            inq.asking_price) && (
                            <div className="flex flex-wrap gap-3 rounded-lg bg-[#F7F5EF] border border-[#E2DDD0] px-3 py-2 text-xs text-[#123D32]">
                              {inq.property_type && (
                                <span>
                                  {t.propertyDetail.type}: {inq.property_type}
                                </span>
                              )}
                              {inq.city && (
                                <span>
                                  {t.admin.tableHeaders.location}:{' '}
                                  {inq.neighborhood
                                    ? `${inq.city} - ${inq.neighborhood}`
                                    : inq.city}
                                </span>
                              )}
                              {inq.surface_area ? (
                                <span className="tabular-nums">
                                  {t.propertyDetail.area}: {inq.surface_area} {t.common.sqm}
                                </span>
                              ) : null}
                              {inq.asking_price ? (
                                <span className="tabular-nums font-bold">
                                  {t.common.priceLabel}: {formatMadPrice(inq.asking_price, locale)}
                                  {inq.inquiry_type === 'lease_out'
                                    ? ` / ${t.common.perMonth}`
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
                                  className="group relative size-18 rounded-lg overflow-hidden border border-[#E2DDD0] bg-[#ECE8DD] block"
                                >
                                  <Image
                                    src={imgUrl}
                                    alt={`${t.inquiry.propertyImageAlt} ${idx + 1}`}
                                    fill
                                    sizes="72px"
                                    referrerPolicy="no-referrer"
                                    className="object-cover"
                                  />
                                  <span className="absolute bottom-1 end-1 rounded bg-black/65 p-0.5 text-white opacity-0 group-hover:opacity-100 transition-opacity">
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
                              <span>{t.admin.form.createProperty}</span>
                            </button>
                          )}

                          <div className="flex items-center gap-2">
                            <select
                              aria-label={`${t.admin.inquiries.headers.status} — ${inq.customer_name}`}
                              value={inq.status}
                              onChange={(e) =>
                                void handleInquiryStatus(
                                  inq.id,
                                  e.target.value as InquiryStatus,
                                )
                              }
                              className="rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2 text-xs font-medium text-[#202923]"
                            >
                              {(
                                [
                                  'new',
                                  'contacted',
                                  'in_progress',
                                  'completed',
                                  'archived',
                                ] as const
                              ).map((st) => (
                                <option key={st} value={st}>
                                  {t.inquiryStatuses[st]}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setDeleteInquiryCandidate(inq)}
                              title={t.common.delete}
                              aria-label={`${t.common.delete} ${inq.customer_name}`}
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
                  {t.catalog.previous}
                </button>
                <span className="tabular-nums text-[#58655E]">
                  {t.catalog.pageLabel} {safeInquiryPage} {t.catalog.ofLabel} {inquiryTotalPages}
                </span>
                <button
                  type="button"
                  disabled={safeInquiryPage >= inquiryTotalPages}
                  onClick={() => setInquiryPage((p) => Math.min(inquiryTotalPages, p + 1))}
                  className="rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 disabled:opacity-40"
                >
                  {t.catalog.next}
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
          <div className="space-y-6">
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-8 space-y-5 max-w-5xl"
          >
            <h2 className="text-lg font-bold text-[#123D32]">
              {t.admin.settings.heading}
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.admin.settings.agencyName}</span>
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
                <span>{t.admin.settings.phone}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.phone}
                  onChange={(e) =>
                    setSettings({ ...settings, phone: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-start text-[#202923]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.admin.settings.whatsapp}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.whatsapp}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsapp: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-start text-[#202923]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.admin.settings.email}</span>
                <input
                  type="email"
                  dir="ltr"
                  value={settings.email}
                  onChange={(e) =>
                    setSettings({ ...settings, email: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-start text-[#202923]"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[#58655E]">
              <span>{t.admin.settings.address}</span>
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
              <span>{t.admin.settings.heroTitle}</span>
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
              <span>{t.admin.settings.heroSubtitle}</span>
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
              <span>{t.admin.settings.seoTitle}</span>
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
              <span>{t.admin.settings.seoDescription}</span>
              <textarea
                rows={2}
                value={settings.seo_description}
                onChange={(e) =>
                  setSettings({ ...settings, seo_description: e.target.value })
                }
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
              />
            </label>

            <details className="rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] p-4 space-y-4">
              <summary className="cursor-pointer text-xs font-bold text-[#123D32]">
                {t.admin.settings.translationsSection}
              </summary>
              <div className="grid gap-6 sm:grid-cols-2 pt-3 border-t border-[#E2DDD0]">
                {(['fr', 'en'] as const).map((lang) => {
                  const tx = settings.translations?.[lang] || {}
                  return (
                    <div key={lang} dir="ltr" className="space-y-3 text-left">
                      <p className="text-xs font-bold text-[#123D32] uppercase">
                        {lang === 'fr' ? 'Français (FR)' : 'English (EN)'}
                      </p>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.agencyName}</span>
                        <input
                          type="text"
                          value={tx.agency_name || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(lang, 'agency_name', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.address}</span>
                        <input
                          type="text"
                          value={tx.address || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(lang, 'address', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.heroTitle}</span>
                        <input
                          type="text"
                          value={tx.hero_title || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(lang, 'hero_title', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.heroSubtitle}</span>
                        <textarea
                          rows={2}
                          value={tx.hero_subtitle || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(
                              lang,
                              'hero_subtitle',
                              e.target.value,
                            )
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.seoTitle}</span>
                        <input
                          type="text"
                          value={tx.seo_title || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(lang, 'seo_title', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{t.admin.settings.seoDescription}</span>
                        <textarea
                          rows={2}
                          value={tx.seo_description || ''}
                          onChange={(e) =>
                            updateSettingsTranslation(
                              lang,
                              'seo_description',
                              e.target.value,
                            )
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      </label>
                    </div>
                  )
                })}
              </div>
            </details>

            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-xl bg-[#123D32] px-6 py-3 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
            >
              {savingSettings ? t.common.saving : t.admin.settings.saveBtn}
            </button>
          </form>

          <AdminSiteControlPanel
            locale={locale}
            settings={settings}
            catalog={catalog}
            adminEmail={adminEmail}
            authMode={authMode}
            onChangeSettings={setSettings}
            onPersistSettings={persistSettings}
            onAdminEmailChanged={setAdminEmail}
            onNotify={(type, text) => setFeedback({ type, text })}
          />
          </div>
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
                {form.id ? t.admin.editProperty : t.admin.newProperty}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.common.close}
                className="rounded-lg p-1.5 text-[#58655E] hover:text-[#202923]"
              >
                <X className="size-5" />
              </button>
            </div>

            {form.sourceInquiryId && (
              <div className="rounded-xl bg-[#F7F5EF] border border-[#C6A052]/50 px-4 py-3 text-xs leading-6 text-[#123D32]">
                <span dir="ltr" className="font-semibold">
                  {form.sourceInquiryOwner}
                </span>
              </div>
            )}

            <form
              onSubmit={(e) => void handleSaveProperty(e)}
              className="space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.titleAr}</span>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.propertyType}</span>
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
                        {getLocalizedTaxonomyName(pt, 'property_types', locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.usage}</span>
                  <select
                    value={form.property_usage_code}
                    onChange={(e) =>
                      setForm({ ...form, property_usage_code: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="">{t.admin.form.unspecified}</option>
                    {catalog.propertyUsages.map((usage) => (
                      <option key={usage.id} value={usage.code}>
                        {getLocalizedTaxonomyName(usage, 'property_usages', locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.transaction}</span>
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
                        {getLocalizedTaxonomyName(tx, 'transaction_types', locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.priceMad}</span>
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
                  <span>{t.admin.form.surfaceArea} *</span>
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
                  <span>{t.admin.form.visibilityLabel}</span>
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
                    <option value="exact">{t.admin.form.visibilityOptions.exact}</option>
                    <option value="approximate">{t.admin.form.visibilityOptions.approximate}</option>
                    <option value="city_only">{t.admin.form.visibilityOptions.city_only}</option>
                  </select>
                </label>

                {hierarchyWarning && (
                  <p
                    role="status"
                    className="sm:col-span-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
                  >
                    {hierarchyWarning}
                  </p>
                )}

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.region}</span>
                  <select
                    value={form.region_id}
                    onChange={(e) => {
                      setHierarchyWarning(null)
                      setForm({
                        ...form,
                        region_id: e.target.value,
                        province_id: '',
                        city_id: '',
                        city: '',
                        neighborhood_id: '',
                        neighborhood: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="">{t.admin.form.chooseRegion}</option>
                    {formRegions.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {getLocalizedLocationName(reg, locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.province}</span>
                  <select
                    disabled={!form.region_id || formProvinces.length === 0}
                    value={form.province_id}
                    onChange={(e) => {
                      setHierarchyWarning(null)
                      const provId = e.target.value
                      const prov = catalog.locations.find((l) => l.id === provId)
                      setForm({
                        ...form,
                        region_id: prov?.parent_id || form.region_id,
                        province_id: provId,
                        city_id: '',
                        city: '',
                        neighborhood_id: '',
                        neighborhood: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {!form.region_id
                        ? t.admin.form.selectRegionFirst
                        : formProvinces.length === 0
                          ? t.admin.form.noProvinces
                          : t.admin.form.chooseProvince}
                    </option>
                    {formProvinces.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {getLocalizedLocationName(prov, locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.city}</span>
                  <select
                    required
                    disabled={
                      (!form.province_id && formCities.length === 0) ||
                      formCities.length === 0
                    }
                    value={form.city_id}
                    onChange={(e) => {
                      setHierarchyWarning(null)
                      const selectedCityId = e.target.value
                      const matchedCity = formCities.find(
                        (c) => c.id === selectedCityId,
                      )
                      if (!matchedCity) {
                        setForm({
                          ...form,
                          city_id: '',
                          city: '',
                          neighborhood_id: '',
                          neighborhood: '',
                        })
                        return
                      }
                      const hierarchy = resolveCityHierarchy(
                        catalog.locations,
                        {
                          cityId: matchedCity.id,
                          cityName: matchedCity.name_ar,
                        },
                      )
                      setForm({
                        ...form,
                        city: matchedCity.name_ar,
                        city_id: matchedCity.id,
                        province_id: hierarchy.province_id || form.province_id,
                        region_id: hierarchy.region_id || form.region_id,
                        neighborhood: '',
                        neighborhood_id: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">
                      {!form.region_id
                        ? t.admin.form.selectRegionFirst
                        : !form.province_id && formCities.length === 0
                          ? t.admin.form.selectProvinceFirst
                          : formCities.length === 0
                            ? t.admin.form.noCities
                            : t.admin.form.chooseCity}
                    </option>
                    {formCities.map((city) => (
                      <option key={city.id} value={city.id}>
                        {getLocalizedLocationName(city, locale)}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.neighborhood}</span>
                  {(() => {
                    const hasLegacyUnlistedNh = Boolean(
                      form.neighborhood && !form.neighborhood_id,
                    )
                    const nhDisabled =
                      !form.city_id ||
                      (formNeighborhoods.length === 0 && !hasLegacyUnlistedNh)
                    return (
                      <select
                        disabled={nhDisabled}
                        value={
                          form.neighborhood_id
                            ? form.neighborhood_id
                            : hasLegacyUnlistedNh
                              ? '__legacy__'
                              : ''
                        }
                        onChange={(e) => {
                          setHierarchyWarning(null)
                          const val = e.target.value
                          if (val === '__legacy__') return
                          if (!val) {
                            setForm({
                              ...form,
                              neighborhood_id: '',
                              neighborhood: '',
                            })
                            return
                          }
                          const matched = formNeighborhoods.find(
                            (n) => n.id === val,
                          )
                          setForm({
                            ...form,
                            neighborhood_id: val,
                            neighborhood: matched ? matched.name_ar : '',
                          })
                        }}
                        className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923] disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <option value="">
                          {!form.city_id
                            ? t.admin.form.selectCityFirst
                            : formNeighborhoods.length === 0
                              ? t.admin.form.noNeighborhoods
                              : t.admin.form.neighborhoodPlaceholder}
                        </option>
                        {hasLegacyUnlistedNh && (
                          <option value="__legacy__">
                            {t.admin.form.legacyNeighborhoodLabel}{' '}
                            {form.neighborhood}
                          </option>
                        )}
                        {formNeighborhoods.map((nh) => (
                          <option key={nh.id} value={nh.id}>
                            {getLocalizedLocationName(nh, locale)}
                          </option>
                        ))}
                      </select>
                    )
                  })()}
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.bedrooms}</span>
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
                  <span>{t.admin.form.bathrooms}</span>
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

                <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.addressAr}</span>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>

                <div className="sm:col-span-2 rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="admin-location-link-input"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#123D32]"
                    >
                      <Link2 className="size-3.5 text-[#C6A052]" />
                      <span>{t.admin.form.mapsLinkLabel}</span>
                    </label>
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
                      placeholder={t.admin.form.mapsLinkPlaceholder}
                      className="flex-1 rounded-xl border border-[#E2DDD0] bg-white px-3.5 py-2.5 text-xs text-start text-[#202923] outline-none focus:border-[#123D32]"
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
                        {resolvingLocationLink
                          ? t.admin.form.resolvingLink
                          : t.admin.form.resolveLinkBtn}
                      </span>
                    </button>
                  </div>
                  {resolvingLocationLink && (
                    <p
                      role="status"
                      className="flex items-center gap-1.5 text-[11px] font-medium text-[#58655E]"
                    >
                      <Loader2 className="size-3 animate-spin text-[#C6A052]" />
                      <span>{t.admin.form.resolvingLink}</span>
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
                  <span>{t.admin.form.latitudeLabel}</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="33.6167"
                    value={form.latitude}
                    onChange={(e) =>
                      setForm({ ...form, latitude: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.longitudeLabel}</span>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="-7.1167"
                    value={form.longitude}
                    onChange={(e) =>
                      setForm({ ...form, longitude: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>
              </div>

              <DynamicAdminLocationPicker
                latitude={form.latitude}
                longitude={form.longitude}
                city={pickerDisplayCity}
                cityCenter={selectedCityCenter}
                locale={locale}
                onChangeCoordinates={(lat, lng) =>
                  setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                }
              />

              <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.admin.form.descriptionAr}</span>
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
                  <span>{t.admin.form.featuresComma}</span>
                  <input
                    type="text"
                    value={form.featuresText}
                    onChange={(e) =>
                      setForm({ ...form, featuresText: e.target.value })
                    }
                    placeholder={t.admin.form.featuresPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{t.admin.form.amenitiesComma}</span>
                  <input
                    type="text"
                    value={form.amenitiesText}
                    onChange={(e) =>
                      setForm({ ...form, amenitiesText: e.target.value })
                    }
                    placeholder={t.admin.form.amenitiesPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-4 py-2.5 text-sm text-[#202923]"
                  />
                </label>
              </div>

              <details className="rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] p-4 space-y-4">
                <summary className="cursor-pointer text-xs font-bold text-[#123D32]">
                  {t.admin.form.translationsSummary}
                </summary>
                <div className="grid gap-5 sm:grid-cols-2 pt-3 border-t border-[#E2DDD0]">
                  <div dir="ltr" className="space-y-3 text-left">
                    <p className="text-xs font-bold text-[#123D32]">Français (FR)</p>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.titleFr}</span>
                      <input
                        type="text"
                        value={form.title_fr}
                        onChange={(e) =>
                          setForm({ ...form, title_fr: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.addressFr}</span>
                      <input
                        type="text"
                        value={form.address_fr}
                        onChange={(e) =>
                          setForm({ ...form, address_fr: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.descriptionFr}</span>
                      <textarea
                        rows={3}
                        value={form.description_fr}
                        onChange={(e) =>
                          setForm({ ...form, description_fr: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.propertyDetail.featuresHeading} (FR)</span>
                      <input
                        type="text"
                        value={form.featuresText_fr}
                        onChange={(e) =>
                          setForm({ ...form, featuresText_fr: e.target.value })
                        }
                        placeholder="Piscine, Jardin, Garage"
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.propertyDetail.amenitiesHeading} (FR)</span>
                      <input
                        type="text"
                        value={form.amenitiesText_fr}
                        onChange={(e) =>
                          setForm({ ...form, amenitiesText_fr: e.target.value })
                        }
                        placeholder="Proche de la plage, Écoles"
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                  </div>

                  <div dir="ltr" className="space-y-3 text-left">
                    <p className="text-xs font-bold text-[#123D32]">English (EN)</p>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.titleEn}</span>
                      <input
                        type="text"
                        value={form.title_en}
                        onChange={(e) =>
                          setForm({ ...form, title_en: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.addressEn}</span>
                      <input
                        type="text"
                        value={form.address_en}
                        onChange={(e) =>
                          setForm({ ...form, address_en: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.admin.form.descriptionEn}</span>
                      <textarea
                        rows={3}
                        value={form.description_en}
                        onChange={(e) =>
                          setForm({ ...form, description_en: e.target.value })
                        }
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.propertyDetail.featuresHeading} (EN)</span>
                      <input
                        type="text"
                        value={form.featuresText_en}
                        onChange={(e) =>
                          setForm({ ...form, featuresText_en: e.target.value })
                        }
                        placeholder="Private pool, Garden, Garage"
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{t.propertyDetail.amenitiesHeading} (EN)</span>
                      <input
                        type="text"
                        value={form.amenitiesText_en}
                        onChange={(e) =>
                          setForm({ ...form, amenitiesText_en: e.target.value })
                        }
                        placeholder="Near the beach, Schools"
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                      />
                    </label>
                  </div>
                </div>
              </details>

              <div className="space-y-3 rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#123D32]">
                    {t.admin.form.galleryLabel} ({form.images.length})
                  </span>
                  <label className="inline-flex items-center gap-2 rounded-lg bg-[#123D32] px-3.5 py-2 text-xs font-bold text-white cursor-pointer hover:bg-[#0C2D26]">
                    <Upload className="size-3.5" />
                    <span>
                      {uploadingImage
                        ? `${t.admin.form.uploadingImages} (${uploadProgressText})`
                        : t.admin.form.uploadImages}
                    </span>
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
                              alt={`${t.inquiry.propertyImageAlt} ${idx + 1}`}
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
                            aria-label={t.admin.form.moveUp}
                            className="p-1 text-[#58655E] disabled:opacity-30"
                          >
                            <ArrowUp className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            aria-label={t.admin.form.moveDown}
                            className="p-1 text-[#58655E] disabled:opacity-30"
                          >
                            <ArrowDown className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            aria-label={t.common.delete}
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
                  <span>{t.admin.form.status}:</span>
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
                    {PROPERTY_STATUS_KEYS.map((st) => (
                      <option key={st} value={st}>
                        {t.statuses[st]}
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
                  <span>{t.admin.form.featuredCheckbox}</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.verified}
                    onChange={(e) =>
                      setForm({ ...form, verified: e.target.checked })
                    }
                  />
                  <span>{t.admin.form.verifiedCheckbox}</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_demo}
                    onChange={(e) =>
                      setForm({ ...form, is_demo: e.target.checked })
                    }
                  />
                  <span>{t.admin.form.demoCheckbox}</span>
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
                  {t.admin.form.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingProperty}
                  className="rounded-xl bg-[#123D32] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
                >
                  {savingProperty
                    ? t.common.saving
                    : form.id
                      ? t.admin.form.saveChanges
                      : t.admin.form.createProperty}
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
              {t.common.delete}
            </h3>
            <p className="text-sm text-[#58655E] leading-6">
              {t.admin.messages.deleteConfirmPrompt}{' '}
              <strong className="text-[#202923]">
                &ldquo;{getLocalizedProperty(deleteCandidate, locale, catalog).title}&rdquo;
              </strong>
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingProperty}
                onClick={() => setDeleteCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deletingProperty}
                onClick={() => void confirmDeleteProperty()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deletingProperty ? t.common.deleting : t.common.delete}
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
              {t.common.delete}
            </h3>
            <p className="text-sm text-[#58655E] leading-6">
              {t.admin.messages.deleteConfirmPrompt}{' '}
              <strong className="text-[#202923]">
                {deleteInquiryCandidate.customer_name}
              </strong>
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deletingInquiry}
                onClick={() => setDeleteInquiryCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deletingInquiry}
                onClick={() => void confirmDeleteInquiry()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deletingInquiry ? t.common.deleting : t.common.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
