import type {
  AccountStatus,
  AgentVerificationStatus,
  LocationVisibility,
  Property,
  PropertyRevision,
  PropertyStatus,
  PublicRegistrableRole,
  UserRole,
} from './types'

export const PUBLIC_REGISTRABLE_ROLES: readonly PublicRegistrableRole[] = [
  'client',
  'owner',
  'agent',
] as const

export const ALL_USER_ROLES: readonly UserRole[] = [
  'client',
  'owner',
  'agent',
  'admin',
  'super_admin',
] as const

export const ADMIN_ROLES: readonly UserRole[] = ['admin', 'super_admin'] as const

export const PUBLISHER_ROLES: readonly UserRole[] = [
  'owner',
  'agent',
  'admin',
  'super_admin',
] as const

export const LISTING_EXPIRY_DAYS = 90

export interface AuthActor {
  id: string
  role: UserRole
  account_status: AccountStatus
}

export function isAccountActive(status: AccountStatus | string | undefined): boolean {
  return status === 'active'
}

export function isAdminRole(role: UserRole | string | undefined): boolean {
  return role === 'admin' || role === 'super_admin'
}

export function isSuperAdminRole(role: UserRole | string | undefined): boolean {
  return role === 'super_admin'
}

export function isPublisherRole(role: UserRole | string | undefined): boolean {
  return (
    role === 'owner' ||
    role === 'agent' ||
    role === 'admin' ||
    role === 'super_admin'
  )
}

/**
 * Public registration may ONLY create client, owner, or agent accounts.
 * Admin and super_admin are strictly forbidden through public signup.
 */
export function isPublicRegistrableRole(
  role: string | undefined | null,
): role is PublicRegistrableRole {
  return role === 'client' || role === 'owner' || role === 'agent'
}

export function resolveSafeSignupRole(
  requestedRole: string | undefined | null,
): PublicRegistrableRole {
  const normalized = (requestedRole || '').trim().toLowerCase()
  if (isPublicRegistrableRole(normalized)) {
    return normalized
  }
  return 'client'
}

export function canAccessAdmin(actor: AuthActor | null | undefined): boolean {
  if (!actor) return false
  return isAccountActive(actor.account_status) && isAdminRole(actor.role)
}

export function canModerateProperty(actor: AuthActor | null | undefined): boolean {
  return canAccessAdmin(actor)
}

export function canVerifyAgent(actor: AuthActor | null | undefined): boolean {
  return canAccessAdmin(actor)
}

export function canReceiveVerifiedAgentBadge(
  verificationStatus: AgentVerificationStatus | string | undefined,
  accountStatus: AccountStatus | string = 'active',
): boolean {
  return verificationStatus === 'verified' && accountStatus === 'active'
}

/**
 * Role changes require server-side administration.
 * - Users can NEVER change their own role.
 * - Suspended/banned accounts can NEVER change roles.
 * - Only super_admin may grant or revoke admin/super_admin roles.
 */
export function canChangeUserRole(
  actor: AuthActor | null | undefined,
  targetUserId: string,
  currentTargetRole: UserRole,
  nextRole: UserRole,
): { allowed: boolean; reason?: string } {
  if (!actor || !isAccountActive(actor.account_status)) {
    return { allowed: false, reason: 'الحساب غير نشط أو غير مصرح له.' }
  }
  if (!isAdminRole(actor.role)) {
    return {
      allowed: false,
      reason: 'لا يمكن للمستخدم تغيير دوره أو أدوار المستخدمين الآخرين.',
    }
  }
  if (actor.id === targetUserId) {
    return {
      allowed: false,
      reason: 'لا يمكن للمسؤول تعديل دوره الشخصي مباشرة.',
    }
  }
  if (
    (isAdminRole(currentTargetRole) || isAdminRole(nextRole)) &&
    !isSuperAdminRole(actor.role)
  ) {
    return {
      allowed: false,
      reason: 'تعيين أو تعديل الصلاحيات الإدارية حصري للمسؤول الأعلى (super_admin).',
    }
  }
  return { allowed: true }
}

export function canPublisherEditProperty(
  actor: AuthActor | null | undefined,
  property: Pick<Property, 'owner_id' | 'status'>,
): boolean {
  if (!actor || !isAccountActive(actor.account_status)) return false
  if (isAdminRole(actor.role)) return true
  if (!isPublisherRole(actor.role)) return false
  return Boolean(property.owner_id && property.owner_id === actor.id)
}

/**
 * Ordinary publishers can NEVER publish a property directly by changing status.
 */
export function canTransitionPropertyStatus(
  actor: AuthActor | null | undefined,
  property: Pick<Property, 'owner_id' | 'status'>,
  nextStatus: PropertyStatus,
): { allowed: boolean; reason?: string } {
  if (!actor || !isAccountActive(actor.account_status)) {
    return { allowed: false, reason: 'الحساب غير نشط.' }
  }
  if (isAdminRole(actor.role)) {
    return { allowed: true }
  }
  if (!canPublisherEditProperty(actor, property)) {
    return { allowed: false, reason: 'لا تملك صلاحية تعديل هذا العقار.' }
  }
  if (
    nextStatus === 'published' ||
    nextStatus === 'under_review' ||
    nextStatus === 'changes_requested' ||
    nextStatus === 'rejected' ||
    nextStatus === 'expired'
  ) {
    return {
      allowed: false,
      reason: 'نشر العقارات أو تغيير حالة المراجعة حصري لإدارة المنصة.',
    }
  }
  if (property.status === 'published') {
    if (
      nextStatus === 'sold' ||
      nextStatus === 'rented' ||
      nextStatus === 'unavailable' ||
      nextStatus === 'archived'
    ) {
      return { allowed: true }
    }
    return {
      allowed: false,
      reason: 'العقار المنشور لا يمكن تعديل حالته مباشرة؛ أرسل تعديلاً للمراجعة.',
    }
  }
  if (nextStatus === 'draft' || nextStatus === 'pending_review' || nextStatus === 'archived') {
    return { allowed: true }
  }
  return { allowed: false, reason: 'انتقال حالة العقار غير مسموح به.' }
}

