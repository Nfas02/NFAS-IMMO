'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { buildDefaultCatalog, filterActiveCatalog } from '@/lib/catalog-defaults'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_HEADER_NAME,
  getDictionary,
  getLocaleDirection,
  localizePath,
  stripLocalePrefix,
  type TranslationDictionary,
} from '@/lib/i18n'
import { getResolvedLogo } from '@/lib/site-content'
import type {
  AccountStatus,
  AgentVerificationStatus,
  DynamicCatalogData,
  Locale,
  Property,
  SiteSettings,
  UserRole,
} from '@/lib/types'

export interface ClientAuthUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  accountStatus: AccountStatus
  phone: string
  whatsapp: string
  emailVerified: boolean
  agentVerificationStatus: AgentVerificationStatus | null
  mode: 'supabase' | 'local-env' | 'dev-preview'
}

export type ThemeMode = 'light' | 'dark'

interface PlatformContextValue {
  locale: Locale
  dir: 'rtl' | 'ltr'
  t: TranslationDictionary
  setLocale: (nextLocale: Locale) => void
  theme: ThemeMode
  setTheme: (nextTheme: ThemeMode) => void
  toggleTheme: () => void
  settings: SiteSettings
  catalog: DynamicCatalogData
  currentUser: ClientAuthUser | null
  authConfigured: boolean
  favoriteIds: string[]
  pendingFavoriteIds: string[]
  compareIds: string[]
  compareList: Property[]
  compareLoading: boolean
  compareError: string | null
  favoritesOpen: boolean
  compareOpen: boolean
  setFavoritesOpen: (open: boolean) => void
  setCompareOpen: (open: boolean) => void
  toggleFavorite: (propertyId: string) => Promise<void>
  reconcileFavoriteIds: (validIds: string[], removedCount?: number) => void
  toggleCompare: (property: Property) => void
  removeCompare: (propertyId: string) => void
  clearCompare: () => void
  refreshCompareProperties: (options?: {
    notifyRemoved?: boolean
  }) => Promise<void>
  refreshSettings: () => Promise<void>
  refreshCatalog: () => Promise<void>
  refreshAuth: () => Promise<void>
  logout: () => Promise<void>
  toastMessage: string | null
  showToast: (msg: string) => void
}

const PlatformContext = createContext<PlatformContextValue | null>(null)

const MAX_COMPARE_ITEMS = 3
const COMPARE_IDS_STORAGE_KEY = 'nfas_compare_ids'
const LEGACY_COMPARE_STORAGE_KEY = 'nfas_compare_properties'
const FAV_STORAGE_KEY = 'nfas_favorite_ids'
const THEME_STORAGE_KEY = 'nfas_theme'

function applyDocumentTheme(nextTheme: ThemeMode): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', nextTheme === 'dark')
  root.style.colorScheme = nextTheme
}

function parseUniqueStringArray(raw: string | null, limit?: number): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const unique = Array.from(
      new Set(
        parsed
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter(Boolean),
      ),
    )
    return typeof limit === 'number' ? unique.slice(0, limit) : unique
  } catch {
    return []
  }
}

function sameStringArray(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false
  }
  return true
}

function writeStorageArray(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // Ignore storage quota or private mode issues
  }
}

function readAndMigrateCompareStorage(): {
  ids: string[]
  cachedProperties: Property[]
} {
  try {
    const rawIds = localStorage.getItem(COMPARE_IDS_STORAGE_KEY)
    if (rawIds !== null) {
      return {
        ids: parseUniqueStringArray(rawIds, MAX_COMPARE_ITEMS),
        cachedProperties: [],
      }
    }

    const legacyRaw = localStorage.getItem(LEGACY_COMPARE_STORAGE_KEY)
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw) as unknown
      if (Array.isArray(parsed)) {
        const seen = new Set<string>()
        const cachedProperties: Property[] = []
        const ids: string[] = []
        for (const item of parsed) {
          if (
            item &&
            typeof item === 'object' &&
            typeof (item as Property).id === 'string'
          ) {
            const id = (item as Property).id.trim()
            if (id && !seen.has(id) && ids.length < MAX_COMPARE_ITEMS) {
              seen.add(id)
              ids.push(id)
              cachedProperties.push(item as Property)
            }
          }
        }
        writeStorageArray(COMPARE_IDS_STORAGE_KEY, ids)
        localStorage.removeItem(LEGACY_COMPARE_STORAGE_KEY)
        return { ids, cachedProperties }
      }
    }
  } catch {
    // Ignore malformed localStorage data
  }
  return { ids: [], cachedProperties: [] }
}

