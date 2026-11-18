-- NFAS IMMO Safe Incremental Migration 001
-- Run on existing Supabase instances to add unavailable status, in_progress inquiry status,
-- structured owner submission fields, and hardened RLS helper functions.

alter table public.properties
  drop constraint if exists properties_status_check;

alter table public.properties
  add constraint properties_status_check
  check (status in ('draft', 'published', 'sold', 'rented', 'unavailable', 'archived'));

alter table public.inquiries
  drop constraint if exists inquiries_status_check;

alter table public.inquiries
  add constraint inquiries_status_check
  check (status in ('new', 'contacted', 'in_progress', 'completed', 'archived'));

alter table public.inquiries
  add column if not exists property_type text not null default '',
  add column if not exists city text not null default '',
  add column if not exists neighborhood text not null default '',
  add column if not exists surface_area numeric(10, 2),
  add column if not exists asking_price numeric(14, 2),
  add column if not exists images text[] not null default '{}';

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.account_status = 'active'
    );
$$;

drop policy if exists "published properties are public" on public.properties;
create policy "published properties are public"
  on public.properties for select
  using (status in ('published', 'sold', 'rented', 'unavailable'));

drop policy if exists "public property images" on public.property_images;
create policy "public property images"
  on public.property_images for select
  using (exists (
    select 1 from public.properties p
    where p.id = property_id and p.status in ('published', 'sold', 'rented', 'unavailable')
  ));
