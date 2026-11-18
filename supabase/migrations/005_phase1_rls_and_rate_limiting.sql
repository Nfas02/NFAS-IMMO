-- NFAS IMMO — Migration 005 (Phase 1)
-- Comprehensive Row Level Security (RLS) & Postgres-Backed Distributed Rate Limiting
-- Strictly additive & idempotent. Default-deny everywhere authorization is unclear.

-- 1. Hardened Role & Account-Status Helper Functions
create or replace function public.is_active_account()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.account_status = 'active'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  -- Always verify active profile status so suspended/banned admins lose access immediately
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('admin', 'super_admin')
      and p.account_status = 'active'
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'super_admin'
      and p.account_status = 'active'
  );
$$;

create or replace function public.is_publisher()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role in ('owner', 'agent', 'admin', 'super_admin')
      and p.account_status = 'active'
  );
$$;

-- 2. Enable RLS on ALL existing and new tables
alter table public.profiles enable row level security;
alter table public.agent_profiles enable row level security;
alter table public.locations enable row level security;
alter table public.property_types enable row level security;
alter table public.property_usages enable row level security;
alter table public.transaction_types enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.property_revisions enable row level security;
alter table public.moderation_logs enable row level security;
alter table public.inquiries enable row level security;
alter table public.favorites enable row level security;
alter table public.site_settings enable row level security;
alter table public.testimonials enable row level security;
alter table public.categories enable row level security;

-- 3. PROFILES RLS (no public access; self read/safe update; admin management)
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "users update own safe profile fields" on public.profiles;
create policy "users update own safe profile fields"
  on public.profiles for update to authenticated
  using (id = auth.uid() and account_status = 'active')
  with check (id = auth.uid() and account_status = 'active');

drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles"
  on public.profiles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 4. AGENT PROFILES RLS (owner reads/edits own non-verification fields; admin manages all)
drop policy if exists "agents read own agent profile" on public.agent_profiles;
create policy "agents read own agent profile"
  on public.agent_profiles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "agents create own unverified profile" on public.agent_profiles;
create policy "agents create own unverified profile"
  on public.agent_profiles for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.is_active_account()
    and verification_status in ('unverified', 'pending')
  );

drop policy if exists "agents update own profile" on public.agent_profiles;
create policy "agents update own profile"
  on public.agent_profiles for update to authenticated
  using (user_id = auth.uid() and public.is_active_account())
  with check (
    user_id = auth.uid()
    and public.is_active_account()
    and verification_status in ('unverified', 'pending')
  );

drop policy if exists "admins manage agent profiles" on public.agent_profiles;
create policy "admins manage agent profiles"
  on public.agent_profiles for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Safe public projection view for verified agents only (never exposes private RC/ICE or unverified agents)
create or replace view public.verified_agents_public
with (security_invoker = false) as
select
  ap.user_id,
  ap.agency_name,
  ap.location_id,
  ap.city_label,
  ap.bio,
  ap.verified_at,
  p.full_name,
  p.avatar_url
from public.agent_profiles ap
join public.profiles p on p.id = ap.user_id
where ap.verification_status = 'verified'
  and p.account_status = 'active';

grant select on public.verified_agents_public to anon, authenticated;

-- 5. DYNAMIC LOCATIONS & TAXONOMY RLS (public reads active non-archived only; admin manages all)
drop policy if exists "public read active locations" on public.locations;
create policy "public read active locations"
  on public.locations for select
  using (is_active = true and is_archived = false);

drop policy if exists "admins manage locations" on public.locations;
create policy "admins manage locations"
  on public.locations for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "public read active property types" on public.property_types;
create policy "public read active property types"
  on public.property_types for select
  using (is_active = true and is_archived = false);

drop policy if exists "admins manage property types" on public.property_types;
create policy "admins manage property types"
  on public.property_types for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "public read active property usages" on public.property_usages;
create policy "public read active property usages"
  on public.property_usages for select
  using (is_active = true and is_archived = false);

drop policy if exists "admins manage property usages" on public.property_usages;
create policy "admins manage property usages"
  on public.property_usages for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "public read active transaction types" on public.transaction_types;
create policy "public read active transaction types"
  on public.transaction_types for select
  using (is_active = true and is_archived = false);

drop policy if exists "admins manage transaction types" on public.transaction_types;
create policy "admins manage transaction types"
  on public.transaction_types for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 6. PROPERTIES RLS
-- Public visitors can ONLY read approved published listings (and previously approved sold/rented/unavailable notices)
-- Never draft, pending_review, under_review, changes_requested, rejected, expired, or archived.
drop policy if exists "published properties are public" on public.properties;
create policy "published properties are public"
  on public.properties for select
  using (
    (status = 'published' and (expires_at is null or expires_at > now()))
    or (status in ('sold', 'rented', 'unavailable') and (last_approved_at is not null or is_demo = true))
  );

drop policy if exists "publishers read own properties" on public.properties;
create policy "publishers read own properties"
  on public.properties for select to authenticated
  using (owner_id = auth.uid() and public.is_active_account());

drop policy if exists "publishers insert own draft properties" on public.properties;
create policy "publishers insert own draft properties"
  on public.properties for insert to authenticated
  with check (
    owner_id = auth.uid()
    and public.is_publisher()
    and status in ('draft', 'pending_review')
    and featured = false
    and verified = false
    and is_demo = false
  );

