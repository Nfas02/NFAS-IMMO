import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import {
  buildDefaultCatalog,
  filterActiveCatalog,
} from './catalog-defaults'
import {
  assertPersistenceReady,
  createSupabaseAdminClient,
  createSupabaseServerClient,
  isBuildPhase,
} from './supabase-server'
import type {
  DynamicCatalogData,
  LocationNode,
  LocationType,
  Property,
  PropertyTypeOption,
  PropertyUsageOption,
  TransactionTypeOption,
} from './types'
import type { TaxonomyKind } from './validation'

const DATA_DIR = path.join(process.cwd(), 'data')
const STORE_PATH = path.join(DATA_DIR, 'nfas-store.json')

export class CatalogValidationError extends Error {
  readonly status = 400
  constructor(message: string) {
    super(message)
    this.name = 'CatalogValidationError'
  }
}

export class CatalogReferenceError extends Error {
  readonly status = 409
  constructor(message: string) {
    super(message)
    this.name = 'CatalogReferenceError'
  }
}

interface StoreCatalogSection {
  locations: LocationNode[]
  propertyTypes: PropertyTypeOption[]
  propertyUsages: PropertyUsageOption[]
  transactionTypes: TransactionTypeOption[]
}

interface RawLocalStore {
  properties?: Property[]
  catalog?: Partial<StoreCatalogSection>
  [key: string]: unknown
}

const nowIso = () => new Date().toISOString()

function hydrateStoreCatalog(store: RawLocalStore): StoreCatalogSection {
  const defaults = buildDefaultCatalog('local-demo')
  return {
    locations:
      Array.isArray(store.catalog?.locations) && store.catalog.locations.length > 0
        ? store.catalog.locations
        : defaults.locations,
    propertyTypes:
      Array.isArray(store.catalog?.propertyTypes) &&
      store.catalog.propertyTypes.length > 0
        ? store.catalog.propertyTypes
        : defaults.propertyTypes,
    propertyUsages:
      Array.isArray(store.catalog?.propertyUsages) &&
      store.catalog.propertyUsages.length > 0
        ? store.catalog.propertyUsages
        : defaults.propertyUsages,
    transactionTypes:
      Array.isArray(store.catalog?.transactionTypes) &&
      store.catalog.transactionTypes.length > 0
        ? store.catalog.transactionTypes
        : defaults.transactionTypes,
  }
}

async function readStoreRaw(): Promise<RawLocalStore> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8')
    return JSON.parse(raw) as RawLocalStore
  } catch {
    return {}
  }
}

async function writeStoreRaw(store: RawLocalStore): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true })
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2), 'utf8')
}

export function validateLocationParentRelationship(
  locationType: LocationType,
  parentId: string | null | undefined,
  allLocations: LocationNode[],
  selfId?: string,
): string | null {
  if (selfId && parentId && selfId === parentId) {
    return 'لا يمكن ربط الموقع الجغرافي بنفسه كمستوى أب.'
  }

  if (locationType === 'region') {
    if (parentId) {
      return 'الجهة (Region) هي أعلى مستوى جغرافي ولا تقبل أباً.'
    }
    return null
  }

  if (!parentId) {
    return 'يرجى اختيار المستوى الجغرافي الأب لهذا الموقع.'
  }

  const parent = allLocations.find((l) => l.id === parentId)
  if (!parent) {
    return 'المستوى الجغرافي الأب المحدد غير موجود.'
  }

  if (locationType === 'province_prefecture' && parent.location_type !== 'region') {
    return 'الإقليم أو العمالة يجب أن ينتمي إلى جهة (Region).'
  }
  if (
    locationType === 'city_commune' &&
    parent.location_type !== 'province_prefecture' &&
    parent.location_type !== 'region'
  ) {
    return 'المدينة أو الجماعة يجب أن تنتمي إلى إقليم/عمالة أو جهة.'
  }
  if (locationType === 'neighborhood' && parent.location_type !== 'city_commune') {
    return 'الحي أو المنطقة يجب أن ينتمي إلى مدينة/جماعة.'
  }

  return null
}

