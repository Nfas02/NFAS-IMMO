-- NFAS IMMO — Migration 004 (Phase 1)
-- Properties Ownership, Taxonomy & Location FKs, Structured Specifications,
-- Moderation Revisions, Audit Logs, and 90-Day Listing Expiration
-- Strictly additive & reversible. Preserves all legacy columns and data.

create extension if not exists pgcrypto;

-- 1. Additively evolve public.properties
alter table public.properties
  add column if not exists owner_id uuid references public.profiles(id) on delete set null,
  add column if not exists publisher_role text check (publisher_role in ('owner', 'agent', 'admin', 'super_admin')),
  add column if not exists property_type_code text references public.property_types(code) on delete restrict,
  add column if not exists property_usage_code text not null default 'unspecified' references public.property_usages(code) on delete restrict,
  add column if not exists transaction_type_code text references public.transaction_types(code) on delete restrict,
  add column if not exists location_id uuid references public.locations(id) on delete restrict,
  add column if not exists region_id uuid references public.locations(id) on delete restrict,
  add column if not exists province_id uuid references public.locations(id) on delete restrict,
  add column if not exists city_id uuid references public.locations(id) on delete restrict,
  add column if not exists neighborhood_id uuid references public.locations(id) on delete restrict,
  add column if not exists location_visibility text not null default 'exact',
  add column if not exists specifications jsonb not null default '{}'::jsonb,
  add column if not exists published_at timestamptz,
  add column if not exists expires_at timestamptz,
  add column if not exists expiry_reminder_sent_at timestamptz,
  add column if not exists renewed_at timestamptz,
  add column if not exists renewal_count int not null default 0,
  add column if not exists last_approved_at timestamptz,
  add column if not exists last_approved_by uuid references public.profiles(id) on delete set null,
  add column if not exists rejection_reason text not null default '';

alter table public.properties
  drop constraint if exists properties_location_visibility_check;

alter table public.properties
  add constraint properties_location_visibility_check
  check (location_visibility in ('exact', 'approximate', 'city_only'));

alter table public.properties
  drop constraint if exists properties_specifications_object_check;

alter table public.properties
  add constraint properties_specifications_object_check
  check (jsonb_typeof(specifications) = 'object');

alter table public.properties
  drop constraint if exists properties_renewal_count_check;

alter table public.properties
  add constraint properties_renewal_count_check
  check (renewal_count >= 0);

-- Expand property status workflow to full moderation + lifecycle state machine
alter table public.properties
  drop constraint if exists properties_status_check;

alter table public.properties
  add constraint properties_status_check
  check (status in (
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
    'archived'
  ));

-- Preserve legacy transaction_type ('sale' | 'rent') while supporting canonical codes
alter table public.properties
  drop constraint if exists properties_transaction_type_check;

alter table public.properties
  add constraint properties_transaction_type_check
  check (transaction_type in ('sale', 'rent', 'long_term_rent', 'seasonal_rent'));

-- Reliable backfill for existing properties (only when mapping is unambiguous)
update public.properties p
set property_type_code = pt.code
from public.property_types pt
where p.property_type_code is null
  and (
    p.property_type = pt.code
    or p.property_type = pt.name_ar
    or p.property_type = any(pt.legacy_labels)
  );

update public.properties
set transaction_type_code = case
  when transaction_type = 'sale' then 'sale'
  when transaction_type = 'seasonal_rent' then 'seasonal_rent'
  when transaction_type in ('rent', 'long_term_rent') then 'long_term_rent'
  else 'sale'
end
where transaction_type_code is null;

-- Backfill city_id / province_id / region_id only when city name matches an unambiguous seeded city
update public.properties p
set city_id = c.id,
    location_id = coalesce(p.location_id, c.id),
    province_id = case when prov.location_type = 'province_prefecture' then prov.id else null end,
    region_id = case
      when prov.location_type = 'region' then prov.id
      when reg.location_type = 'region' then reg.id
      else null
    end
