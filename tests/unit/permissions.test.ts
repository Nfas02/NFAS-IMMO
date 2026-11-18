import { describe, expect, it } from 'vitest'
import {
  applyApprovedRevision,
  canAccessAdmin,
  canChangeUserRole,
  canModerateProperty,
  canPublisherEditProperty,
  canReceiveVerifiedAgentBadge,
  canTransitionPropertyStatus,
  canVerifyAgent,
  computeListingExpiryIso,
  createPendingPropertyRevision,
  isListingExpired,
  isPublicRegistrableRole,
  maskPublicPropertyLocation,
  mustCreateRevisionForEdit,
  resolveSafeSignupRole,
  type AuthActor,
} from '@/lib/permissions'
import type { Property } from '@/lib/types'

const SAMPLE_PUBLISHED_PROPERTY: Property = {
  id: 'prop-test-1',
  slug: 'villa-benslimane-test',
  title: 'فيلا فاخرة في بنسليمان',
  description: 'فيلا بحديقة ومسبح خاص',
  property_type: 'فيلا',
  property_type_code: 'villa',
  property_usage_code: 'residential',
  transaction_type: 'sale',
  transaction_type_code: 'sale',
  price: 2_800_000,
  currency: 'MAD',
  city: 'بنسليمان',
  neighborhood: 'طريق الغابة',
  address: 'شارع الحسن الثاني رقم 14، بنسليمان',
  location_visibility: 'exact',
  surface_area: 420,
  bedrooms: 4,
  bathrooms: 3,
  features: ['مسبح'],
  amenities: ['مدارس'],
  images: ['/images/villa-benslimane.jpg'],
  latitude: 33.616789,
  longitude: -7.116712,
  status: 'published',
  owner_id: 'user-owner-1',
  publisher_role: 'owner',
  is_demo: false,
  featured: false,
  verified: true,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
}

describe('lib/permissions — public signup & role escalation guards', () => {
  it('permits only client, owner, and agent roles on public registration', () => {
    expect(isPublicRegistrableRole('client')).toBe(true)
    expect(isPublicRegistrableRole('owner')).toBe(true)
    expect(isPublicRegistrableRole('agent')).toBe(true)
    expect(isPublicRegistrableRole('admin')).toBe(false)
    expect(isPublicRegistrableRole('super_admin')).toBe(false)
    expect(isPublicRegistrableRole('')).toBe(false)
    expect(isPublicRegistrableRole(null)).toBe(false)
  })

  it('downgrades any privileged or invalid signup role to client', () => {
    expect(resolveSafeSignupRole('owner')).toBe('owner')
    expect(resolveSafeSignupRole('agent')).toBe('agent')
    expect(resolveSafeSignupRole('admin')).toBe('client')
    expect(resolveSafeSignupRole('super_admin')).toBe('client')
    expect(resolveSafeSignupRole('unknown')).toBe('client')
  })

  it('prevents non-admins, self-modification, suspended admins, and non-super-admins from escalating roles', () => {
    const owner: AuthActor = { id: 'u1', role: 'owner', account_status: 'active' }
    const admin: AuthActor = { id: 'u2', role: 'admin', account_status: 'active' }
    const suspendedAdmin: AuthActor = {
      id: 'u3',
      role: 'super_admin',
      account_status: 'suspended',
    }
    const superAdmin: AuthActor = {
      id: 'u4',
      role: 'super_admin',
      account_status: 'active',
    }

    // Ordinary users cannot change anyone's role
    expect(canChangeUserRole(owner, 'u1', 'owner', 'admin').allowed).toBe(false)
    expect(canChangeUserRole(owner, 'u5', 'client', 'owner').allowed).toBe(false)

    // Suspended or banned admins cannot perform role changes
    expect(
      canChangeUserRole(suspendedAdmin, 'u5', 'client', 'admin').allowed,
    ).toBe(false)

    // Admins cannot modify their own role
    expect(canChangeUserRole(admin, 'u2', 'admin', 'super_admin').allowed).toBe(
      false,
    )

    // Regular admins cannot assign or revoke admin/super_admin
    expect(canChangeUserRole(admin, 'u5', 'owner', 'admin').allowed).toBe(false)
    expect(canChangeUserRole(admin, 'u6', 'admin', 'client').allowed).toBe(false)
    // Regular admin can change non-admin user between client/owner/agent
    expect(canChangeUserRole(admin, 'u5', 'client', 'agent').allowed).toBe(true)

    // Only active super_admin can grant/revoke admin roles (for other users)
    expect(canChangeUserRole(superAdmin, 'u5', 'owner', 'admin').allowed).toBe(
      true,
    )
    expect(canChangeUserRole(superAdmin, 'u2', 'admin', 'client').allowed).toBe(
      true,
    )
    expect(
      canChangeUserRole(superAdmin, 'u4', 'super_admin', 'client').allowed,
    ).toBe(false)
  })

  it('enforces active account status for admin access and verified agent badges', () => {
    expect(
      canAccessAdmin({ id: 'a1', role: 'admin', account_status: 'active' }),
    ).toBe(true)
    expect(
      canAccessAdmin({ id: 'a2', role: 'admin', account_status: 'suspended' }),
    ).toBe(false)
    expect(
      canAccessAdmin({ id: 'a3', role: 'super_admin', account_status: 'banned' }),
    ).toBe(false)
    expect(
      canModerateProperty({ id: 'a4', role: 'agent', account_status: 'active' }),
    ).toBe(false)
    expect(
      canVerifyAgent({ id: 'a5', role: 'owner', account_status: 'active' }),
    ).toBe(false)

    expect(canReceiveVerifiedAgentBadge('verified', 'active')).toBe(true)
    expect(canReceiveVerifiedAgentBadge('verified', 'suspended')).toBe(false)
    expect(canReceiveVerifiedAgentBadge('pending', 'active')).toBe(false)
    expect(canReceiveVerifiedAgentBadge('unverified', 'active')).toBe(false)
    expect(canReceiveVerifiedAgentBadge('rejected', 'active')).toBe(false)
  })
})