function mapSupabaseLocation(row: Record<string, unknown>): LocationNode {
  return {
    id: String(row.id),
    parent_id: row.parent_id ? String(row.parent_id) : null,
    location_type: row.location_type as LocationType,
    name_ar: String(row.name_ar ?? ''),
    name_fr: String(row.name_fr ?? ''),
    slug: String(row.slug ?? ''),
    code: String(row.code ?? ''),
    country_code: String(row.country_code ?? 'MA'),
    is_active: Boolean(row.is_active),
    is_archived: Boolean(row.is_archived),
    sort_order: Number(row.sort_order ?? 100),
    latitude:
      row.latitude !== null && row.latitude !== undefined
        ? Number(row.latitude)
        : null,
    longitude:
      row.longitude !== null && row.longitude !== undefined
        ? Number(row.longitude)
        : null,
    created_at: String(row.created_at ?? nowIso()),
    updated_at: String(row.updated_at ?? nowIso()),
  }
}

function mapSupabasePropertyType(row: Record<string, unknown>): PropertyTypeOption {
  return {
    id: String(row.id),
    code: String(row.code ?? ''),
    name_ar: String(row.name_ar ?? ''),
    name_fr: String(row.name_fr ?? ''),
    legacy_labels: Array.isArray(row.legacy_labels)
      ? row.legacy_labels.map(String)
      : [],
    is_active: Boolean(row.is_active),
    is_archived: Boolean(row.is_archived),
    sort_order: Number(row.sort_order ?? 100),
    created_at: String(row.created_at ?? nowIso()),
    updated_at: String(row.updated_at ?? nowIso()),
  }
}

function mapSupabasePropertyUsage(row: Record<string, unknown>): PropertyUsageOption {
  return {
    id: String(row.id),
    code: String(row.code ?? ''),
    name_ar: String(row.name_ar ?? ''),
    name_fr: String(row.name_fr ?? ''),
    is_active: Boolean(row.is_active),
    is_archived: Boolean(row.is_archived),
    sort_order: Number(row.sort_order ?? 100),
    created_at: String(row.created_at ?? nowIso()),
    updated_at: String(row.updated_at ?? nowIso()),
  }
}

function mapSupabaseTransactionType(
  row: Record<string, unknown>,
): TransactionTypeOption {
  return {
    id: String(row.id),
    code: String(row.code ?? ''),
    name_ar: String(row.name_ar ?? ''),
    name_fr: String(row.name_fr ?? ''),
    legacy_code: String(row.legacy_code ?? 'sale'),
    is_active: Boolean(row.is_active),
    is_archived: Boolean(row.is_archived),
    sort_order: Number(row.sort_order ?? 100),
    created_at: String(row.created_at ?? nowIso()),
    updated_at: String(row.updated_at ?? nowIso()),
  }
}

export async function getAdminCatalog(): Promise<DynamicCatalogData> {
  const mode = assertPersistenceReady()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) {
      throw new Error('تعذر تهيئة اتصال قاعدة البيانات لتحميل الكتالوجات.')
    }

    const [locRes, typesRes, usagesRes, txRes] = await Promise.all([
      client
        .from('locations')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('property_types')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('property_usages')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('transaction_types')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
    ])

    const anyError =
      locRes.error || typesRes.error || usagesRes.error || txRes.error
    if (anyError) {
      // If Phase 1 migration 003 has not been applied yet, surface a clear fallback during read only if undefined_table
      if (anyError.code === '42P01') {
        return buildDefaultCatalog('supabase')
      }
      throw new Error(`تعذر تحميل الكتالوجات من قاعدة البيانات: ${anyError.message}`)
    }

    return {
      locations: (locRes.data || []).map((r) =>
        mapSupabaseLocation(r as Record<string, unknown>),
      ),
      propertyTypes: (typesRes.data || []).map((r) =>
        mapSupabasePropertyType(r as Record<string, unknown>),
      ),
      propertyUsages: (usagesRes.data || []).map((r) =>
        mapSupabasePropertyUsage(r as Record<string, unknown>),
      ),
      transactionTypes: (txRes.data || []).map((r) =>
        mapSupabaseTransactionType(r as Record<string, unknown>),
      ),
      mode: 'supabase',
    }
  }

  if (isBuildPhase()) {
    return buildDefaultCatalog('local-demo')
  }

  const store = await readStoreRaw()
  const hydrated = hydrateStoreCatalog(store)
  return {
    ...hydrated,
    mode: 'local-demo',
  }
}

