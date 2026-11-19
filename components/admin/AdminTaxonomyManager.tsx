'use client'

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Archive,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react'
import { usePlatform } from '@/components/PlatformProvider'
import { getLocalizedTaxonomyName } from '@/lib/i18n-content'
import type {
  PropertyTypeOption,
  PropertyUsageOption,
  TransactionTypeOption,
} from '@/lib/types'
import type { TaxonomyKind } from '@/lib/validation'

interface TaxonomyFormState {
  id?: string
  code: string
  name_ar: string
  name_fr: string
  name_en: string
  legacy_labels_text: string
  legacy_code: 'sale' | 'rent'
  sort_order: string
  is_active: boolean
  is_archived: boolean
}

const EMPTY_TAXONOMY_FORM: TaxonomyFormState = {
  code: '',
  name_ar: '',
  name_fr: '',
  name_en: '',
  legacy_labels_text: '',
  legacy_code: 'sale',
  sort_order: '100',
  is_active: true,
  is_archived: false,
}

type TaxonomyRow =
  | PropertyTypeOption
  | PropertyUsageOption
  | TransactionTypeOption

export function AdminTaxonomyManager({
  onCatalogMutated,
}: {
  onCatalogMutated: () => Promise<void> | void
}) {
  const { locale, t } = usePlatform()
  const mgr = t.admin.taxonomyMgr

  const [kind, setKind] = useState<TaxonomyKind>('property_types')
  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeOption[]>([])
  const [propertyUsages, setPropertyUsages] = useState<PropertyUsageOption[]>([])
  const [transactionTypes, setTransactionTypes] = useState<
    TransactionTypeOption[]
  >([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<TaxonomyFormState>(EMPTY_TAXONOMY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteCandidate, setDeleteCandidate] = useState<TaxonomyRow | null>(
    null,
  )
  const [deleting, setDeleting] = useState(false)

  const loadTaxonomy = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/taxonomy', {
        cache: 'no-store',
        headers: { 'x-nfas-locale': locale },
      })
      const data = (await res.json()) as {
        propertyTypes?: PropertyTypeOption[]
        propertyUsages?: PropertyUsageOption[]
        transactionTypes?: TransactionTypeOption[]
        error?: string
      }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || t.admin.messages.loadError,
        })
        return
      }
      setPropertyTypes(
        Array.isArray(data.propertyTypes) ? data.propertyTypes : [],
      )
      setPropertyUsages(
        Array.isArray(data.propertyUsages) ? data.propertyUsages : [],
      )
      setTransactionTypes(
        Array.isArray(data.transactionTypes) ? data.transactionTypes : [],
      )
    } catch {
      setFeedback({
        type: 'error',
        text: t.admin.messages.connectError,
      })
    } finally {
      setLoading(false)
    }
  }, [locale, t.admin.messages.connectError, t.admin.messages.loadError])

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/taxonomy', {
      cache: 'no-store',
      headers: { 'x-nfas-locale': locale },
    })
      .then(async (res) => {
        const data = (await res.json()) as {
          propertyTypes?: PropertyTypeOption[]
          propertyUsages?: PropertyUsageOption[]
          transactionTypes?: TransactionTypeOption[]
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
        setPropertyTypes(
          Array.isArray(data.propertyTypes) ? data.propertyTypes : [],
        )
        setPropertyUsages(
          Array.isArray(data.propertyUsages) ? data.propertyUsages : [],
        )
        setTransactionTypes(
          Array.isArray(data.transactionTypes) ? data.transactionTypes : [],
        )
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

  const currentItems: TaxonomyRow[] = useMemo(() => {
    const source: TaxonomyRow[] =
      kind === 'property_types'
        ? propertyTypes
        : kind === 'property_usages'
          ? propertyUsages
          : transactionTypes
    const q = search.trim().toLowerCase()
    return source
      .filter((item) => {
        if (!q) return true
        const hay = `${item.name_ar} ${item.name_fr} ${item.name_en || ''} ${item.code}`.toLowerCase()
        return hay.includes(q)
      })
      .sort(
        (a, b) =>
          a.sort_order - b.sort_order ||
          getLocalizedTaxonomyName(a, kind, locale).localeCompare(
            getLocalizedTaxonomyName(b, kind, locale),
            locale,
          ),
      )
  }, [kind, propertyTypes, propertyUsages, transactionTypes, search, locale])

  function openCreateModal() {
    setFormError(null)
    setForm(EMPTY_TAXONOMY_FORM)
    setFormOpen(true)
  }

  function openEditModal(item: TaxonomyRow) {
    setFormError(null)
    setForm({
      id: item.id,
      code: item.code,
      name_ar: item.name_ar,
      name_fr: item.name_fr,
      name_en: item.name_en || '',
      legacy_labels_text:
        'legacy_labels' in item
          ? item.legacy_labels.join(locale === 'ar' ? '، ' : ', ')
          : '',
      legacy_code:
        'legacy_code' in item && item.legacy_code === 'rent' ? 'rent' : 'sale',
      sort_order: String(item.sort_order),
      is_active: item.is_active,
      is_archived: item.is_archived,
    })
    setFormOpen(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    setFeedback(null)
    setSaving(true)

    const legacyLabels = form.legacy_labels_text
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean)

    const payload: Record<string, unknown> = {
      kind,
      ...(form.id ? { id: form.id } : {}),
      code: form.code.trim().toLowerCase(),
      name_ar: form.name_ar.trim(),
      name_fr: form.name_fr.trim(),
      name_en: form.name_en.trim(),
      sort_order: Number(form.sort_order || 100),
      is_active: form.is_active,
      is_archived: form.is_archived,
    }

    if (kind === 'property_types') {
      payload.legacy_labels = legacyLabels
    } else if (kind === 'transaction_types') {
      payload.legacy_code = form.legacy_code
    }

    try {
      const res = await fetch('/api/admin/taxonomy', {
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
      await loadTaxonomy()
      await onCatalogMutated()
    } catch {
      setFormError(t.common.connectionError)
    } finally {
      setSaving(false)
    }
  }

  async function handleQuickPatch(
    item: TaxonomyRow,
    patch: { is_active?: boolean; is_archived?: boolean },
  ) {
    setFeedback(null)
    try {
      const res = await fetch('/api/admin/taxonomy', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({ kind, id: item.id, ...patch }),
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
      await loadTaxonomy()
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
        `/api/admin/taxonomy?kind=${encodeURIComponent(kind)}&id=${encodeURIComponent(
          deleteCandidate.id,
        )}`,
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
      await loadTaxonomy()
      await onCatalogMutated()
    } catch {
      setFeedback({ type: 'error', text: t.common.connectionError })
    } finally {
      setDeleting(false)
    }
  }

  const meta = mgr.kinds[kind]
  const locMgr = t.admin.locationsMgr

  return (
    <section className="space-y-5" aria-label={mgr.title}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-[#E2DDD0] p-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#123D32]">{mgr.title}</h2>
          <p className="text-xs text-[#58655E]">{mgr.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A052] px-5 py-2.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] shrink-0"
        >
          <Plus className="size-4" />
          <span>{`${mgr.addPrefix} ${meta.singular}`}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-[#E2DDD0] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            ['property_types', 'property_usages', 'transaction_types'] as const
          ).map((k) => {
            const count =
              k === 'property_types'
                ? propertyTypes.length
                : k === 'property_usages'
                  ? propertyUsages.length
                  : transactionTypes.length
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKind(k)
                  setSearch('')
                }}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                  kind === k
                    ? 'bg-[#123D32] text-white'
                    : 'bg-[#F7F5EF] text-[#58655E] hover:text-[#202923]'
                }`}
              >
                <span>{mgr.kinds[k].label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                    kind === k
                      ? 'bg-[#C6A052] text-[#0C2D26]'
                      : 'bg-white text-[#123D32]'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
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

      <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#58655E]">
            <Loader2 className="size-4 animate-spin text-[#C6A052]" />
            <span>{mgr.loading}</span>
          </div>
        ) : currentItems.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-xs text-[#58655E]">
            <Tags className="size-6 mx-auto text-[#C6A052]" />
            <p>{mgr.empty}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD0] bg-[#F7F5EF] text-xs text-[#58655E]">
                  <th className="py-3 px-4 text-start">{mgr.headers.nameAr}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.nameFr}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.nameEn}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.code}</th>
                  {kind === 'property_types' && (
                    <th className="py-3 px-4 text-start">{mgr.headers.legacyLabels}</th>
                  )}
                  {kind === 'transaction_types' && (
                    <th className="py-3 px-4 text-start">{mgr.headers.legacyTx}</th>
                  )}
                  <th className="py-3 px-3 text-start">{mgr.headers.order}</th>
                  <th className="py-3 px-4 text-start">{mgr.headers.status}</th>
                  <th className="py-3 px-4 text-end">{mgr.headers.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE8DD]">
                {currentItems.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F7F5EF]/60">
                    <td className="py-3 px-4 font-bold text-[#123D32]">
                      {item.name_ar}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#58655E]" dir="ltr">
                      {item.name_fr || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#58655E]" dir="ltr">
                      {item.name_en || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#202923]" dir="ltr">
                      {item.code}
                    </td>
                    {kind === 'property_types' && (
                      <td className="py-3 px-4 text-xs text-[#58655E]">
                        {'legacy_labels' in item && item.legacy_labels.length > 0
                          ? item.legacy_labels.join(locale === 'ar' ? '، ' : ', ')
                          : '—'}
                      </td>
                    )}
                    {kind === 'transaction_types' && (
                      <td className="py-3 px-4 text-xs text-[#58655E]">
                        {'legacy_code' in item && item.legacy_code === 'rent'
                          ? mgr.legacyRent
                          : mgr.legacySale}
                      </td>
                    )}
                    <td className="py-3 px-3 tabular-nums text-xs text-[#58655E]">
                      {item.sort_order}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.is_archived ? (
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          {locMgr.statusArchived}
                        </span>
                      ) : item.is_active ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          {locMgr.statusActive}
                        </span>
                      ) : (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {locMgr.statusHidden}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title={t.common.edit}
                          aria-label={`${t.common.edit} ${getLocalizedTaxonomyName(item, kind, locale)}`}
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#123D32] hover:bg-[#F7F5EF]"
                        >
                          <Pencil className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatch(item, {
                              is_active: !item.is_active,
                            })
                          }
                          title={item.is_active ? locMgr.hideTooltip : locMgr.showTooltip}
                          aria-label={
                            item.is_active
                              ? `${locMgr.hideTooltip} ${getLocalizedTaxonomyName(item, kind, locale)}`
                              : `${locMgr.showTooltip} ${getLocalizedTaxonomyName(item, kind, locale)}`
                          }
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#123D32] hover:bg-[#F7F5EF]"
                        >
                          {item.is_active ? (
                            <Eye className="size-3.5" />
                          ) : (
                            <EyeOff className="size-3.5 text-[#58655E]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleQuickPatch(item, {
                              is_archived: !item.is_archived,
                              is_active: item.is_archived ? true : false,
                            })
                          }
                          title={item.is_archived ? locMgr.restoreTooltip : locMgr.archiveTooltip}
                          aria-label={
                            item.is_archived
                              ? `${locMgr.restoreTooltip} ${getLocalizedTaxonomyName(item, kind, locale)}`
                              : `${locMgr.archiveTooltip} ${getLocalizedTaxonomyName(item, kind, locale)}`
                          }
                          className="rounded-lg border border-[#E2DDD0] p-1.5 text-[#58655E] hover:bg-[#F7F5EF]"
                        >
                          {item.is_archived ? (
                            <RotateCcw className="size-3.5 text-emerald-700" />
                          ) : (
                            <Archive className="size-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate(item)}
                          title={t.common.delete}
                          aria-label={`${t.common.delete} ${getLocalizedTaxonomyName(item, kind, locale)}`}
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
          aria-labelledby="taxonomy-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#ECE8DD] pb-3">
              <h3
                id="taxonomy-modal-title"
                className="text-lg font-bold text-[#123D32]"
              >
                {form.id ? `${t.common.edit} — ${meta.singular}` : `${mgr.addPrefix} ${meta.singular}`}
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
                  <span>{mgr.fieldCode}</span>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder={meta.codePlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm font-mono text-start text-[#202923]"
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

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldNameAr}</span>
                  <input
                    type="text"
                    required
                    value={form.name_ar}
                    onChange={(e) =>
                      setForm({ ...form, name_ar: e.target.value })
                    }
                    placeholder={meta.arPlaceholder}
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
                    placeholder={meta.frPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>

                <label className="sm:col-span-2 space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldNameEn}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.name_en}
                    onChange={(e) =>
                      setForm({ ...form, name_en: e.target.value })
                    }
                    placeholder={meta.enPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-start text-[#202923]"
                  />
                </label>
              </div>

              {kind === 'property_types' && (
                <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldLegacyLabels}</span>
                  <input
                    type="text"
                    value={form.legacy_labels_text}
                    onChange={(e) =>
                      setForm({ ...form, legacy_labels_text: e.target.value })
                    }
                    placeholder={mgr.fieldLegacyLabelsPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#202923]"
                  />
                </label>
              )}

              {kind === 'transaction_types' && (
                <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                  <span>{mgr.fieldLegacyTx}</span>
                  <select
                    value={form.legacy_code}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        legacy_code: e.target.value === 'rent' ? 'rent' : 'sale',
                      })
                    }
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#202923]"
                  >
                    <option value="sale">{mgr.legacySale}</option>
                    <option value="rent">{mgr.legacyRent}</option>
                  </select>
                </label>
              )}

              <div className="flex items-center gap-6 text-xs font-medium text-[#202923]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                  />
                  <span>{locMgr.activeInUi}</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_archived}
                    onChange={(e) =>
                      setForm({ ...form, is_archived: e.target.checked })
                    }
                  />
                  <span>{locMgr.archived}</span>
                </label>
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
                  {saving ? t.common.saving : mgr.saveTaxonomy}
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
          aria-labelledby="delete-taxonomy-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C2D26]/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-4">
            <h3
              id="delete-taxonomy-title"
              className="text-base font-bold text-[#123D32]"
            >
              {mgr.deleteTitle}
            </h3>
            <p className="text-xs leading-6 text-[#58655E]">
              {mgr.deleteBodyPrefix}{' '}
              <strong className="text-[#202923]">
                {getLocalizedTaxonomyName(deleteCandidate, kind, locale)}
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
