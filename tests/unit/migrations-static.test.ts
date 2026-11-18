import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const MIGRATIONS_DIR = path.join(process.cwd(), 'supabase', 'migrations')

function readMigration(filename: string): string {
  return readFileSync(path.join(MIGRATIONS_DIR, filename), 'utf8')
}

describe('supabase/migrations — Phase 1 static SQL audit', () => {
  const m002 = readMigration('002_phase1_profiles_roles_agents.sql')
  const m003 = readMigration('003_phase1_dynamic_locations_and_taxonomy.sql')
  const m004 = readMigration(
    '004_phase1_properties_revisions_moderation_expiration.sql',
  )
  const m005 = readMigration('005_phase1_rls_and_rate_limiting.sql')

  it('all Phase 1 migrations are strictly additive and avoid destructive table drops', () => {
    for (const sql of [m002, m003, m004, m005]) {
      expect(sql.length).toBeGreaterThan(500)
      expect(sql).not.toMatch(/\bDROP\s+TABLE\b/i)
      expect(sql).not.toMatch(/\bTRUNCATE\s+TABLE\b/i)
    }
  })

  it('002 evolves profiles and creates agent_profiles with 5 roles, 4 account statuses, and escalation triggers', () => {
    const lower = m002.toLowerCase()
    expect(lower).toContain('alter table public.profiles')
    expect(lower).toContain('create table if not exists public.agent_profiles')
    expect(lower).toContain('create or replace function public.handle_new_auth_user()')
    for (const role of ['client', 'owner', 'agent', 'admin', 'super_admin']) {
      expect(lower).toContain(`'${role}'`)
    }
    for (const status of ['active', 'pending', 'suspended', 'banned']) {
      expect(lower).toContain(`'${status}'`)
    }
    expect(lower).toContain('prevent_profile_privilege_escalation')
    expect(lower).toContain('prevent_agent_self_verification')
  })

  it('003 creates hierarchical locations with 12 official Moroccan regions and dynamic taxonomy tables', () => {
    const lower = m003.toLowerCase()
    expect(lower).toContain('create table if not exists public.locations')
    expect(lower).toContain('create table if not exists public.property_types')
    expect(lower).toContain('create table if not exists public.property_usages')
    expect(lower).toContain('create table if not exists public.transaction_types')
    expect(lower).toContain('validate_location_hierarchy')

    for (let i = 1; i <= 12; i++) {
      const code = `MA-${String(i).padStart(2, '0')}`
      expect(m003).toContain(`'${code}'`)
    }
    for (const code of [
      'apartment',
      'studio',
      'duplex',
      'house',
      'villa',
      'riad',
      'building',
      'buildable_land',
      'agricultural_land',
      'farm',
      'commercial_premises',
      'office',
      'warehouse',
      'industrial',
      'garage',
      'parking',
      'other',
    ]) {
      expect(lower).toContain(`'${code}'`)
    }
    expect(lower).toContain('long_term_rent')
    expect(lower).toContain('seasonal_rent')
  })

  it('004 evolves properties with 11 statuses, location_visibility, specifications, revisions, moderation_logs, and 90-day expiry', () => {
    const lower = m004.toLowerCase()
    expect(lower).toContain('alter table public.properties')
    expect(lower).toContain('create table if not exists public.property_revisions')
    expect(lower).toContain('create table if not exists public.moderation_logs')
    expect(lower).toContain('location_visibility')
    expect(lower).toContain('specifications')
    expect(lower).toContain('expires_at')
    expect(lower).toContain('enforce_property_governance')
    expect(lower).toContain('approve_property_revision')
    expect(lower).toContain('renew_property_listing')
    expect(lower).toContain('expire_overdue_properties')

    for (const st of [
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
    ]) {
      expect(lower).toContain(`'${st}'`)
    }
  })

  it('005 enables RLS on all core tables and provisions Postgres distributed rate limiting', () => {
    const lower = m005.toLowerCase()
    const rlsTables = [
      'profiles',
      'agent_profiles',
      'locations',
      'property_types',
      'property_usages',
      'transaction_types',
      'properties',
      'property_revisions',
      'moderation_logs',
      'property_images',
      'inquiries',
      'favorites',
      'site_settings',
      'testimonials',
      'categories',
      'rate_limit_buckets',
    ]
    for (const table of rlsTables) {
      expect(lower).toContain(
        `alter table public.${table} enable row level security`,
      )
    }
    expect(lower).toContain('public.is_active_account()')
    expect(lower).toContain('public.is_admin()')
    expect(lower).toContain('public.is_super_admin()')
    expect(lower).toContain('public.is_publisher()')
    expect(lower).toContain('public.verified_agents_public')
    expect(lower).toContain('public.consume_rate_limit')
  })

  it('governance trigger functions run as SECURITY INVOKER so current_user reflects the actual caller', () => {
    for (const [sql, fnNames] of [
      [m002, ['prevent_profile_privilege_escalation', 'prevent_agent_self_verification']],
      [m004, ['enforce_property_governance', 'enforce_revision_governance']],
    ] as const) {
      for (const fnName of fnNames) {
        const idx = sql.indexOf(`function public.${fnName}()`)
        expect(idx).toBeGreaterThan(-1)
        const headerSlice = sql.slice(idx, idx + 180).toLowerCase()
        expect(headerSlice).not.toContain('security definer')
      }
    }
  })
})
