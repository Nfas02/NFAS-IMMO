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
import type {
  PropertyTypeOption,
  PropertyUsageOption,
  TransactionTypeOption,
} from '@/lib/types'
import type { TaxonomyKind } from '@/lib/validation'

const KIND_META: Record<
  TaxonomyKind,
  { label: string; singular: string; codePlaceholder: string; arPlaceholder: string; frPlaceholder: string }
> = {
  property_types: {
    label: 'أنواع العقارات',
    singular: 'نوع عقار',
    codePlaceholder: 'penthouse',
    arPlaceholder: 'بنتهاوس',
    frPlaceholder: 'Penthouse',
  },
  property_usages: {
    label: 'استعمالات العقار',
    singular: 'استعمال عقار',
    codePlaceholder: 'medical',
    arPlaceholder: 'طبي / عيادة',
    frPlaceholder: 'Médical',
  },
  transaction_types: {
    label: 'أنواع المعاملات',
    singular: 'نوع معاملة',
    codePlaceholder: 'vacation_rent',
    arPlaceholder: 'للكراء السياحي',
    frPlaceholder: 'Location vacances',
  },
}

interface TaxonomyFormState {
  id?: string
  code: string
  name_ar: string
  name_fr: string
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
      const res = await fetch('/api/admin/taxonomy', { cache: 'no-store' })
      const data = (await res.json()) as {
        propertyTypes?: PropertyTypeOption[]
        propertyUsages?: PropertyUsageOption[]
        transactionTypes?: TransactionTypeOption[]
        error?: string
      }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر تحميل تصنيفات العقارات.',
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
        text: 'تعذر الاتصال بالخادم لتحميل التصنيفات.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetch('/api/admin/taxonomy', { cache: 'no-store' })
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
            text: data.error || 'تعذر تحميل تصنيفات العقارات.',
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
            text: 'تعذر الاتصال بالخادم لتحميل التصنيفات.',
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
  }, [])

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
        const hay = `${item.name_ar} ${item.name_fr} ${item.code}`.toLowerCase()
        return hay.includes(q)
      })
      .sort(
        (a, b) =>
          a.sort_order - b.sort_order ||
          a.name_ar.localeCompare(b.name_ar, 'ar'),
      )
  }, [kind, propertyTypes, propertyUsages, transactionTypes, search])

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
      legacy_labels_text:
        'legacy_labels' in item ? item.legacy_labels.join('، ') : '',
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFormError(data.error || 'تعذر حفظ التصنيف.')
        return
      }
      setFormOpen(false)
      setFeedback({
        type: 'success',
        text: data.message || 'تم حفظ التصنيف بنجاح.',
      })
      await loadTaxonomy()
      await onCatalogMutated()
    } catch {
      setFormError('تعذر الاتصال بالخادم.')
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, id: item.id, ...patch }),
      })
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر تحديث حالة التصنيف.',
        })
        return
      }
      setFeedback({
        type: 'success',
        text: data.message || 'تم تحديث التصنيف بنجاح.',
      })
      await loadTaxonomy()
      await onCatalogMutated()
    } catch {
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' })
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
        { method: 'DELETE' },
      )
      const data = (await res.json()) as { error?: string; message?: string }
      if (!res.ok) {
        setFeedback({
          type: 'error',
          text: data.error || 'تعذر حذف التصنيف.',
        })
        setDeleteCandidate(null)
        return
      }
      setDeleteCandidate(null)
      setFeedback({
        type: 'success',
        text: data.message || 'تم حذف التصنيف بنجاح.',
      })
      await loadTaxonomy()
      await onCatalogMutated()
    } catch {
      setFeedback({ type: 'error', text: 'تعذر الاتصال بالخادم.' })
    } finally {
      setDeleting(false)
    }
  }

  const meta = KIND_META[kind]

  return (
    <section className="space-y-5" aria-label="إدارة التصنيفات وأنواع العقارات">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-white border border-[#E2DDD0] p-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#123D32]">
            إدارة التصنيفات وأنواع العقارات
          </h2>
          <p className="text-xs text-[#58655E]">
            تحكّم ديناميكياً في أنواع العقارات، استعمالات العقار، وأنواع المعاملات. تظهر أي عناصر نشطة مباشرة في فلاتر البحث والخريطة ونماذج الإعلانات.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#C6A052] px-5 py-2.5 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] shrink-0"
        >
          <Plus className="size-4" />
          <span>إضافة {meta.singular}</span>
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
                <span>{KIND_META[k].label}</span>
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
          <Search className="size-3.5 text-[#58655E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في التصنيفات..."
            aria-label="بحث في التصنيفات"
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] pr-9 pl-3 py-2 text-xs text-[#202923] outline-none focus:border-[#123D32]"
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
            aria-label="إغلاق التنبيه"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-[#E2DDD0] overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#58655E]">
            <Loader2 className="size-4 animate-spin text-[#C6A052]" />
            <span>جاري تحميل التصنيفات...</span>
          </div>
        ) : currentItems.length === 0 ? (
          <div className="p-10 text-center space-y-2 text-xs text-[#58655E]">
            <Tags className="size-6 mx-auto text-[#C6A052]" />
            <p>لا توجد عناصر مطابقة للبحث الحالي.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD0] bg-[#F7F5EF] text-xs text-[#58655E]">
                  <th className="py-3 px-4">الاسم بالعربية</th>
                  <th className="py-3 px-4">الاسم بالفرنسية</th>
                  <th className="py-3 px-4">الرمز البرمجي</th>
                  {kind === 'property_types' && (
                    <th className="py-3 px-4">التوافق مع التسميات السابقة</th>
                  )}
                  {kind === 'transaction_types' && (
                    <th className="py-3 px-4">المعاملة الأساسية</th>
                  )}
                  <th className="py-3 px-3">الترتيب</th>
                  <th className="py-3 px-4">الحالة</th>
                  <th className="py-3 px-4 text-left">إجراءات</th>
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
                    <td className="py-3 px-4 text-xs font-mono text-[#202923]" dir="ltr">
                      {item.code}
                    </td>
                    {kind === 'property_types' && (
                      <td className="py-3 px-4 text-xs text-[#58655E]">
                        {'legacy_labels' in item && item.legacy_labels.length > 0
                          ? item.legacy_labels.join('، ')
                          : '—'}
                      </td>
                    )}
                    {kind === 'transaction_types' && (
                      <td className="py-3 px-4 text-xs text-[#58655E]">
                        {'legacy_code' in item && item.legacy_code === 'rent'
                          ? 'كراء (rent)'
                          : 'بيع (sale)'}
                      </td>
                    )}
                    <td className="py-3 px-3 tabular-nums text-xs text-[#58655E]">
                      {item.sort_order}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.is_archived ? (
                        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">
                          مؤرشف
                        </span>
                      ) : item.is_active ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                          نشط
                        </span>
                      ) : (
                        <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          مخفي
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="تعديل"
                          aria-label={`تعديل ${item.name_ar}`}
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
                          title={item.is_active ? 'إخفاء' : 'تفعيل'}
                          aria-label={
                            item.is_active
                              ? `إخفاء ${item.name_ar}`
                              : `تفعيل ${item.name_ar}`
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
                          title={item.is_archived ? 'استعادة' : 'أرشفة'}
                          aria-label={
                            item.is_archived
                              ? `استعادة ${item.name_ar}`
                              : `أرشفة ${item.name_ar}`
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
                          title="حذف"
                          aria-label={`حذف ${item.name_ar}`}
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
                {form.id ? `تعديل ${meta.singular}` : `إضافة ${meta.singular}`}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="إغلاق"
                className="rounded-lg p-1.5 text-[#58655E] hover:text-[#202923]"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>الرمز البرمجي (Code) *</span>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    placeholder={meta.codePlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm font-mono text-right text-[#202923]"
                  />
                </label>

                <label className="space-y-1 text-xs font-medium text-[#58655E]">
                  <span>ترتيب العرض</span>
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
                  <span>الاسم بالعربية *</span>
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
                  <span>الاسم بالفرنسية (اختياري)</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.name_fr}
                    onChange={(e) =>
                      setForm({ ...form, name_fr: e.target.value })
                    }
                    placeholder={meta.frPlaceholder}
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-right text-[#202923]"
                  />
                </label>
              </div>

              {kind === 'property_types' && (
                <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                  <span>تسميات قديمة متوافقة (اختياري، مفصولة بفاصلة)</span>
                  <input
                    type="text"
                    value={form.legacy_labels_text}
                    onChange={(e) =>
                      setForm({ ...form, legacy_labels_text: e.target.value })
                    }
                    placeholder="مثال: بنتهاوس، شقة سطح"
                    className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-sm text-[#202923]"
                  />
                </label>
              )}

              {kind === 'transaction_types' && (
                <label className="block space-y-1 text-xs font-medium text-[#58655E]">
                  <span>المعاملة الأساسية المتوافقة</span>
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
                    <option value="sale">بيع (sale)</option>
                    <option value="rent">كراء (rent)</option>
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
                  <span>نشط في الواجهة</span>
                </label>

                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.is_archived}
                    onChange={(e) =>
                      setForm({ ...form, is_archived: e.target.checked })
                    }
                  />
                  <span>مؤرشف</span>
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
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ التصنيف'}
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
              تأكيد حذف التصنيف
            </h3>
            <p className="text-xs leading-6 text-[#58655E]">
              هل أنت متأكد من حذف{' '}
              <strong className="text-[#202923]">
                {deleteCandidate.name_ar}
              </strong>
              ؟ إذا كان هذا التصنيف مستخدماً في إعلانات قائمة، سيُمنع الحذف تلقائياً ويمكنك أرشفته لإخفائه عن الإعلانات الجديدة مع الحفاظ على الإعلانات الحالية.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteCandidate(null)}
                className="rounded-xl border border-[#E2DDD0] px-4 py-2 text-xs font-medium text-[#58655E]"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="rounded-xl bg-red-700 px-5 py-2 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deleting ? 'جاري الحذف...' : 'حذف نهائياً'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