export async function getPublicCatalog(): Promise<DynamicCatalogData> {
  const mode = assertPersistenceReady()

  if (mode === 'supabase') {
    const client = await createSupabaseServerClient()
    if (!client) {
      throw new Error('تعذر تهيئة اتصال قاعدة البيانات لتحميل الكتالوجات.')
    }

    const [locRes, typesRes, usagesRes, txRes] = await Promise.all([
      client
        .from('locations')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('property_types')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('property_usages')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
      client
        .from('transaction_types')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('sort_order', { ascending: true })
        .order('name_ar', { ascending: true }),
    ])

    const anyError =
      locRes.error || typesRes.error || usagesRes.error || txRes.error
    if (anyError) {
      if (anyError.code === '42P01') {
        return filterActiveCatalog(buildDefaultCatalog('supabase'))
      }
      throw new Error(`تعذر تحميل الكتالوجات: ${anyError.message}`)
    }

    return {
      locations: (locRes.data || []).map((r) =>
        mapSupabaseLocation(r as Record<string, unknown>),
      ),
      propertyTypes: (typesRes.data || []).map((r) =>
        mapSupabasePropertyType(r as Record<string, unknown>),
      ),
      propertyUsages: (usagesRes.data || []).map((r) =>
        mapSupabasePropertyUsage(r as Record<string, unknown>),
      ),
      transactionTypes: (txRes.data || []).map((r) =>
        mapSupabaseTransactionType(r as Record<string, unknown>),
      ),
      mode: 'supabase',
    }
  }

  if (isBuildPhase()) {
    return filterActiveCatalog(buildDefaultCatalog('local-demo'))
  }

  const full = await getAdminCatalog()
  return filterActiveCatalog(full)
}

export async function createLocationAdmin(
  input: Partial<LocationNode>,
): Promise<LocationNode> {
  const mode = assertPersistenceReady()
  const catalog = await getAdminCatalog()
  const locType = input.location_type as LocationType
  const hierarchyError = validateLocationParentRelationship(
    locType,
    input.parent_id ?? null,
    catalog.locations,
  )
  if (hierarchyError) {
    throw new CatalogValidationError(hierarchyError)
  }

  const slug = input.slug || `loc-${Date.now().toString(36)}`
  if (catalog.locations.some((l) => l.slug === slug)) {
    throw new CatalogValidationError(
      'المعرف اللطيف (slug) مستخدم مسبقاً لموقع آخر.',
    )
  }

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data, error } = await client
      .from('locations')
      .insert({
        parent_id: input.parent_id ?? null,
        location_type: locType,
        name_ar: input.name_ar,
        name_fr: input.name_fr || '',
        slug,
        code: input.code || '',
        country_code: 'MA',
        is_active: input.is_active ?? true,
        is_archived: input.is_archived ?? false,
        sort_order: input.sort_order ?? 100,
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
      })
      .select('*')
      .single()

    if (error) {
      throw new CatalogValidationError(error.message)
    }
    return mapSupabaseLocation(data as Record<string, unknown>)
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const ts = nowIso()
  const created: LocationNode = {
    id: `loc-${crypto.randomUUID().slice(0, 8)}`,
    parent_id: input.parent_id ?? null,
    location_type: locType,
    name_ar: input.name_ar || '',
    name_fr: input.name_fr || '',
    slug,
    code: input.code || '',
    country_code: 'MA',
    is_active: input.is_active ?? true,
    is_archived: input.is_archived ?? false,
    sort_order: input.sort_order ?? 100,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    created_at: ts,
    updated_at: ts,
  }
  section.locations.push(created)
  store.catalog = section
  await writeStoreRaw(store)
  return created
}