const FALLBACK_CATALOG = filterActiveCatalog(buildDefaultCatalog('local-demo'))

export function PlatformProvider({
  initialSettings,
  initialCatalog = FALLBACK_CATALOG,
  initialAuthConfigured = false,
  initialLocale = DEFAULT_LOCALE,
  children,
}: {
  initialSettings: SiteSettings
  initialCatalog?: DynamicCatalogData
  initialAuthConfigured?: boolean
  initialLocale?: Locale
  children: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname() || '/'
  const [localeState, setLocaleState] = useState<Locale>(initialLocale)
  const [prevInitialLocale, setPrevInitialLocale] =
    useState<Locale>(initialLocale)
  if (prevInitialLocale !== initialLocale) {
    setPrevInitialLocale(initialLocale)
    setLocaleState(initialLocale)
  }

  const [settings, setSettings] = useState<SiteSettings>(initialSettings)
  const [catalog, setCatalog] = useState<DynamicCatalogData>(initialCatalog)
  const [currentUser, setCurrentUser] = useState<ClientAuthUser | null>(null)
  const [authConfigured, setAuthConfigured] = useState<boolean>(
    initialAuthConfigured,
  )
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState<string[]>([])
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [compareList, setCompareList] = useState<Property[]>([])
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareError, setCompareError] = useState<string | null>(null)
  const [favoritesOpen, setFavoritesOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [theme, setThemeState] = useState<ThemeMode>('light')

  const favoriteIdsRef = useRef<string[]>([])
  const inFlightFavsRef = useRef<Set<string>>(new Set())
  const compareIdsRef = useRef<string[]>([])
  const compareReqCounterRef = useRef(0)

  const pathInfo = useMemo(() => stripLocalePrefix(pathname), [pathname])
  const locale = pathInfo.locale ?? localeState
  const dir = getLocaleDirection(locale)
  const t = useMemo(() => getDictionary(locale), [locale])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
      document.documentElement.dir = dir
    }
  }, [locale, dir])

  useEffect(() => {
    let cancelled = false
    let resolved: ThemeMode = 'light'
    try {
      resolved = localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      resolved = 'light'
    }
    applyDocumentTheme(resolved)
    Promise.resolve().then(() => {
      if (!cancelled && resolved !== 'light') {
        setThemeState(resolved)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const resolvedLogoUrl = getResolvedLogo(settings).url
  useEffect(() => {
    if (typeof document === 'undefined') return
    const targetHref = resolvedLogoUrl || '/icon.svg?v=2'
    const existingIcons = document.querySelectorAll<HTMLLinkElement>(
      "link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']",
    )
    if (existingIcons.length === 0) {
      const link = document.createElement('link')
      link.rel = 'icon'
      link.href = targetHref
      document.head.appendChild(link)
      return
    }
    existingIcons.forEach((link) => {
      link.href = targetHref
      if (resolvedLogoUrl) {
        link.removeAttribute('media')
        link.removeAttribute('type')
      } else if (link.rel === 'apple-touch-icon') {
        link.href = '/apple-icon.png?v=2'
      } else {
        link.type = 'image/svg+xml'
      }
    })
  }, [resolvedLogoUrl])

  const setTheme = useCallback((nextTheme: ThemeMode) => {
    setThemeState(nextTheme)
    applyDocumentTheme(nextTheme)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    } catch {
      // Ignore storage quota or private mode issues
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark'
      applyDocumentTheme(next)
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      } catch {
        // Ignore storage quota or private mode issues
      }
      return next
    })
  }, [])

  const setLocale = useCallback(
    (nextLocale: Locale) => {
      if (typeof document !== 'undefined') {
        document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; path=/; max-age=31536000; samesite=lax`
        document.documentElement.lang = nextLocale
        document.documentElement.dir = getLocaleDirection(nextLocale)
      }
      setLocaleState(nextLocale)
      const basePath = stripLocalePrefix(pathname).pathname
      let queryStr = ''
      if (typeof window !== 'undefined' && window.location.search) {
        const sp = new URLSearchParams(window.location.search)
        sp.delete('lang')
        const qs = sp.toString()
        if (qs) queryStr = `?${qs}`
      }
      const target = localizePath(basePath, nextLocale) + queryStr
      router.push(target)
      router.refresh()
    },
    [pathname, router],
  )

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg)
  }, [])

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => setToastMessage(null), 3500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  const applyFavoriteIds = useCallback((next: string[], persist = true) => {
    const unique = Array.from(
      new Set(next.map((id) => id.trim()).filter(Boolean)),
    )
    favoriteIdsRef.current = unique
    setFavoriteIds(unique)
    if (persist) {
      writeStorageArray(FAV_STORAGE_KEY, unique)
    }
  }, [])

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as DynamicCatalogData
        if (Array.isArray(data.locations) && Array.isArray(data.propertyTypes)) {
          setCatalog(data)
        }
      }
    } catch {
      // Keep last valid catalog
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' })
      if (!res.ok) return
      const data = (await res.json()) as {
        authenticated?: boolean
        user?: ClientAuthUser | null
        authConfigured?: boolean
      }
      setCurrentUser(data.authenticated && data.user ? data.user : null)
      if (typeof data.authConfigured === 'boolean') {
        setAuthConfigured(data.authConfigured)
      }
    } catch {
      // Ignore network issues on passive session hydration
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { [LOCALE_HEADER_NAME]: locale },
      })
    } catch {
      // ignore
    }
    setCurrentUser(null)
    showToast(
      locale === 'fr'
        ? 'Déconnexion réussie.'
        : locale === 'en'
          ? 'Signed out successfully.'
          : 'تم تسجيل الخروج بنجاح.',
    )
  }, [locale, showToast])

  const refreshCompareProperties = useCallback(
    async (options?: { notifyRemoved?: boolean }) => {
      const idsSnapshot = compareIdsRef.current
      const reqId = ++compareReqCounterRef.current

      if (idsSnapshot.length === 0) {
        setCompareList([])
        setCompareError(null)
        setCompareLoading(false)
        return
      }

      setCompareLoading(true)
      setCompareError(null)

      try {
        const res = await fetch(
          `/api/properties?ids=${encodeURIComponent(idsSnapshot.join(','))}`,
          {
            cache: 'no-store',
            headers: { [LOCALE_HEADER_NAME]: locale },
          },
        )
        if (reqId !== compareReqCounterRef.current) return

        if (!res.ok) {
          throw new Error('compare_fetch_failed')
        }

        const data = (await res.json()) as {
          items?: Property[]
          missingIds?: string[]
        }
        if (reqId !== compareReqCounterRef.current) return

        const fetchedItems = Array.isArray(data.items) ? data.items : []
        const missingSet = new Set(
          Array.isArray(data.missingIds) ? data.missingIds : [],
        )
        const freshMap = new Map(fetchedItems.map((prop) => [prop.id, prop]))

        const currentIds = compareIdsRef.current
        const nextIds = currentIds.filter((id) => !missingSet.has(id))
        const removedCount = currentIds.length - nextIds.length

        if (removedCount > 0) {
          compareIdsRef.current = nextIds
          setCompareIds(nextIds)
          writeStorageArray(COMPARE_IDS_STORAGE_KEY, nextIds)
        }

        setCompareList((prev) => {
          const prevMap = new Map(prev.map((prop) => [prop.id, prop]))
          const nextList: Property[] = []
          for (const id of nextIds) {
            const resolved = freshMap.get(id) || prevMap.get(id)
            if (resolved) {
              nextList.push(resolved)
            }
          }
          return nextList
        })

        if (removedCount > 0 && options?.notifyRemoved) {
          showToast(
            locale === 'fr'
              ? removedCount === 1
                ? "Un bien qui n'est plus disponible a été retiré du comparateur."
                : `${removedCount} biens qui ne sont plus disponibles ont été retirés du comparateur.`
              : locale === 'en'
                ? removedCount === 1
                  ? 'An unavailable property was removed from your comparison list.'
                  : `${removedCount} unavailable properties were removed from your comparison list.`
                : removedCount === 1
                  ? 'تمت إزالة عقار لم يعد متاحاً من قائمة المقارنة.'
                  : `تمت إزالة ${removedCount} عقارات لم تعد متاحة من قائمة المقارنة.`,
          )
        }
      } catch {
        if (reqId !== compareReqCounterRef.current) return
        setCompareError(
          locale === 'fr'
            ? 'Impossible de mettre à jour les biens à comparer. Veuillez réessayer.'
            : locale === 'en'
              ? 'Unable to refresh comparison properties. Please try again.'
              : 'تعذر تحديث بيانات العقارات المختارة للمقارنة. يرجى المحاولة مرة أخرى.',
        )
      } finally {
        if (reqId === compareReqCounterRef.current) {
          setCompareLoading(false)
        }
      }
    },
    [locale, showToast],
  )

  // Initial client hydration + server reconciliation
  useEffect(() => {
    let cancelled = false

    Promise.resolve().then(() => {
      if (cancelled) return

      const initialFavs = parseUniqueStringArray(
        typeof window !== 'undefined'
          ? localStorage.getItem(FAV_STORAGE_KEY)
          : null,
      )
      if (initialFavs.length > 0 && inFlightFavsRef.current.size === 0) {
        favoriteIdsRef.current = initialFavs
        setFavoriteIds(initialFavs)
      }

      const { ids: initialCompareIds, cachedProperties } =
        readAndMigrateCompareStorage()
      if (initialCompareIds.length > 0) {
        compareIdsRef.current = initialCompareIds
        setCompareIds(initialCompareIds)
        if (cachedProperties.length > 0) {
          setCompareList(cachedProperties)
        }
        void refreshCompareProperties({ notifyRemoved: true })
      }
    })

    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null
        return (await res.json()) as {
          authenticated?: boolean
          user?: ClientAuthUser | null
          authConfigured?: boolean
        }
      })
      .then((data) => {
        if (cancelled || !data) return
        setCurrentUser(data.authenticated && data.user ? data.user : null)
        if (typeof data.authConfigured === 'boolean') {
          setAuthConfigured(data.authConfigured)
        }
      })
      .catch(() => undefined)

    fetch('/api/favorites', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null
        return (await res.json()) as { favorites?: unknown }
      })
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.favorites)) return
        if (inFlightFavsRef.current.size > 0) return
        const serverFavs = data.favorites
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim())
          .filter(Boolean)
        applyFavoriteIds(serverFavs, true)
      })
      .catch(() => undefined)

    return () => {
      cancelled = true
    }
  }, [applyFavoriteIds, refreshCompareProperties])

  // Refresh live comparison data every time the Comparison modal opens
  useEffect(() => {
    if (!compareOpen) return
    void refreshCompareProperties({ notifyRemoved: true })
  }, [compareOpen, refreshCompareProperties])

  // Cross-tab synchronization via browser storage events
  useEffect(() => {
    function handleStorage(e: StorageEvent) {
      if (e.storageArea !== localStorage) return

      if (e.key === null) {
        favoriteIdsRef.current = []
        setFavoriteIds([])
        compareIdsRef.current = []
        setCompareIds([])
        setCompareList([])
        setCompareError(null)
        setThemeState('light')
        applyDocumentTheme('light')
        return
      }

      if (e.key === THEME_STORAGE_KEY) {
        const nextTheme: ThemeMode = e.newValue === 'dark' ? 'dark' : 'light'
        setThemeState(nextTheme)
        applyDocumentTheme(nextTheme)
        return
      }

      if (e.key === FAV_STORAGE_KEY) {
        const nextFavs = parseUniqueStringArray(e.newValue)
        if (!sameStringArray(favoriteIdsRef.current, nextFavs)) {
          favoriteIdsRef.current = nextFavs
          setFavoriteIds(nextFavs)
        }
        return
      }

      if (e.key === COMPARE_IDS_STORAGE_KEY) {
        const nextCompareIds = parseUniqueStringArray(
          e.newValue,
          MAX_COMPARE_ITEMS,
        )
        if (!sameStringArray(compareIdsRef.current, nextCompareIds)) {
          compareIdsRef.current = nextCompareIds
          setCompareIds(nextCompareIds)
          setCompareList((prev) => {
            const byId = new Map(prev.map((p) => [p.id, p]))
            return nextCompareIds
              .map((id) => byId.get(id))
              .filter((p): p is Property => Boolean(p))
          })
          if (nextCompareIds.length > 0) {
            void refreshCompareProperties({ notifyRemoved: false })
          } else {
            setCompareError(null)
          }
        }
      }
    }

    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [refreshCompareProperties])

  const reconcileFavoriteIds = useCallback(
    (validIds: string[], removedCount = 0) => {
      applyFavoriteIds(validIds, true)
      if (removedCount > 0) {
        showToast(
          locale === 'fr'
            ? removedCount === 1
              ? "Un bien qui n'est plus disponible a été retiré de vos favoris."
              : `${removedCount} biens qui ne sont plus disponibles ont été retirés de vos favoris.`
            : locale === 'en'
              ? removedCount === 1
                ? 'An unavailable property was removed from your favorites.'
                : `${removedCount} unavailable properties were removed from your favorites.`
              : removedCount === 1
                ? 'تمت إزالة عقار لم يعد متاحاً من قائمة المفضلة.'
                : `تمت إزالة ${removedCount} عقارات لم تعد متاحة من قائمة المفضلة.`,
        )
        fetch('/api/favorites', { cache: 'no-store' }).catch(() => undefined)
      }
    },
    [applyFavoriteIds, locale, showToast],
  )

  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      const cleanId = propertyId.trim()
      if (!cleanId) return
      if (inFlightFavsRef.current.has(cleanId)) return

      inFlightFavsRef.current.add(cleanId)
      setPendingFavoriteIds(Array.from(inFlightFavsRef.current))

      const prevIds = favoriteIdsRef.current
      const wasFav = prevIds.includes(cleanId)
      const optimistic = wasFav
        ? prevIds.filter((id) => id !== cleanId)
        : [...prevIds, cleanId]

      applyFavoriteIds(optimistic, true)

      const rollbackSingle = (errorMsg: string) => {
        const current = favoriteIdsRef.current
        const reverted = wasFav
          ? current.includes(cleanId)
            ? current
            : [...current, cleanId]
          : current.filter((id) => id !== cleanId)
        applyFavoriteIds(reverted, true)
        showToast(errorMsg)
      }

      try {
        const res = await fetch('/api/favorites', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            [LOCALE_HEADER_NAME]: locale,
          },
          cache: 'no-store',
          body: JSON.stringify({ propertyId: cleanId }),
        })

        let payload: {
          favorites?: unknown
          isFavorite?: boolean
          error?: string
        } | null = null
        try {
          payload = (await res.json()) as {
            favorites?: unknown
            isFavorite?: boolean
            error?: string
          }
        } catch {
          payload = null
        }

        if (!res.ok || !payload || !Array.isArray(payload.favorites)) {
          rollbackSingle(payload?.error || t.overlays.toastFavSyncError)
          return
        }

        const serverFavs = payload.favorites
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim())
          .filter(Boolean)

        applyFavoriteIds(serverFavs, true)
        showToast(
          payload.isFavorite
            ? t.overlays.toastAddedFav
            : t.overlays.toastRemovedFav,
        )
      } catch {
        rollbackSingle(t.common.connectionError)
      } finally {
        inFlightFavsRef.current.delete(cleanId)
        setPendingFavoriteIds(Array.from(inFlightFavsRef.current))
      }
    },
    [applyFavoriteIds, locale, showToast, t],
  )

  const toggleCompare = useCallback(
    (property: Property) => {
      const currentIds = compareIdsRef.current
      const exists = currentIds.includes(property.id)

      if (exists) {
        const nextIds = currentIds.filter((id) => id !== property.id)
        compareIdsRef.current = nextIds
        setCompareIds(nextIds)
        setCompareList((prev) => prev.filter((p) => p.id !== property.id))
        writeStorageArray(COMPARE_IDS_STORAGE_KEY, nextIds)
        showToast(t.overlays.toastCompareRemoved)
        return
      }

      if (currentIds.length >= MAX_COMPARE_ITEMS) {
        showToast(t.overlays.toastCompareMax)
        return
      }

      const nextIds = [...currentIds, property.id]
      compareIdsRef.current = nextIds
      setCompareIds(nextIds)
      setCompareList((prev) => {
        if (prev.some((p) => p.id === property.id)) return prev
        return [...prev, property]
      })
      writeStorageArray(COMPARE_IDS_STORAGE_KEY, nextIds)
      showToast(t.overlays.toastCompareAdded)
    },
    [showToast, t],
  )

  const removeCompare = useCallback((propertyId: string) => {
    const nextIds = compareIdsRef.current.filter((id) => id !== propertyId)
    compareIdsRef.current = nextIds
    setCompareIds(nextIds)
    setCompareList((prev) => prev.filter((p) => p.id !== propertyId))
    writeStorageArray(COMPARE_IDS_STORAGE_KEY, nextIds)
  }, [])

  const clearCompare = useCallback(() => {
    compareIdsRef.current = []
    setCompareIds([])
    setCompareList([])
    setCompareError(null)
    try {
      localStorage.removeItem(COMPARE_IDS_STORAGE_KEY)
      localStorage.removeItem(LEGACY_COMPARE_STORAGE_KEY)
    } catch {
      // ignore
    }
  }, [])

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings', { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { settings: SiteSettings }
        setSettings(data.settings)
      }
    } catch {
      // ignore
    }
  }, [])

  const toastPositionClass =
    compareIds.length > 0 && !compareOpen
      ? 'bottom-36 start-4 end-4 sm:end-auto sm:bottom-24 sm:start-5'
      : 'bottom-20 start-4 end-4 sm:end-auto sm:bottom-24 sm:start-5'

  return (
    <PlatformContext.Provider
      value={{
        locale,
        dir,
        t,
        setLocale,
        theme,
        setTheme,
        toggleTheme,
        settings,
        catalog,
        currentUser,
        authConfigured,
        favoriteIds,
        pendingFavoriteIds,
        compareIds,
        compareList,
        compareLoading,
        compareError,
        favoritesOpen,
        compareOpen,
        setFavoritesOpen,
        setCompareOpen,
        toggleFavorite,
        reconcileFavoriteIds,
        toggleCompare,
        removeCompare,
        clearCompare,
        refreshCompareProperties,
        refreshSettings,
        refreshCatalog,
        refreshAuth,
        logout,
        toastMessage,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed z-50 max-w-sm rounded-xl bg-[#0C2D26] px-4 py-3 text-xs font-medium text-white border border-[#C6A052]/40 shadow-lg ${toastPositionClass}`}
        >
          {toastMessage}
        </div>
      )}
    </PlatformContext.Provider>
  )
}

export function usePlatform() {
  const ctx = useContext(PlatformContext)
  if (!ctx) {
    throw new Error('usePlatform must be used within PlatformProvider')
  }
  return ctx
}