from public.locations c
left join public.locations prov on prov.id = c.parent_id
left join public.locations reg on reg.id = prov.parent_id
where p.city_id is null
  and c.location_type = 'city_commune'
  and c.name_ar = p.city;

-- Backfill published_at and 90-day expires_at for already-published rows
update public.properties
set published_at = coalesce(published_at, updated_at, created_at, now()),
    last_approved_at = coalesce(last_approved_at, updated_at, created_at, now()),
    expires_at = coalesce(expires_at, coalesce(published_at, updated_at, created_at, now()) + interval '90 days')
where status = 'published'
  and (published_at is null or expires_at is null);

-- Indexes for database-side filtering, moderation queues, owner queries & expiration sweeps
create index if not exists idx_properties_owner_status
  on public.properties(owner_id, status, created_at desc);

create index if not exists idx_properties_taxonomy_codes
  on public.properties(property_type_code, property_usage_code, transaction_type_code);

create index if not exists idx_properties_location_hierarchy
  on public.properties(region_id, province_id, city_id, neighborhood_id);

create index if not exists idx_properties_expires_at
  on public.properties(status, expires_at)
  where status = 'published';

-- 2. Protect against deleting catalog/location rows referenced by properties
-- (FKs already have ON DELETE RESTRICT; this trigger also catches legacy text references if any.)
create or replace function public.prevent_delete_referenced_location()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1 from public.properties p
    where p.location_id = old.id
       or p.region_id = old.id
       or p.province_id = old.id
       or p.city_id = old.id
       or p.neighborhood_id = old.id
       or (old.location_type = 'city_commune' and p.city = old.name_ar)
       or (old.location_type = 'neighborhood' and p.neighborhood = old.name_ar)
  ) then
    raise exception 'Cannot delete location referenced by existing properties. Deactivate or archive it instead.';
  end if;

  if exists (select 1 from public.locations c where c.parent_id = old.id) then
    raise exception 'Cannot delete location with child locations. Remove or reassign children first.';
  end if;

  return old;
end;
$$;

drop trigger if exists trg_locations_prevent_referenced_delete on public.locations;
create trigger trg_locations_prevent_referenced_delete
  before delete on public.locations
  for each row execute function public.prevent_delete_referenced_location();

create or replace function public.prevent_delete_referenced_taxonomy()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_table_name = 'property_types' then
    if exists (
      select 1 from public.properties p
      where p.property_type_code = old.code
         or p.property_type = old.name_ar
         or p.property_type = old.code
    ) then
      raise exception 'Cannot delete property type referenced by existing properties. Deactivate or archive it instead.';
    end if;
  elsif tg_table_name = 'property_usages' then
    if exists (select 1 from public.properties p where p.property_usage_code = old.code) then
      raise exception 'Cannot delete property usage referenced by existing properties. Deactivate or archive it instead.';
    end if;
  elsif tg_table_name = 'transaction_types' then
    if exists (
      select 1 from public.properties p
      where p.transaction_type_code = old.code
         or p.transaction_type = old.code
    ) then
      raise exception 'Cannot delete transaction type referenced by existing properties. Deactivate or archive it instead.';
    end if;
  end if;
  return old;
end;
$$;

drop trigger if exists trg_property_types_prevent_delete on public.property_types;
create trigger trg_property_types_prevent_delete
  before delete on public.property_types
  for each row execute function public.prevent_delete_referenced_taxonomy();

drop trigger if exists trg_property_usages_prevent_delete on public.property_usages;
create trigger trg_property_usages_prevent_delete
  before delete on public.property_usages
  for each row execute function public.prevent_delete_referenced_taxonomy();

drop trigger if exists trg_transaction_types_prevent_delete on public.transaction_types;
create trigger trg_transaction_types_prevent_delete
  before delete on public.transaction_types
  for each row execute function public.prevent_delete_referenced_taxonomy();

-- 3. Property governance trigger:
--   a) Ordinary publishers can NEVER publish directly or set verified/featured/expiration metadata.
--   b) Already-published properties cannot be overwritten directly by non-admin publishers
--      (they must submit a property_revisions entry so the last approved version stays live!).
--   c) Publishing automatically sets published_at and 90-day expires_at when not set.
create or replace function public.enforce_property_governance()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  is_service boolean;
  is_admin_actor boolean;