export async function updateLocationAdmin(
  id: string,
  patch: Partial<LocationNode>,
): Promise<LocationNode | null> {
  const mode = assertPersistenceReady()
  const catalog = await getAdminCatalog()
  const existing = catalog.locations.find((l) => l.id === id)
  if (!existing) return null

  const nextType = patch.location_type ?? existing.location_type
  const nextParent =
    patch.parent_id !== undefined ? patch.parent_id : existing.parent_id
  const hierarchyError = validateLocationParentRelationship(
    nextType,
    nextParent,
    catalog.locations,
    id,
  )
  if (hierarchyError) {
    throw new CatalogValidationError(hierarchyError)
  }

  if (
    patch.slug &&
    catalog.locations.some((l) => l.id !== id && l.slug === patch.slug)
  ) {
    throw new CatalogValidationError(
      'المعرف اللطيف (slug) مستخدم مسبقاً لموقع آخر.',
    )
  }

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const updatePayload: Record<string, unknown> = { updated_at: nowIso() }
    if (patch.parent_id !== undefined) updatePayload.parent_id = patch.parent_id
    if (patch.location_type !== undefined)
      updatePayload.location_type = patch.location_type
    if (patch.name_ar !== undefined) updatePayload.name_ar = patch.name_ar
    if (patch.name_fr !== undefined) updatePayload.name_fr = patch.name_fr
    if (patch.slug !== undefined) updatePayload.slug = patch.slug
    if (patch.code !== undefined) updatePayload.code = patch.code
    if (patch.is_active !== undefined) updatePayload.is_active = patch.is_active
    if (patch.is_archived !== undefined)
      updatePayload.is_archived = patch.is_archived
    if (patch.sort_order !== undefined)
      updatePayload.sort_order = patch.sort_order
    if (patch.latitude !== undefined) updatePayload.latitude = patch.latitude
    if (patch.longitude !== undefined) updatePayload.longitude = patch.longitude

    const { data, error } = await client
      .from('locations')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .maybeSingle()

    if (error) {
      throw new CatalogValidationError(error.message)
    }
    return data ? mapSupabaseLocation(data as Record<string, unknown>) : null
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const idx = section.locations.findIndex((l) => l.id === id)
  if (idx === -1) return null
  section.locations[idx] = {
    ...section.locations[idx],
    ...patch,
    id,
    updated_at: nowIso(),
  }
  store.catalog = section
  await writeStoreRaw(store)
  return section.locations[idx]
}

