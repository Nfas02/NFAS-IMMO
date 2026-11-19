'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  Archive,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { usePlatform } from '@/components/PlatformProvider'
import { resolveLocationAncestry } from '@/lib/catalog-defaults'
import { getLocalizedLocationName } from '@/lib/i18n-content'
import type { LocationNode, LocationType } from '@/lib/types'

interface LocationFormState {
  id?: string
  location_type: LocationType
  parent_id: string
  name_ar: string
  name_fr: string
  name_en: string
  slug: string
  code: string
  sort_order: string
  latitude: string
  longitude: string
  is_active: boolean
  is_archived: boolean
}

const EMPTY_LOCATION_FORM: LocationFormState = {
  location_type: 'city_commune',
  parent_id: '',
  name_ar: '',
  name_fr: '',
  name_en: '',
  slug: '',
  code: '',
  sort_order: '100',
  latitude: '',
  longitude: '',
  is_active: true,
  is_archived: false,
}

export function AdminLocationsManager({
  onCatalogMutated,
}: {
  onCatalogMutated: () => Promise<void> | void
}) {
  const { locale, t } = usePlatform()
  const mgr = t.admin.locationsMgr
  const levelLabels = mgr.levels

  const [locations, setLocations] = useState<LocationNode[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState<'all' | LocationType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'archived'>('all')
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<LocationFormState>(EMPTY_LOCATION_FORM)
  const [scopeRegionId, setScopeRegionId] = useState('')
  const [scopeProvinceId, setScopeProvinceId] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteCandidate, setDeleteCandidate] = useState<LocationNode | null>(null)
  const [deleting, setDeleting] = useState(false)
  const loadAbortRef = useRef<AbortController | null>(null)

  const loadLocations = useCallback(async () => {
    loadAbortRef.current?.abort()
    const controller = new AbortController()
    loadAbortRef.current = controller
    setLoading(true)
    try {
      const res = await fetch('/api/admin/locations', {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'x-nfas-locale': locale },
      })
      const data = (await res.json()) as {
        locations?: LocationNode[]
        error?: string
      }
      if (controller.signal.aborted) return
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.loadError,
        })
        return
      }
      setLocations(Array.isArray(data.locations) ? data.locations : [])
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return
      setFeedback({
        type: 'error',
        text: t.admin.messages.connectError,
      })
    } finally {
      if (loadAbortRef.current === controller) {
        setLoading(false)
      }
    }
  }, [locale, t.admin.messages.connectError, t.admin.messages.loadError])

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/locations', {
      cache: 'no-store',
      headers: { 'x-nfas-locale': locale },
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          locations?: LocationNode[]
          error?: string
        }
        if (cancelled) return
        if (!res.ok) {
          setFeedback({
            type: 'error',
            text: data.error || t.admin.messages.loadError,
          })
          return
        }
        setLocations(Array.isArray(data.locations) ? data.locations : [])
      })
      .catch(() => {
        if (!cancelled) {
          setFeedback({
            type: 'error',
            text: t.admin.messages.connectError,
          })
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [locale, t.admin.messages.connectError, t.admin.messages.loadError])

  const byId = useMemo(
    () => new Map(locations.map((loc) => [loc.id, loc])),
    [locations],
  )

  const countsByLevel = useMemo(() => {
    const counts: Record<LocationType, number> = {
      region: 0,
      province_prefecture: 0,
      city_commune: 0,
      neighborhood: 0,
    }
    for (const loc of locations) {
      if (!loc.is_archived) {
        counts[loc.location_type] += 1
      }
    }
    return counts
  }, [locations])

  const modalRegions = useMemo(
    () => locations.filter((l) => l.location_type === 'region' && l.id !== form.id),
    [locations, form.id],
  )

  const modalScopedProvinces = useMemo(
    () =>
      locations.filter(
        (l) =>
          l.location_type === 'province_prefecture' &&
          l.id !== form.id &&
          (!scopeRegionId || l.parent_id === scopeRegionId),
      ),
    [locations, form.id, scopeRegionId],
  )

  const parentOptions = useMemo(() => {
    if (form.location_type === 'region') return []
    if (form.location_type === 'province_prefecture') {
      return modalRegions
    }
    if (form.location_type === 'city_commune') {
      return locations.filter((l) => {
        if (l.id === form.id) return false
        if (l.location_type === 'province_prefecture') {
          return !scopeRegionId || l.parent_id === scopeRegionId
        }
        if (l.location_type === 'region') {
          return !scopeRegionId || l.id === scopeRegionId
        }
        return false
      })
    }
    const scopedProvinceIds = scopeRegionId
      ? new Set(
          locations
            .filter(
              (p) =>
                p.location_type === 'province_prefecture' &&
                p.parent_id === scopeRegionId,
            )
            .map((p) => p.id),
        )
      : null
    return locations.filter((l) => {
      if (l.location_type !== 'city_commune' || l.id === form.id) return false
      if (scopeProvinceId) return l.parent_id === scopeProvinceId
      if (scopeRegionId) {
        return (
          l.parent_id === scopeRegionId ||
          (l.parent_id !== null && Boolean(scopedProvinceIds?.has(l.parent_id)))
        )
      }
      return true
    })
  }, [locations, form.location_type, form.id, modalRegions, scopeRegionId, scopeProvinceId])

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return locations
      .filter((loc) => {
        if (levelFilter !== 'all' && loc.location_type !== levelFilter) {
          return false
        }
        if (statusFilter === 'active' && (!loc.is_active || loc.is_archived)) {
          return false
        }
        if (statusFilter === 'archived' && !loc.is_archived) {
          return false
        }
        if (q) {
          const parent = loc.parent_id ? byId.get(loc.parent_id) : undefined
          const parentName = parent ? `${parent.name_ar} ${parent.name_fr} ${parent.name_en || ''}` : ''
          const hay =
            `${loc.name_ar} ${loc.name_fr} ${loc.name_en || ''} ${loc.slug} ${loc.code} ${parentName}`.toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort(
        (a, b) =>
          a.sort_order - b.sort_order ||
          getLocalizedLocationName(a, locale).localeCompare(
            getLocalizedLocationName(b, locale),
            locale,
          ),
      )
  }, [locations, levelFilter, statusFilter, search, byId, locale])

  function getParentChain(loc: LocationNode): string {
    const names: string[] = []
    let cursorId = loc.parent_id
    const seen = new Set<string>()
    while (cursorId && !seen.has(cursorId)) {
      seen.add(cursorId)
      const parent = byId.get(cursorId)
      if (!parent) break
      names.push(getLocalizedLocationName(parent, locale))
      cursorId = parent.parent_id
    }
    const sep = locale === 'ar' ? ' ← ' : ' → '
    return names.length > 0 ? names.join(sep) : '—'
  }

  function openCreateModal(defaultType: LocationType = 'city_commune') {
    setFormError(null)
    setScopeRegionId('')
    setScopeProvinceId('')
    setForm({
      ...EMPTY_LOCATION_FORM,
      location_type: defaultType,
      parent_id: '',
    })
    setFormOpen(true)
  }

  function openEditModal(loc: LocationNode) {
    setFormError(null)
    const anc = resolveLocationAncestry(locations, loc.parent_id)
    setScopeRegionId(anc.region_id || '')
    setScopeProvinceId(anc.province_id || '')
    setForm({
      id: loc.id,
      location_type: loc.location_type,
      parent_id: loc.parent_id || '',
      name_ar: loc.name_ar,
      name_fr: loc.name_fr,
      name_en: loc.name_en || '',
      slug: loc.slug,
      code: loc.code,
      sort_order: String(loc.sort_order),
      latitude: loc.latitude !== null ? String(loc.latitude) : '',
      longitude: loc.longitude !== null ? String(loc.longitude) : '',
      is_active: loc.is_active,
      is_archived: loc.is_archived,
    })
    setFormOpen(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setFeedback(null)
    setSaving(true)

    const payload = {
      ...(form.id ? { id: form.id } : {}),
      location_type: form.location_type,
      parent_id: form.location_type === 'region' ? null : form.parent_id || null,
      name_ar: form.name_ar.trim(),
      name_fr: form.name_fr.trim(),
      name_en: form.name_en.trim(),
      slug: form.slug.trim(),
      code: form.code.trim(),
      sort_order: Number(form.sort_order || 100),
      latitude: form.latitude.trim() ? Number(form.latitude.trim()) : null,
      longitude: form.longitude.trim() ? Number(form.longitude.trim()) : null,
      is_active: form.is_active,
      is_archived: form.is_archived,
    }

    try {
      const res = await fetch('/api/admin/locations', {
        method: form.id ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFormError(data.error || t.admin.messages.propertySaveError)
        return
      }
      setFormOpen(false)
      setFeedback({
        type: 'success',
        text: data.message || t.admin.messages.propertySaved,
      })
      await loadLocations()
      await onCatalogMutated()
    } catch {
      setFormError(t.common.connectionError)
    } finally {
      setSaving(false)
    }
  }

  async function handleQuickPatch(
    loc: LocationNode,
    patch: Partial<Pick<LocationNode, 'is_active' | 'is_archived'>>,
  ) {
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/locations', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({ id: loc.id, ...patch }),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.connectError,
        })
        return
      }
      setFeedback({
        type: 'success',
        text: data.message || t.admin.messages.propertySaved,
      })
      await loadLocations()
      await onCatalogMutated()
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    }
  }

  async function confirmDelete() {
    if (!deleteCandidate) return
    setDeleting(true)
    setFeedback(null)
    try {
      const res = await fetch(
        `/api/admin/locations?id=${encodeURIComponent(deleteCandidate.id)}`,
        {
          method: 'DELETE',
          headers: { 'x-nfas-locale': locale },
        },
      )
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.connectError,
        })
        setDeleteCandidate(null)
        return
      }
      setDeleteCandidate(null)
      setFeedback({
        type: 'success',
        text: data.message || t.admin.messages.propertyDeleted,
      })
      await loadLocations()
      await onCatalogMutated()
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="space-y-5" aria-label={mgr.title}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-[#E2DDD0] p-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#123D32]">{mgr.title}</h2>
          <p className="text-xs text-[#58655E]">{mgr.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal('city_commune')}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A052] px-5 py-2.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] shrink-0"
        >
          <Plus className="size-4" />
          <span>{mgr.addBtn}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {(
          ['region', 'province_prefecture', 'city_commune', 'neighborhood'] as const
        ).map((lvl) => (
          <button
            key={lvl}
            type="button"
            onClick={() =>
              setLevelFilter((prev) => (prev === lvl ? 'all' : lvl))
            }
            className={`rounded-xl border p-4 text-start transition-colors ${
              levelFilter === lvl
                ? 'border-[#123D32] bg-[#123D32] text-white'
                : 'border-[#E2DDD0] bg-white text-[#202923] hover:border-[#C6A052]'
            }`}
          >
            <p
              className={`text-xs ${
                levelFilter === lvl ? 'text-white/80' : 'text-[#58655E]'
              }`}
            >
              {levelLabels[lvl]}
            </p>
            <p
              className={`mt-1 text-2xl font-bold tabular-nums ${
                levelFilter === lvl ? 'text-[#C6A052]' : 'text-[#123D32]'
              }`}
            >
              {countsByLevel[lvl]}
            </p>
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label={t.common.close}
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#E2DDD0] p-4">
        <div className="relative w-full sm:w-72">
          <Search className="size-3.5 text-[#58655E] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={mgr.searchPlaceholder}
            aria-label={mgr.searchPlaceholder}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] ps-9 pe-3 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'region', 'province_prefecture', 'city_commune', 'neighborhood'] as const).map(
            (lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  levelFilter === lvl
                    ? 'bg-[#123D32] text-white'
                    : 'bg-[#F7F5EF] text-[#58655E] hover:text-[#202923]'
                }`}
              >
                {lvl === 'all' ? mgr.allLevels : levelLabels[lvl]}
              </button>
            ),
          )}

          <select
            aria-label={mgr.allStatuses}
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'archived')
            }
            className="rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-1.5 text-xs font-medium text-[#202923]"
          >
            <option value="all">{mgr.allStatuses}</option>
            <option value="active">{mgr.activeOnly}</option>
            <option value="archived">{mgr.archivedOnly}</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#58655E]">
            <Loader2 className="size-4 animate-spin text-[#C6A052]" />
            <span>{mgr.loading}</span>
          </div>
        ) : filteredLocations.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-xs text-[#58655E]">
            <MapPin className="size-6 mx-auto text-[#C6A052]" />
            <p>{mgr.empty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD0] bg-[#F7F5EF] text-xs text-[#58655E]">
                  <th className="py-3 px-4 text-start">{mgr.headers.name}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.level}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.hierarchy}</th>
                  <th className="py-3 px-3 text-start">{mgr.headers.order}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.status}</th>
                  <th className="py-3 px-4 text-end">{mgr.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DD]">
                {filteredLocations.map((loc) => (
                  <tr key={loc.id} className="hover:bg-[#F7F5EF]/60">
                    <td className="py-3 px-4">
                      <p className="font-bold text-[#123D32]">
                        {getLocalizedLocationName(loc, locale)}
                      </p>
                      <p className="text-[11px] text-[#58655E]" dir="ltr">
                        {loc.name_fr || loc.slug}
                        {loc.name_en ? ` · ${loc.name_en}` : ''}
                        {loc.code ? ` · ${loc.code}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="rounded-md bg-[#F7F5EF] border border-[#E2DDD0] px-2.5 py-1 text-[11px] font-semibold text-[#123D32]">
                        {levelLabels[loc.location_type]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#58655E]">
                      {getParentChain(loc)}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-xs text-[#58655E]">
                      {loc.sort_order}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {loc.is_archived ? (
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          {mgr.statusArchived}
                        </span>
                      ) : loc.is_active ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {mgr.statusActive}
                        </span>
                      ) : (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {mgr.statusHidden}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(loc)}
                          title={t.common.edit}
                          aria-label={`${t.common.edit} ${getLocalizedLocationName(loc, locale)}`}
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#123D32] hover:bg-[#F7F5EF]"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatch(loc, {
                              is_active: !loc.is_active,
                            })
                          }
                          title={loc.is_active ? mgr.hideTooltip : mgr.showTooltip}
                          aria-label={
                            loc.is_active
                              ? `${mgr.hideTooltip} ${getLocalizedLocationName(loc, locale)}`
                              : `${mgr.showTooltip} ${getLocalizedLocationName(loc, locale)}`
                          }
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#123D32] hover:bg-[#F7F5EF]"
                        >
                          {loc.is_active ? (
                            <Eye className="size-3.5" />
                          ) : (
                            <EyeOff className="size-3.5 text-[#58655E]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatch(loc, {
                              is_archived: !loc.is_archived,
                              is_active: loc.is_archived ? true : false,
                            })
                          }
                          title={loc.is_archived ? mgr.restoreTooltip : mgr.archiveTooltip}
                          aria-label={
                            loc.is_archived
                              ? `${mgr.restoreTooltip} ${getLocalizedLocationName(loc, locale)}`
                              : `${mgr.archiveTooltip} ${getLocalizedLocationName(loc, locale)}`
                          }
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#58655E] hover:bg-[#F7F5EF]"
                        >
                          {loc.is_archived ? (
                            <RotateCcw className="size-3.5 text-emerald-700" />
                          ) : (
                            <Archive className="size-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate(loc)}
                          title={t.common.delete}
                          aria-label={`${t.common.delete} ${getLocalizedLocationName(loc, locale)}`}
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="size-3.5" />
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

      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#ECE8DD] pb-3">
              <h3
                id="location-modal-title"
                className="text-lg font-bold text-[#123D32]"
              >
                {form.id ? mgr.modalEdit : mgr.modalCreate}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label={t.common.close}
                className="rounded-lg p-1.5 text-[#58655E] hover:text-[#202923]"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldLevel}</span>
                  <select
                    value={form.location_type}
                    onChange={(e) => {
                      setScopeRegionId('')
                      setScopeProvinceId('')
                      setForm({
                        ...form,
                        location_type: e.target.value as LocationType,
                        parent_id: '',
                      })
                    }}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="region">{levelLabels.region}</option>
                    <option value="province_prefecture">{levelLabels.province_prefecture}</option>
                    <option value="city_commune">{levelLabels.city_commune}</option>
                    <option value="neighborhood">{levelLabels.neighborhood}</option>
                  </select>
                </label>

                {(form.location_type === 'city_commune' ||
                  form.location_type === 'neighborhood') && (
                  <label className="space-y-1 text-xs font-medium text-[#58655E]">
                    <span>{mgr.scopeRegionLabel}</span>
                    <select
                      value={scopeRegionId}
                      onChange={(e) => {
                        setScopeRegionId(e.target.value)
                        setScopeProvinceId('')
                        setForm({ ...form, parent_id: '' })
                      }}
                      className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#202923]"
                    >
                      <option value="">{mgr.allRegionsFilter}</option>
                      {modalRegions.map((reg) => (
                        <option key={reg.id} value={reg.id}>
                          {getLocalizedLocationName(reg, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {form.location_type === 'neighborhood' && (
                  <label className="space-y-1 text-xs font-medium text-[#58655E]">
                    <span>{mgr.scopeProvinceLabel}</span>
                    <select
                      disabled={!scopeRegionId || modalScopedProvinces.length === 0}
                      value={scopeProvinceId}
                      onChange={(e) => {
                        setScopeProvinceId(e.target.value)
                        setForm({ ...form, parent_id: '' })
                      }}
                      className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#202923] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {!scopeRegionId
                          ? t.admin.form.selectRegionFirst
                          : t.admin.form.chooseProvince}
                      </option>
                      {modalScopedProvinces.map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {getLocalizedLocationName(prov, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {form.location_type !== 'region' && (
                  <label className="space-y-1 text-xs font-medium text-[#58655E]">
                    <span>{mgr.fieldParent}</span>
                    <select
                      required
                      value={form.parent_id}
                      onChange={(e) =>
                        setForm({ ...form, parent_id: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-2.5 text-sm text-[#202923]"
                    >
                      <option value="">
                        {parentOptions.length === 0
                          ? mgr.noMatchingParents
                          : mgr.chooseParent}
                      </option>
                      {parentOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {getLocalizedLocationName(p, locale)} ({levelLabels[p.location_type]})
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldNameAr}</span>
                  <input
                    type="text"
                    required
                    value={form.name_ar}
                    onChange={(e) =>
                      setForm({ ...form, name_ar: e.target.value })
                    }
                    placeholder="مراكش"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldNameFr}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.name_fr}
                    onChange={(e) =>
                      setForm({ ...form, name_fr: e.target.value })
                    }
                    placeholder="Marrakech"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldNameEn}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.name_en}
                    onChange={(e) =>
                      setForm({ ...form, name_en: e.target.value })
                    }
                    placeholder="Marrakech"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldSlug}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="marrakech"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldCode}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder="CITY-MARRAKECH"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldLat}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.latitude}
                    onChange={(e) =>
                      setForm({ ...form, latitude: e.target.value })
                    }
                    placeholder="31.6295"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldLng}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.longitude}
                    onChange={(e) =>
                      setForm({ ...form, longitude: e.target.value })
                    }
                    placeholder="-7.9811"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldOrder}</span>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm({ ...form, sort_order: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm tabular-nums text-[#202923]"
                  />
                </label>

                <div className="flex items-center gap-5 pt-5 text-xs font-medium text-[#202923]">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        setForm({ ...form, is_active: e.target.checked })
                      }
                    />
                    <span>{mgr.activeInUi}</span>
                  </label>

                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={form.is_archived}
                      onChange={(e) =>
                        setForm({ ...form, is_archived: e.target.checked })
                      }
                    />
                    <span>{mgr.archived}</span>
                  </label>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-4 py-2.5 text-xs font-medium text-red-700"
                >
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#ECE8DD]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
                >
                  {saving ? t.common.saving : mgr.saveLocation}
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
          aria-labelledby="delete-location-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-4">
            <h3
              id="delete-location-title"
              className="text-base font-bold text-[#123D32]"
            >
              {mgr.deleteTitle}
            </h3>
            <p className="text-xs leading-6 text-[#58655E]">
              {mgr.deleteBodyPrefix}{' '}
              <strong className="text-[#202923]">
                {getLocalizedLocationName(deleteCandidate, locale)}
              </strong>
              {mgr.deleteBodySuffix}
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deleting ? t.common.deleting : mgr.deleteConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