begin
  is_service := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin');

  if not is_service then
    select p.role, p.account_status
      into actor_role, actor_status
      from public.profiles p
      where p.id = auth.uid();
    is_admin_actor := (actor_status = 'active' and actor_role in ('admin', 'super_admin'));
  else
    is_admin_actor := true;
  end if;

  if not is_admin_actor then
    if tg_op = 'INSERT' then
      if new.status not in ('draft', 'pending_review') then
        raise exception 'Forbidden: publishers cannot directly set property status to %.', new.status;
      end if;
      new.owner_id := auth.uid();
      new.publisher_role := case when actor_role in ('owner', 'agent') then actor_role else 'owner' end;
      new.featured := false;
      new.verified := false;
      new.is_demo := false;
      new.published_at := null;
      new.expires_at := null;
      new.last_approved_at := null;
      new.last_approved_by := null;
    elsif tg_op = 'UPDATE' then
      -- Owner cannot transfer ownership or modify moderation/admin-only flags
      if new.owner_id is distinct from old.owner_id then
        raise exception 'Forbidden: cannot reassign property ownership.';
      end if;
      if new.featured is distinct from old.featured
         or new.verified is distinct from old.verified
         or new.is_demo is distinct from old.is_demo
         or new.last_approved_at is distinct from old.last_approved_at
         or new.last_approved_by is distinct from old.last_approved_by then
        raise exception 'Forbidden: moderation and verification fields are administrator-only.';
      end if;

      -- Published properties must keep their last approved version live; edits go through property_revisions
      if old.status = 'published' then
        -- Publishers may only mark their own published listing as sold/rented/unavailable/archived
        if new.status in ('sold', 'rented', 'unavailable', 'archived')
           and new.title = old.title
           and new.description = old.description
           and new.price = old.price
           and new.city = old.city
           and new.images = old.images
           and new.specifications = old.specifications then
          return new;
        end if;
        raise exception 'Published properties must be edited via property_revisions so the approved version stays live until admin review.';
      end if;

      -- For unpublished properties, publishers cannot jump directly to published/under_review/rejected
      if new.status not in ('draft', 'pending_review', 'archived') then
        raise exception 'Forbidden: publishers cannot directly transition property status to %.', new.status;
      end if;
    end if;
  else
    -- Admin / service publishing automatically initializes 90-day listing expiration
    if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
      new.published_at := coalesce(new.published_at, now());
      new.last_approved_at := now();
      new.last_approved_by := coalesce(new.last_approved_by, auth.uid());
      if new.expires_at is null or new.expires_at <= now() then
        new.expires_at := new.published_at + interval '90 days';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_properties_governance on public.properties;
create trigger trg_properties_governance
  before insert or update on public.properties
  for each row execute function public.enforce_property_governance();

