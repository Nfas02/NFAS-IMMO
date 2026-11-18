-- NFAS IMMO — Migration 002 (Phase 1)
-- Profiles, Multi-Role Access Control, Account Status Enforcement & Agent Profiles
-- Strictly additive & idempotent. Does NOT drop existing tables or columns.

create extension if not exists pgcrypto;

-- 1. Evolve public.profiles additively
alter table public.profiles
  add column if not exists phone text not null default '',
  add column if not exists whatsapp text not null default '',
  add column if not exists preferred_locale text not null default 'ar',
  add column if not exists avatar_url text not null default '',
  add column if not exists updated_at timestamptz not null default now();

-- Expand role constraint to support client, owner, agent, admin, super_admin
alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('client', 'owner', 'agent', 'admin', 'super_admin'));

-- Expand account_status constraint to support active, pending, suspended, banned
alter table public.profiles
  drop constraint if exists profiles_account_status_check;

alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active', 'pending', 'suspended', 'banned'));

alter table public.profiles
  drop constraint if exists profiles_preferred_locale_check;

alter table public.profiles
  add constraint profiles_preferred_locale_check
  check (preferred_locale in ('ar', 'fr', 'en'));

create index if not exists idx_profiles_role_status
  on public.profiles(role, account_status);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. Trusted signup trigger: automatically provisions public.profiles from auth.users
-- Public signups may ONLY receive client, owner, or agent — NEVER admin or super_admin.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  requested_locale text;
  safe_locale text;
  safe_name text;
  safe_phone text;
  safe_whatsapp text;
  agency_name_meta text;
begin
  requested_role := lower(coalesce(new.raw_user_meta_data->>'role', 'client'));
  if requested_role in ('client', 'owner', 'agent') then
    safe_role := requested_role;
  else
    safe_role := 'client';
  end if;

  requested_locale := lower(coalesce(new.raw_user_meta_data->>'preferred_locale', 'ar'));
  if requested_locale in ('ar', 'fr', 'en') then
    safe_locale := requested_locale;
  else
    safe_locale := 'ar';
  end if;

  safe_name := left(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), 120);
  safe_phone := left(trim(coalesce(new.raw_user_meta_data->>'phone', '')), 40);
  safe_whatsapp := left(trim(coalesce(new.raw_user_meta_data->>'whatsapp', safe_phone)), 40);

  insert into public.profiles (
    id,
    full_name,
    email,
    phone,
    whatsapp,
    role,
    account_status,
    preferred_locale,
    avatar_url
  ) values (
    new.id,
    safe_name,
    coalesce(new.email, ''),
    safe_phone,
    safe_whatsapp,
    safe_role,
    'active',
    safe_locale,
    ''
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = case
          when public.profiles.full_name = '' then excluded.full_name
          else public.profiles.full_name
        end;

  -- If signing up as an agent, create an unverified agent_profiles shell (never auto-verified)
  if safe_role = 'agent' and to_regclass('public.agent_profiles') is not null then
    agency_name_meta := left(trim(coalesce(new.raw_user_meta_data->>'agency_name', '')), 140);
    insert into public.agent_profiles (
      user_id,
      agency_name,
      verification_status
    ) values (
      new.id,
      agency_name_meta,
      'unverified'
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 3. Privilege-escalation guard on public.profiles
-- Prevents direct client/database updates from escalating role or changing account_status.
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  is_service boolean;
begin
  is_service := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin');

  if is_service then
    return new;
  end if;

  if old.role is distinct from new.role or old.account_status is distinct from new.account_status then
    select p.role, p.account_status
      into actor_role, actor_status
      from public.profiles p
      where p.id = auth.uid();

    if actor_status is distinct from 'active' or actor_role not in ('admin', 'super_admin') then
      raise exception 'Forbidden: only active administrators may change user role or account status.';
    end if;

    -- Only super_admin may grant or revoke admin/super_admin roles
    if (new.role in ('admin', 'super_admin') or old.role in ('admin', 'super_admin'))
       and actor_role <> 'super_admin' then
      raise exception 'Forbidden: only super_admin may assign or modify administrative roles.';
    end if;

    -- Administrators cannot suspend/ban or demote themselves via direct update
    if new.id = auth.uid() and (new.role is distinct from old.role or new.account_status is distinct from old.account_status) then
      raise exception 'Forbidden: administrators cannot modify their own role or account status directly.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_escalation on public.profiles;
create trigger trg_profiles_guard_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 4. Agent Profiles table (verification is strictly separate from signup)
create table if not exists public.agent_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  agency_name text not null default '',
  license_or_rc_number text not null default '',
  ice_number text not null default '',
  location_id uuid,
  city_label text not null default '',
  bio text not null default '',
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'pending', 'verified', 'rejected', 'suspended')),
  verified_by uuid references public.profiles(id) on delete set null,
  verified_at timestamptz,
  rejection_reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agent_profiles_verification_status
  on public.agent_profiles(verification_status);

create index if not exists idx_agent_profiles_location
  on public.agent_profiles(location_id);

drop trigger if exists trg_agent_profiles_updated_at on public.agent_profiles;
create trigger trg_agent_profiles_updated_at
  before update on public.agent_profiles
  for each row execute function public.set_updated_at();

-- Prevent agents from verifying themselves or editing admin verification fields
create or replace function public.prevent_agent_self_verification()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  actor_role text;
  actor_status text;
  is_service boolean;
begin
  is_service := coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), auth.role(), '') = 'service_role'
    or current_user in ('postgres', 'supabase_admin');

  if is_service then
    return new;
  end if;

  select p.role, p.account_status
    into actor_role, actor_status
    from public.profiles p
    where p.id = auth.uid();

  if tg_op = 'INSERT' then
    if actor_status = 'active' and actor_role in ('admin', 'super_admin') then
      return new;
    end if;
    -- Non-admin agent inserts may only start as unverified or pending
    if new.verification_status not in ('unverified', 'pending') then
      raise exception 'Forbidden: agents cannot grant themselves verified status.';
    end if;
    new.verified_by := null;
    new.verified_at := null;
    new.rejection_reason := '';
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if actor_status = 'active' and actor_role in ('admin', 'super_admin') then
      return new;
    end if;

    if new.verified_by is distinct from old.verified_by
       or new.verified_at is distinct from old.verified_at
       or new.rejection_reason is distinct from old.rejection_reason then
      raise exception 'Forbidden: verification metadata is administrator-only.';
    end if;

    if new.verification_status is distinct from old.verification_status then
      -- Agents may only submit an unverified/rejected profile for review ('pending')
      if not (old.verification_status in ('unverified', 'rejected') and new.verification_status = 'pending') then
        raise exception 'Forbidden: agents cannot directly set verification_status to %.', new.verification_status;
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_agent_profiles_guard_verification on public.agent_profiles;
create trigger trg_agent_profiles_guard_verification
  before insert or update on public.agent_profiles
  for each row execute function public.prevent_agent_self_verification();
