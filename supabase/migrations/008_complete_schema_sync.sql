-- NFAS IMMO — Migration 008 (Complete Live Supabase Catch-Up & Sync)
-- Safe to run multiple times (idempotent & strictly additive — preserves ALL existing data).
-- Run this directly in Supabase Dashboard -> SQL Editor if you hit missing-column,
-- schema-cache (PGRST204), storage-bucket, or rate-limit RPC errors.

-- 1. Ensure site_settings has translations JSONB (fixes Logo, Media, Footer, Visibility, Texts & FR/EN)
alter table public.site_settings
  add column if not exists translations jsonb not null default '{}'::jsonb;

alter table public.site_settings
  drop constraint if exists site_settings_translations_object_check;

alter table public.site_settings
  add constraint site_settings_translations_object_check
  check (jsonb_typeof(translations) = 'object');

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

-- 2. Ensure properties has translations JSONB
alter table public.properties
  add column if not exists translations jsonb not null default '{}'::jsonb;

alter table public.properties
  drop constraint if exists properties_translations_object_check;

alter table public.properties
  add constraint properties_translations_object_check
  check (jsonb_typeof(translations) = 'object');

-- 3. Ensure inquiries has structured owner submission columns (from migration 001)
alter table public.inquiries
  add column if not exists property_type text not null default '',
  add column if not exists city text not null default '',
  add column if not exists neighborhood text not null default '',
  add column if not exists surface_area numeric(10, 2),
  add column if not exists asking_price numeric(14, 2),
  add column if not exists images text[] not null default '{}';

-- 4. Ensure catalog tables (if created via migrations 003+) have name_en column
do $$
begin
  if to_regclass('public.locations') is not null then
    alter table public.locations add column if not exists name_en text not null default '';
  end if;
  if to_regclass('public.property_types') is not null then
    alter table public.property_types add column if not exists name_en text not null default '';
  end if;
  if to_regclass('public.property_usages') is not null then
    alter table public.property_usages add column if not exists name_en text not null default '';
  end if;
  if to_regclass('public.transaction_types') is not null then
    alter table public.transaction_types add column if not exists name_en text not null default '';
  end if;
end $$;

-- 5. Ensure public.is_admin() supports both 'admin' and 'super_admin' (and checks active status if present)
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'profiles'
      and column_name = 'account_status'
  ) then
    execute $fn$
      create or replace function public.is_admin()
      returns boolean
      language sql
      stable
      security definer
      set search_path = public
      as $body$
        select exists (
          select 1 from public.profiles p
          where p.id = auth.uid()
            and p.role in ('admin', 'super_admin')
            and p.account_status = 'active'
        );
      $body$;
    $fn$;
  end if;
end $$;

-- 6. Ensure site_settings RLS policies allow public read & admin write
alter table public.site_settings enable row level security;

drop policy if exists "public settings" on public.site_settings;
create policy "public settings"
  on public.site_settings for select using (true);

drop policy if exists "admin manage settings" on public.site_settings;
create policy "admin manage settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 7. Ensure Storage bucket 'property-images' exists (for Logo, Hero, About & property photos)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-images',
  'property-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "public read property images bucket" on storage.objects;
create policy "public read property images bucket"
  on storage.objects for select
  using (bucket_id = 'property-images');

drop policy if exists "admin upload property images bucket" on storage.objects;
create policy "admin upload property images bucket"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'property-images' and public.is_admin());

drop policy if exists "admin update property images bucket" on storage.objects;
create policy "admin update property images bucket"
  on storage.objects for update to authenticated
  using (bucket_id = 'property-images' and public.is_admin())
  with check (bucket_id = 'property-images' and public.is_admin());

drop policy if exists "admin delete property images bucket" on storage.objects;
create policy "admin delete property images bucket"
  on storage.objects for delete to authenticated
  using (bucket_id = 'property-images' and public.is_admin());

-- 8. Ensure distributed rate limiting table & RPC exist (serverless-safe on Netlify)
create table if not exists public.rate_limit_buckets (
  bucket_key text primary key,
  request_count int not null default 1,
  window_reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.rate_limit_buckets enable row level security;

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

-- 9. Reload PostgREST schema cache so new columns are visible immediately (prevents PGRST204)
notify pgrst, 'reload schema';

-- 10. Quick verification summary
select
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'site_settings' and column_name = 'translations'
  ) as site_settings_translations_ok,
  exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'properties' and column_name = 'translations'
  ) as properties_translations_ok,
  exists (
    select 1 from storage.buckets where id = 'property-images' and public = true
  ) as storage_bucket_ok,
  exists (
    select 1 from public.site_settings where id = 1
  ) as site_settings_row_ok,
  to_regprocedure('public.consume_rate_limit(text,integer,integer)') is not null as rate_limit_rpc_ok;