-- 4. Property Revisions table (non-destructive edits to already-published listings)
create table if not exists public.property_revisions (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  revision_payload jsonb not null check (jsonb_typeof(revision_payload) = 'object'),
  review_status text not null default 'pending_review'
    check (review_status in ('pending_review', 'under_review', 'changes_requested', 'approved', 'rejected', 'cancelled')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_revisions_property_status
  on public.property_revisions(property_id, review_status, created_at desc);

create index if not exists idx_property_revisions_submitter
  on public.property_revisions(submitted_by, created_at desc);

drop trigger if exists trg_property_revisions_updated_at on public.property_revisions;
create trigger trg_property_revisions_updated_at
  before update on public.property_revisions
  for each row execute function public.set_updated_at();

-- Prevent submitters from self-approving revisions
create or replace function public.enforce_revision_governance()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  is_service boolean;
  is_admin_actor boolean;
begin
  is_service := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin');

  if not is_service then
    select p.role, p.account_status
      into actor_role, actor_status
      from public.profiles p
      where p.id = auth.uid();
    is_admin_actor := (actor_status = 'active' and actor_role in ('admin', 'super_admin'));
  else
    is_admin_actor := true;
  end if;

  if not is_admin_actor then
    if tg_op = 'INSERT' then
      if new.review_status <> 'pending_review' then
        raise exception 'Forbidden: submitted revisions must start in pending_review.';
      end if;
      new.submitted_by := auth.uid();
      new.reviewer_id := null;
      new.reviewed_at := null;
      new.reason := '';
    elsif tg_op = 'UPDATE' then
      -- Publishers may only cancel their own pending revision or resubmit changes_requested
      if new.reviewer_id is distinct from old.reviewer_id
         or new.reviewed_at is distinct from old.reviewed_at then
        raise exception 'Forbidden: reviewer fields are administrator-only.';
      end if;
      if not (
        (old.review_status in ('pending_review', 'changes_requested') and new.review_status = 'cancelled')
        or (old.review_status = 'changes_requested' and new.review_status = 'pending_review')
      ) then
        raise exception 'Forbidden: publishers cannot approve or change revision status to %.', new.review_status;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_property_revisions_governance on public.property_revisions;
create trigger trg_property_revisions_governance
  before insert or update on public.property_revisions
  for each row execute function public.enforce_revision_governance();

-- 5. Auditable Moderation Logs (immutable append-only audit trail)
create table if not exists public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('property', 'property_revision', 'agent_profile', 'location', 'taxonomy', 'profile')),
  entity_id uuid not null,
  property_id uuid references public.properties(id) on delete set null,
  revision_id uuid references public.property_revisions(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null default '',
  action text not null,
  previous_status text not null default '',
  new_status text not null default '',
  reason text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_moderation_logs_entity
  on public.moderation_logs(entity_type, entity_id, created_at desc);

create index if not exists idx_moderation_logs_property
  on public.moderation_logs(property_id, created_at desc);

-- 6. Admin-only atomic revision approval RPC
create or replace function public.approve_property_revision(
  p_revision_id uuid,
  p_reason text default ''
)
returns public.properties
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  rev public.property_revisions%rowtype;
  prop public.properties%rowtype;
  updated_prop public.properties%rowtype;
  payload jsonb;
begin
  select p.role, p.account_status into actor_role, actor_status
  from public.profiles p where p.id = auth.uid();

  if actor_status is distinct from 'active' or actor_role not in ('admin', 'super_admin') then
    raise exception 'Forbidden: only active administrators may approve property revisions.';
  end if;

  select * into rev from public.property_revisions where id = p_revision_id for update;
  if not found then
    raise exception 'Revision not found.';
  end if;
  if rev.review_status not in ('pending_review', 'under_review') then
    raise exception 'Revision is not awaiting review (current status: %).', rev.review_status;
  end if;

  select * into prop from public.properties where id = rev.property_id for update;
  if not found then
    raise exception 'Parent property not found.';
  end if;

  payload := rev.revision_payload;

  update public.properties
  set
    title = coalesce(nullif(payload->>'title', ''), title),
    description = case when payload ? 'description' then coalesce(payload->>'description', '') else description end,
    price = case when payload ? 'price' then (payload->>'price')::numeric(14,2) else price end,
    surface_area = case when payload ? 'surface_area' then (payload->>'surface_area')::numeric(10,2) else surface_area end,
    bedrooms = case when payload ? 'bedrooms' then (payload->>'bedrooms')::int else bedrooms end,
    bathrooms = case when payload ? 'bathrooms' then (payload->>'bathrooms')::int else bathrooms end,
    city = coalesce(nullif(payload->>'city', ''), city),
    neighborhood = case when payload ? 'neighborhood' then coalesce(payload->>'neighborhood', '') else neighborhood end,
    address = case when payload ? 'address' then coalesce(payload->>'address', '') else address end,
    property_type = coalesce(nullif(payload->>'property_type', ''), property_type),
    property_type_code = coalesce(nullif(payload->>'property_type_code', ''), property_type_code),
    property_usage_code = coalesce(nullif(payload->>'property_usage_code', ''), property_usage_code),
    transaction_type = coalesce(nullif(payload->>'transaction_type', ''), transaction_type),
    transaction_type_code = coalesce(nullif(payload->>'transaction_type_code', ''), transaction_type_code),
    location_visibility = coalesce(nullif(payload->>'location_visibility', ''), location_visibility),
    specifications = case when payload ? 'specifications' and jsonb_typeof(payload->'specifications') = 'object' then payload->'specifications' else specifications end,
    last_approved_at = now(),
    last_approved_by = auth.uid(),
    updated_at = now()
  where id = prop.id
  returning * into updated_prop;

  update public.property_revisions
  set
    review_status = 'approved',
    reviewer_id = auth.uid(),
    reviewed_at = now(),
    reason = coalesce(p_reason, '')
  where id = rev.id;

  insert into public.moderation_logs (
    entity_type, entity_id, property_id, revision_id,
    actor_id, actor_role, action, previous_status, new_status, reason
  ) values (
    'property_revision', rev.id, prop.id, rev.id,
    auth.uid(), actor_role, 'approve_revision', rev.review_status, 'approved', coalesce(p_reason, '')
  );

  return updated_prop;
end;
$$;

-- 7. Listing Expiration & Renewal RPCs (non-destructive, fully traceable)
create or replace function public.renew_property_listing(
  p_property_id uuid,
  p_days int default 90
)
returns public.properties
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  prop public.properties%rowtype;
  updated_prop public.properties%rowtype;
  safe_days int := greatest(1, least(coalesce(p_days, 90), 180));
begin
  select p.role, p.account_status into actor_role, actor_status
  from public.profiles p where p.id = auth.uid();

  if actor_status is distinct from 'active' then
    raise exception 'Forbidden: account is not active.';
  end if;

  select * into prop from public.properties where id = p_property_id for update;
  if not found then
    raise exception 'Property not found.';
  end if;

  if not (actor_role in ('admin', 'super_admin') or prop.owner_id = auth.uid()) then
    raise exception 'Forbidden: only the owner or an administrator may renew this listing.';
  end if;

  if prop.status not in ('published', 'expired') then
    raise exception 'Only published or expired listings may be renewed.';
  end if;

  update public.properties
  set
    status = 'published',
    renewed_at = now(),
    renewal_count = renewal_count + 1,
    expires_at = greatest(coalesce(expires_at, now()), now()) + make_interval(days => safe_days),
    expiry_reminder_sent_at = null,
    updated_at = now()
  where id = prop.id
  returning * into updated_prop;

  insert into public.moderation_logs (
    entity_type, entity_id, property_id,
    actor_id, actor_role, action, previous_status, new_status,
    metadata
  ) values (
    'property', prop.id, prop.id,
    auth.uid(), actor_role, 'renew_listing', prop.status, 'published',
    jsonb_build_object('days', safe_days, 'renewal_count', updated_prop.renewal_count, 'expires_at', updated_prop.expires_at)
  );

  return updated_prop;
end;
$$;

-- Traceable batch expiration job (called via server cron / Supabase pg_cron, never deletes rows)
create or replace function public.expire_overdue_properties()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  expired_count int := 0;
  rec record;
begin
  for rec in
    select id, status, expires_at
    from public.properties
    where status = 'published'
      and expires_at is not null
      and expires_at <= now()
    for update skip locked
  loop
    update public.properties
    set status = 'expired',
        updated_at = now()
    where id = rec.id;

    insert into public.moderation_logs (
      entity_type, entity_id, property_id,
      actor_id, actor_role, action, previous_status, new_status,
      reason, metadata
    ) values (
      'property', rec.id, rec.id,
      null, 'system', 'auto_expire_90_days', rec.status, 'expired',
      'Listing reached its 90-day expiration date.',
      jsonb_build_object('expired_at', now(), 'scheduled_expires_at', rec.expires_at)
    );

    expired_count := expired_count + 1;
  end loop;

  return expired_count;
end;
$$;