export async function deleteLocationAdmin(id: string): Promise<boolean> {
  const mode = assertPersistenceReady()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const [{ count: childCount }, { count: propCount }] = await Promise.all([
      client
        .from('locations')
        .select('id', { count: 'exact', head: true })
        .eq('parent_id', id),
      client
        .from('properties')
        .select('id', { count: 'exact', head: true })
        .or(
          `location_id.eq.${id},region_id.eq.${id},province_id.eq.${id},city_id.eq.${id},neighborhood_id.eq.${id}`,
        ),
    ])

    if ((childCount ?? 0) > 0) {
      throw new CatalogReferenceError(
        'لا يمكن حذف هذا الموقع الجغرافي لأنه يحتوي على مواقع فرعية مرتبطة به. يمكنك تعطيله أو أرشفته بدلاً من ذلك.',
      )
    }
    if ((propCount ?? 0) > 0) {
      throw new CatalogReferenceError(
        'لا يمكن حذف هذا الموقع الجغرافي لأنه مرتبط بعقارات قائمة. يرجى تعطيله أو أرشفته للحفاظ على سلامة البيانات.',
      )
    }

    const { error } = await client.from('locations').delete().eq('id', id)
    if (error) {
      if (error.code === '23503' || error.code === 'P0001') {
        throw new CatalogReferenceError(
          'لا يمكن حذف موقع مستخدم في إعلانات أو ملفات قائمة. قم بتعطيله أو أرشفته.',
        )
      }
      throw new Error(error.message)
    }
    return true
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const target = section.locations.find((l) => l.id === id)
  if (!target) return false

  const hasChildren = section.locations.some((l) => l.parent_id === id)
  if (hasChildren) {
    throw new CatalogReferenceError(
      'لا يمكن حذف هذا الموقع الجغرافي لأنه يحتوي على مواقع فرعية مرتبطة به. يمكنك تعطيله أو أرشفته بدلاً من ذلك.',
    )
  }

  const properties = Array.isArray(store.properties) ? store.properties : []
  const referencedByProperty = properties.some(
    (p) =>
      p.location_id === id ||
      p.region_id === id ||
      p.province_id === id ||
      p.city_id === id ||
      p.neighborhood_id === id ||
      (target.location_type === 'city_commune' && p.city === target.name_ar) ||
      (target.location_type === 'neighborhood' && p.neighborhood === target.name_ar),
  )

  if (referencedByProperty) {
    throw new CatalogReferenceError(
      'لا يمكن حذف هذا الموقع الجغرافي لأنه مرتبط بعقارات قائمة. يرجى تعطيله أو أرشفته للحفاظ على سلامة البيانات.',
    )
  }

  section.locations = section.locations.filter((l) => l.id !== id)
  store.catalog = section
  await writeStoreRaw(store)
  return true
}

export async function createTaxonomyItemAdmin(
  kind: TaxonomyKind,
  input: {
    code: string
    name_ar: string
    name_fr?: string
    legacy_labels?: string[]
    legacy_code?: 'sale' | 'rent'
    is_active?: boolean
    is_archived?: boolean
    sort_order?: number
  },
): Promise<PropertyTypeOption | PropertyUsageOption | TransactionTypeOption> {
  const mode = assertPersistenceReady()
  const catalog = await getAdminCatalog()

  const existingList =
    kind === 'property_types'
      ? catalog.propertyTypes
      : kind === 'property_usages'
        ? catalog.propertyUsages
        : catalog.transactionTypes

  if (existingList.some((item) => item.code === input.code)) {
    throw new CatalogValidationError(
      `الرمز البرمجي "${input.code}" مستخدم مسبقاً في هذا التصنيف.`,
    )
  }

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const payload: Record<string, unknown> = {
      code: input.code,
      name_ar: input.name_ar,
      name_fr: input.name_fr || '',
      is_active: input.is_active ?? true,
      is_archived: input.is_archived ?? false,
      sort_order: input.sort_order ?? 100,
    }
    if (kind === 'property_types') {
      payload.legacy_labels = input.legacy_labels || []
    }
    if (kind === 'transaction_types') {
      payload.legacy_code = input.legacy_code === 'rent' ? 'rent' : 'sale'
    }

    const { data, error } = await client
      .from(kind)
      .insert(payload)
      .select('*')
      .single()

    if (error) {
      throw new CatalogValidationError(error.message)
    }

    if (kind === 'property_types') {
      return mapSupabasePropertyType(data as Record<string, unknown>)
    }
    if (kind === 'property_usages') {
      return mapSupabasePropertyUsage(data as Record<string, unknown>)
    }
    return mapSupabaseTransactionType(data as Record<string, unknown>)
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const ts = nowIso()

  if (kind === 'property_types') {
    const created: PropertyTypeOption = {
      id: `pt-${crypto.randomUUID().slice(0, 8)}`,
      code: input.code,
      name_ar: input.name_ar,
      name_fr: input.name_fr || '',
      legacy_labels: input.legacy_labels || [],
      is_active: input.is_active ?? true,
      is_archived: input.is_archived ?? false,
      sort_order: input.sort_order ?? 100,
      created_at: ts,
      updated_at: ts,
    }
    section.propertyTypes.push(created)
    store.catalog = section
    await writeStoreRaw(store)
    return created
  }

  if (kind === 'property_usages') {
    const created: PropertyUsageOption = {
      id: `pu-${crypto.randomUUID().slice(0, 8)}`,
      code: input.code,
      name_ar: input.name_ar,
      name_fr: input.name_fr || '',
      is_active: input.is_active ?? true,
      is_archived: input.is_archived ?? false,
      sort_order: input.sort_order ?? 100,
      created_at: ts,
      updated_at: ts,
    }
    section.propertyUsages.push(created)
    store.catalog = section
    await writeStoreRaw(store)
    return created
  }

  const created: TransactionTypeOption = {
    id: `tt-${crypto.randomUUID().slice(0, 8)}`,
    code: input.code,
    name_ar: input.name_ar,
    name_fr: input.name_fr || '',
    legacy_code: input.legacy_code === 'rent' ? 'rent' : 'sale',
    is_active: input.is_active ?? true,
    is_archived: input.is_archived ?? false,
    sort_order: input.sort_order ?? 100,
    created_at: ts,
    updated_at: ts,
  }
  section.transactionTypes.push(created)
  store.catalog = section
  await writeStoreRaw(store)
  return created
}