/**
 * Business rule: When a non-admin publisher edits an already-published property,
 * the last approved version MUST stay publicly visible until an admin approves the revision.
 */
export function mustCreateRevisionForEdit(
  actor: AuthActor | null | undefined,
  property: Pick<Property, 'status'>,
): boolean {
  if (!actor) return true
  if (isAdminRole(actor.role)) return false
  return property.status === 'published'
}

/**
 * Pure simulation/helper enforcing that creating an unapproved revision
 * leaves the published property completely untouched until an active admin approves it.
 */
export function createPendingPropertyRevision(
  actor: AuthActor,
  property: Property,
  proposedChanges: Partial<Property>,
): { property: Property; revision: PropertyRevision } {
  if (!canPublisherEditProperty(actor, property)) {
    throw new Error('غير مصرح لك بتقديم تعديل على هذا العقار.')
  }
  const now = new Date().toISOString()
  // Strip admin-only / immutable fields from publisher revision payloads
  const safePayload: Partial<Property> = { ...proposedChanges }
  delete safePayload.id
  delete safePayload.owner_id
  delete safePayload.status
  delete safePayload.featured
  delete safePayload.verified
  delete safePayload.is_demo
  delete safePayload.published_at
  delete safePayload.expires_at
  delete safePayload.last_approved_at
  delete safePayload.last_approved_by

  const revision: PropertyRevision = {
    id: `rev-${Date.now()}`,
    property_id: property.id,
    submitted_by: actor.id,
    revision_payload: safePayload,
    review_status: 'pending_review',
    reviewer_id: null,
    reviewed_at: null,
    reason: '',
    created_at: now,
    updated_at: now,
  }

  // Return original published property unchanged alongside the pending revision
  return { property, revision }
}

export function applyApprovedRevision(
  actor: AuthActor,
  publishedProperty: Property,
  revision: PropertyRevision,
  reason = '',
): { property: Property; revision: PropertyRevision } {
  if (!canModerateProperty(actor)) {
    throw new Error('الموافقة على تعديلات العقارات حصرية لإدارة المنصة.')
  }
  if (revision.property_id !== publishedProperty.id) {
    throw new Error('التعديل لا يطابق العقار المحدد.')
  }
  if (
    revision.review_status !== 'pending_review' &&
    revision.review_status !== 'under_review'
  ) {
    throw new Error('هذا التعديل ليس في انتظار المراجعة.')
  }

  const now = new Date().toISOString()
  const updatedProperty: Property = {
    ...publishedProperty,
    ...revision.revision_payload,
    id: publishedProperty.id,
    owner_id: publishedProperty.owner_id,
    status: publishedProperty.status,
    last_approved_at: now,
    last_approved_by: actor.id,
    updated_at: now,
  }

  const approvedRevision: PropertyRevision = {
    ...revision,
    review_status: 'approved',
    reviewer_id: actor.id,
    reviewed_at: now,
    reason,
    updated_at: now,
  }

  return { property: updatedProperty, revision: approvedRevision }
}

export function computeListingExpiryIso(
  publishedAtIso: string = new Date().toISOString(),
  days = LISTING_EXPIRY_DAYS,
): string {
  const base = new Date(publishedAtIso)
  const ms = Number.isNaN(base.getTime()) ? Date.now() : base.getTime()
  return new Date(ms + days * 24 * 60 * 60 * 1000).toISOString()
}

export function isListingExpired(
  property: Pick<Property, 'status' | 'expires_at'>,
  nowMs = Date.now(),
): boolean {
  if (property.status === 'expired') return true
  if (property.status !== 'published' || !property.expires_at) return false
  const exp = new Date(property.expires_at).getTime()
  return Number.isFinite(exp) && exp <= nowMs
}

/**
 * Protects private property coordinates and street addresses on public responses
 * according to the property's `location_visibility` setting:
 * - `exact`: exposes saved coordinates and address.
 * - `approximate`: coarsens coordinates (~500m grid) and hides exact street address.
 * - `city_only`: removes coordinates and street address completely from public output.
 */
export function maskPublicPropertyLocation(property: Property): Property {
  const visibility: LocationVisibility = property.location_visibility || 'exact'
  if (visibility === 'exact') {
    return property
  }

  if (visibility === 'city_only') {
    return {
      ...property,
      address: '',
      latitude: null,
      longitude: null,
    }
  }

  // 'approximate': snap coordinates to ~0.005 degree (~500m) and hide detailed street address
  const approxLat =
    property.latitude !== null ? Number((Math.round(property.latitude * 200) / 200).toFixed(4)) : null
  const approxLng =
    property.longitude !== null ? Number((Math.round(property.longitude * 200) / 200).toFixed(4)) : null

  return {
    ...property,
    address: property.neighborhood
      ? `${property.neighborhood}، ${property.city}`
      : property.city,
    latitude: approxLat,
    longitude: approxLng,
  }
}