describe('lib/permissions — property status & non-destructive revisions', () => {
  const owner: AuthActor = {
    id: 'user-owner-1',
    role: 'owner',
    account_status: 'active',
  }
  const otherOwner: AuthActor = {
    id: 'user-owner-2',
    role: 'owner',
    account_status: 'active',
  }
  const admin: AuthActor = {
    id: 'admin-1',
    role: 'admin',
    account_status: 'active',
  }

  it('prevents publishers from self-publishing or editing other users listings', () => {
    const draft = { ...SAMPLE_PUBLISHED_PROPERTY, status: 'draft' as const }

    expect(canPublisherEditProperty(owner, draft)).toBe(true)
    expect(canPublisherEditProperty(otherOwner, draft)).toBe(false)

    // Cannot self-publish directly
    expect(canTransitionPropertyStatus(owner, draft, 'published').allowed).toBe(
      false,
    )
    expect(canTransitionPropertyStatus(owner, draft, 'rejected').allowed).toBe(
      false,
    )
    // Can submit draft for moderation
    expect(
      canTransitionPropertyStatus(owner, draft, 'pending_review').allowed,
    ).toBe(true)

    // On a published property, owner can mark sold/rented/unavailable/archived
    expect(
      canTransitionPropertyStatus(owner, SAMPLE_PUBLISHED_PROPERTY, 'sold')
        .allowed,
    ).toBe(true)
    expect(
      canTransitionPropertyStatus(owner, SAMPLE_PUBLISHED_PROPERTY, 'draft')
        .allowed,
    ).toBe(false)

    // Admin can transition to published
    expect(canTransitionPropertyStatus(admin, draft, 'published').allowed).toBe(
      true,
    )
  })

  it('keeps published listing intact until an active admin approves the pending revision', () => {
    expect(mustCreateRevisionForEdit(owner, SAMPLE_PUBLISHED_PROPERTY)).toBe(true)
    expect(mustCreateRevisionForEdit(admin, SAMPLE_PUBLISHED_PROPERTY)).toBe(
      false,
    )

    const { property: untouched, revision } = createPendingPropertyRevision(
      owner,
      SAMPLE_PUBLISHED_PROPERTY,
      {
        title: 'عنوان مقترح جديد',
        price: 3_100_000,
        // Privileged fields attempted by publisher must be stripped
        featured: true,
        verified: false,
        status: 'draft',
      },
    )

    // Published property stays unchanged
    expect(untouched.title).toBe(SAMPLE_PUBLISHED_PROPERTY.title)
    expect(untouched.price).toBe(2_800_000)
    expect(revision.review_status).toBe('pending_review')
    expect(revision.revision_payload.title).toBe('عنوان مقترح جديد')
    expect(revision.revision_payload.price).toBe(3_100_000)
    expect(revision.revision_payload.featured).toBeUndefined()
    expect(revision.revision_payload.verified).toBeUndefined()
    expect(revision.revision_payload.status).toBeUndefined()

    // Non-admin cannot approve their own revision
    expect(() =>
      applyApprovedRevision(owner, untouched, revision),
    ).toThrow()

    // Active admin approves the revision and updates published copy
    const approved = applyApprovedRevision(
      admin,
      untouched,
      revision,
      'تمت المراجعة والموافقة',
    )
    expect(approved.revision.review_status).toBe('approved')
    expect(approved.revision.reviewer_id).toBe(admin.id)
    expect(approved.property.title).toBe('عنوان مقترح جديد')
    expect(approved.property.price).toBe(3_100_000)
    expect(approved.property.last_approved_by).toBe(admin.id)
    expect(approved.property.status).toBe('published')
  })

  it('computes 90-day expiration accurately and masks coordinates by location_visibility', () => {
    const start = '2026-01-01T00:00:00.000Z'
    const exp = computeListingExpiryIso(start)
    expect(exp).toBe('2026-04-01T00:00:00.000Z')

    expect(
      isListingExpired(
        { status: 'published', expires_at: exp },
        new Date('2026-03-01T00:00:00.000Z').getTime(),
      ),
    ).toBe(false)
    expect(
      isListingExpired(
        { status: 'published', expires_at: exp },
        new Date('2026-04-02T00:00:00.000Z').getTime(),
      ),
    ).toBe(true)

    // exact visibility preserves coordinates & address
    const exact = maskPublicPropertyLocation(SAMPLE_PUBLISHED_PROPERTY)
    expect(exact.latitude).toBe(33.616789)
    expect(exact.address).toContain('شارع الحسن الثاني')

    // approximate coarsens coordinates and strips exact street address
    const approx = maskPublicPropertyLocation({
      ...SAMPLE_PUBLISHED_PROPERTY,
      location_visibility: 'approximate',
    })
    expect(approx.latitude).not.toBe(33.616789)
    expect(approx.latitude).toBeCloseTo(33.615, 2)
    expect(approx.address).toBe('طريق الغابة، بنسليمان')

    // city_only strips coordinates and street address completely
    const cityOnly = maskPublicPropertyLocation({
      ...SAMPLE_PUBLISHED_PROPERTY,
      location_visibility: 'city_only',
    })
    expect(cityOnly.latitude).toBeNull()
    expect(cityOnly.longitude).toBeNull()
    expect(cityOnly.address).toBe('')
  })
})