export async function updateTaxonomyItemAdmin(
  kind: TaxonomyKind,
  id: string,
  patch: {
    name_ar?: string
    name_fr?: string
    legacy_labels?: string[]
    legacy_code?: 'sale' | 'rent'
    is_active?: boolean
    is_archived?: boolean
    sort_order?: number
  },
): Promise<PropertyTypeOption | PropertyUsageOption | TransactionTypeOption | null> {
  const mode = assertPersistenceReady()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const updatePayload: Record<string, unknown> = { updated_at: nowIso() }
    if (patch.name_ar !== undefined) updatePayload.name_ar = patch.name_ar
    if (patch.name_fr !== undefined) updatePayload.name_fr = patch.name_fr
    if (patch.is_active !== undefined) updatePayload.is_active = patch.is_active
    if (patch.is_archived !== undefined)
      updatePayload.is_archived = patch.is_archived
    if (patch.sort_order !== undefined)
      updatePayload.sort_order = patch.sort_order
    if (kind === 'property_types' && patch.legacy_labels !== undefined) {
      updatePayload.legacy_labels = patch.legacy_labels
    }
    if (kind === 'transaction_types' && patch.legacy_code !== undefined) {
      updatePayload.legacy_code = patch.legacy_code
    }

    const { data, error } = await client
      .from(kind)
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .maybeSingle()

    if (error) {
      throw new CatalogValidationError(error.message)
    }
    if (!data) return null
    if (kind === 'property_types') {
      return mapSupabasePropertyType(data as Record<string, unknown>)
    }
    if (kind === 'property_usages') {
      return mapSupabasePropertyUsage(data as Record<string, unknown>)
    }
    return mapSupabaseTransactionType(data as Record<string, unknown>)
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const ts = nowIso()

  if (kind === 'property_types') {
    const idx = section.propertyTypes.findIndex((i) => i.id === id)
    if (idx === -1) return null
    section.propertyTypes[idx] = {
      ...section.propertyTypes[idx],
      ...patch,
      id,
      updated_at: ts,
    }
    store.catalog = section
    await writeStoreRaw(store)
    return section.propertyTypes[idx]
  }

  if (kind === 'property_usages') {
    const idx = section.propertyUsages.findIndex((i) => i.id === id)
    if (idx === -1) return null
    section.propertyUsages[idx] = {
      ...section.propertyUsages[idx],
      ...patch,
      id,
      updated_at: ts,
    }
    store.catalog = section
    await writeStoreRaw(store)
    return section.propertyUsages[idx]
  }

  const idx = section.transactionTypes.findIndex((i) => i.id === id)
  if (idx === -1) return null
  section.transactionTypes[idx] = {
    ...section.transactionTypes[idx],
    ...patch,
    id,
    updated_at: ts,
  }
  store.catalog = section
  await writeStoreRaw(store)
  return section.transactionTypes[idx]
}