drop policy if exists "publishers update own properties" on public.properties;
create policy "publishers update own properties"
  on public.properties for update to authenticated
  using (owner_id = auth.uid() and public.is_publisher())
  with check (
    owner_id = auth.uid()
    and public.is_publisher()
    and status in ('draft', 'pending_review', 'sold', 'rented', 'unavailable', 'archived')
    and featured = false
    and verified = false
    and is_demo = false
  );

drop policy if exists "admin manage properties" on public.properties;
create policy "admin manage properties"
  on public.properties for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. PROPERTY IMAGES RLS
drop policy if exists "public property images" on public.property_images;
create policy "public property images"
  on public.property_images for select
  using (exists (
    select 1 from public.properties p
    where p.id = property_id
      and (
        (p.status = 'published' and (p.expires_at is null or p.expires_at > now()))
        or (p.status in ('sold', 'rented', 'unavailable') and (p.last_approved_at is not null or p.is_demo = true))
      )
  ));

drop policy if exists "publishers manage own draft property images" on public.property_images;
create policy "publishers manage own draft property images"
  on public.property_images for all to authenticated
  using (exists (
    select 1 from public.properties p
    where p.id = property_id
      and p.owner_id = auth.uid()
      and public.is_publisher()
  ))
  with check (exists (
    select 1 from public.properties p
    where p.id = property_id
      and p.owner_id = auth.uid()
      and p.status in ('draft', 'pending_review', 'changes_requested')
      and public.is_publisher()
  ));

drop policy if exists "admin manage property images" on public.property_images;
create policy "admin manage property images"
  on public.property_images for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 8. PROPERTY REVISIONS RLS (owner submits & views own; admin reviews & approves)
drop policy if exists "publishers read own revisions" on public.property_revisions;
create policy "publishers read own revisions"
  on public.property_revisions for select to authenticated
  using (submitted_by = auth.uid() and public.is_active_account());

drop policy if exists "publishers insert revisions for own properties" on public.property_revisions;
create policy "publishers insert revisions for own properties"
  on public.property_revisions for insert to authenticated
  with check (
    submitted_by = auth.uid()
    and review_status = 'pending_review'
    and public.is_publisher()
    and exists (
      select 1 from public.properties p
      where p.id = property_id and p.owner_id = auth.uid()
    )
  );

drop policy if exists "publishers update own pending revisions" on public.property_revisions;
create policy "publishers update own pending revisions"
  on public.property_revisions for update to authenticated
  using (
    submitted_by = auth.uid()
    and review_status in ('pending_review', 'changes_requested')
    and public.is_publisher()
  )
  with check (
    submitted_by = auth.uid()
    and review_status in ('pending_review', 'cancelled')
    and public.is_publisher()
  );

drop policy if exists "admins manage property revisions" on public.property_revisions;
create policy "admins manage property revisions"
  on public.property_revisions for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 9. MODERATION LOGS RLS (strictly admin read/append; immutable — no update/delete policies)
drop policy if exists "admins read moderation logs" on public.moderation_logs;
create policy "admins read moderation logs"
  on public.moderation_logs for select to authenticated
  using (public.is_admin());

drop policy if exists "admins insert moderation logs" on public.moderation_logs;
create policy "admins insert moderation logs"
  on public.moderation_logs for insert to authenticated
  with check (public.is_admin());

-- 10. INQUIRIES & FAVORITES HARDENING
drop policy if exists "anyone can submit inquiry" on public.inquiries;
create policy "anyone can submit inquiry"
  on public.inquiries for insert
  with check (
    char_length(customer_name) >= 2
    and char_length(phone) >= 6
    and status = 'new'
  );

drop policy if exists "users manage own favorites" on public.favorites;
create policy "users manage own favorites"
  on public.favorites for all to authenticated
  using ((user_id = auth.uid() and public.is_active_account()) or public.is_admin())
  with check ((user_id = auth.uid() and public.is_active_account()) or public.is_admin());

-- 11. Postgres-Backed Distributed Rate Limiting (serverless-safe, server-only via RPC)
create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  request_count int not null default 1,
  window_reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.rate_limit_buckets enable row level security;
-- No public or authenticated table policies: direct table access is denied by default.

create or replace function public.consume_rate_limit(
  p_bucket_key text,
  p_max_requests int,
  p_window_seconds int
)
returns table (allowed boolean, retry_after_seconds int, remaining int)
language plpgsql
security definer
set search_path = public
as $$
declare
  now_ts timestamptz := now();
  new_reset timestamptz := now_ts + make_interval(secs => greatest(1, p_window_seconds));
  rec public.rate_limit_buckets%rowtype;
begin
  -- Periodic opportunistic cleanup of expired buckets
  delete from public.rate_limit_buckets
  where window_reset_at < now_ts - interval '1 hour';

  insert into public.rate_limit_buckets (bucket_key, request_count, window_reset_at, updated_at)
  values (p_bucket_key, 1, new_reset, now_ts)
  on conflict (bucket_key) do update
  set
    request_count = case
      when public.rate_limit_buckets.window_reset_at <= now_ts then 1
      else public.rate_limit_buckets.request_count + 1
    end,
    window_reset_at = case
      when public.rate_limit_buckets.window_reset_at <= now_ts then new_reset
      else public.rate_limit_buckets.window_reset_at
    end,
    updated_at = now_ts
  returning * into rec;

  if rec.request_count > p_max_requests then
    return query
      select
        false,
        greatest(1, ceil(extract(epoch from (rec.window_reset_at - now_ts)))::int),
        0;
  else
    return query
      select
        true,
        0,
        greatest(0, p_max_requests - rec.request_count);
  end if;
end;
$$;

revoke all on function public.consume_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, int, int) to service_role;