export async function deleteTaxonomyItemAdmin(
  kind: TaxonomyKind,
  id: string,
): Promise<boolean> {
  const mode = assertPersistenceReady()

  if (mode === 'supabase') {
    const client =
      createSupabaseAdminClient() || (await createSupabaseServerClient())
    if (!client) throw new Error('تعذر الاتصال بقاعدة البيانات.')

    const { data: target } = await client
      .from(kind)
      .select('id, code, name_ar')
      .eq('id', id)
      .maybeSingle()

    if (!target) return false

    const refColumn =
      kind === 'property_types'
        ? 'property_type_code'
        : kind === 'property_usages'
          ? 'property_usage_code'
          : 'transaction_type_code'

    const { count } = await client
      .from('properties')
      .select('id', { count: 'exact', head: true })
      .eq(refColumn, target.code)

    if ((count ?? 0) > 0) {
      throw new CatalogReferenceError(
        'لا يمكن حذف هذا التصنيف لأنه مرتبط بعقارات موجودة. يمكنك تعطيله أو أرشفته للحفاظ على البيانات التاريخية.',
      )
    }

    const { error } = await client.from(kind).delete().eq('id', id)
    if (error) {
      if (error.code === '23503' || error.code === 'P0001') {
        throw new CatalogReferenceError(
          'لا يمكن حذف هذا التصنيف لأنه مستخدم في عقارات قائمة. قم بتعطيله أو أرشفته بدلاً من ذلك.',
        )
      }
      throw new Error(error.message)
    }
    return true
  }

  const store = await readStoreRaw()
  const section = hydrateStoreCatalog(store)
  const properties = Array.isArray(store.properties) ? store.properties : []

  if (kind === 'property_types') {
    const target = section.propertyTypes.find((t) => t.id === id)
    if (!target) return false
    const inUse = properties.some(
      (p) =>
        p.property_type_code === target.code ||
        p.property_type === target.name_ar ||
        target.legacy_labels.includes(p.property_type),
    )
    if (inUse) {
      throw new CatalogReferenceError(
        'لا يمكن حذف نوع العقار هذا لأنه مستخدم في عقارات قائمة. قم بتعطيله أو أرشفته بدلاً من ذلك.',
      )
    }
    section.propertyTypes = section.propertyTypes.filter((t) => t.id !== id)
    store.catalog = section
    await writeStoreRaw(store)
    return true
  }

  if (kind === 'property_usages') {
    const target = section.propertyUsages.find((u) => u.id === id)
    if (!target) return false
    const inUse = properties.some((p) => p.property_usage_code === target.code)
    if (inUse) {
      throw new CatalogReferenceError(
        'لا يمكن حذف هذا الاستعمال لأنه مستخدم في عقارات قائمة. قم بتعطيله أو أرشفته بدلاً من ذلك.',
      )
    }
    section.propertyUsages = section.propertyUsages.filter((u) => u.id !== id)
    store.catalog = section
    await writeStoreRaw(store)
    return true
  }

  const target = section.transactionTypes.find((tx) => tx.id === id)
  if (!target) return false
  const inUse = properties.some(
    (p) =>
      p.transaction_type_code === target.code ||
      (!p.transaction_type_code && p.transaction_type === target.legacy_code),
  )
  if (inUse) {
    throw new CatalogReferenceError(
      'لا يمكن حذف نوع المعاملة هذا لأنه مستخدم في عقارات قائمة. قم بتعطيله أو أرشفته بدلاً من ذلك.',
    )
  }
  section.transactionTypes = section.transactionTypes.filter((tx) => tx.id !== id)
  store.catalog = section
  await writeStoreRaw(store)
  return true
}
