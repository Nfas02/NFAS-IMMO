-- NFAS IMMO Complete PostgreSQL Schema (Supabase)
-- Safe to run idempotently on a fresh or existing Supabase project.

create extension if not exists pgcrypto;

-- 1. User Profiles (linked to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null unique,
  role text not null default 'client' check (role in ('admin', 'agent', 'client')),
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'pending')),
  created_at timestamptz not null default now()
);

-- 2. Property Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

-- 3. Properties
create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  property_type text not null default 'فيلا',
  transaction_type text not null default 'sale' check (transaction_type in ('sale', 'rent')),
  price numeric(14, 2) not null check (price >= 0),
  currency text not null default 'MAD',
  city text not null,
  neighborhood text not null default '',
  address text not null default '',
  surface_area numeric(10, 2) not null default 0 check (surface_area >= 0),
  bedrooms int not null default 0 check (bedrooms >= 0),
  bathrooms int not null default 0 check (bathrooms >= 0),
  features text[] not null default '{}',
  amenities text[] not null default '{}',
  images text[] not null default '{}',
  latitude double precision,
  longitude double precision,
  status text not null default 'draft' check (status in ('draft', 'published', 'sold', 'rented', 'unavailable', 'archived')),
  is_demo boolean not null default false,
  featured boolean not null default false,
  verified boolean not null default false,
  category_id uuid references public.categories(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Property Images (relational ordering & storage metadata)
create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null default '',
  url text not null,
  alt_text text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 5. Customer & Owner Inquiries
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  email text not null default '',
  phone text not null,
  property_id uuid references public.properties(id) on delete set null,
  property_title text not null default '',
  message text not null default '',
  inquiry_type text not null default 'general' check (inquiry_type in ('general', 'buy', 'rent', 'sell', 'lease_out')),
  status text not null default 'new' check (status in ('new', 'contacted', 'in_progress', 'completed', 'archived')),
  property_type text not null default '',
  city text not null default '',
  neighborhood text not null default '',
  surface_area numeric(10, 2),
  asking_price numeric(14, 2),
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Favorites (supports authenticated users and anonymous browser tokens)
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  session_token text,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint favorites_owner_check check (user_id is not null or session_token is not null)
);

-- 7. Site Settings (singleton row)
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  agency_name text not null default 'NFAS IMMO',
  phone text not null default '+212 6 00 00 00 00',
  whatsapp text not null default '212600000000',
  email text not null default 'contact@nfas-immo.ma',
  address text not null default 'بنسليمان، المغرب',
  hero_title text not null default 'نجد لك المكان الذي يليق بتطلعاتك',
  hero_subtitle text not null default 'مواكبة عقارية موثوقة لاكتشاف الفلل، الشقق، والأراضي المختارة في بنسليمان والمناطق الساحلية.',
  seo_title text not null default 'NFAS IMMO | عقارات بنسليمان والمناطق المجاورة',
  seo_description text not null default 'منصة NFAS IMMO العقارية في المغرب: فلل، شقق، أراضٍ، واستشارات عقارية واضحة في بنسليمان، المنصورية، بوزنيقة، والدار البيضاء.',
  translations jsonb not null default '{}'::jsonb check (jsonb_typeof(translations) = 'object'),
  updated_at timestamptz not null default now()
);

-- 8. Testimonials
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quote text not null,
  role text not null default '',
  is_placeholder boolean not null default true,
  sort_order int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

-- Indexes for filtering, sorting, and joins
create index if not exists idx_properties_status_featured on public.properties(status, featured desc, created_at desc);
create index if not exists idx_properties_city_tx_type on public.properties(city, transaction_type, property_type);
create index if not exists idx_properties_price on public.properties(price);
create index if not exists idx_property_images_property_order on public.property_images(property_id, sort_order asc);
create index if not exists idx_inquiries_status_created on public.inquiries(status, created_at desc);
create index if not exists idx_favorites_user on public.favorites(user_id);
create index if not exists idx_favorites_session on public.favorites(session_token);
create unique index if not exists uq_favorites_user_property on public.favorites(user_id, property_id) where user_id is not null;
create unique index if not exists uq_favorites_session_property on public.favorites(session_token, property_id) where session_token is not null;

-- Updated_at trigger function
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_properties_updated_at on public.properties;
create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

drop trigger if exists trg_inquiries_updated_at on public.inquiries;
create trigger trg_inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.inquiries enable row level security;
alter table public.favorites enable row level security;
alter table public.site_settings enable row level security;
alter table public.testimonials enable row level security;

-- Helper function for admin verification (security definer avoids RLS recursion)
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((auth.jwt()->'app_metadata'->>'role') = 'admin', false)
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin' and p.account_status = 'active'
    );
$$;

-- Public read policies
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

drop policy if exists "public settings" on public.site_settings;
create policy "public settings"
  on public.site_settings for select using (true);

drop policy if exists "public categories" on public.categories;
create policy "public categories"
  on public.categories for select using (true);

drop policy if exists "public testimonials" on public.testimonials;
create policy "public testimonials"
  on public.testimonials for select using (published = true);

-- Public lead submission (insert-only; no public read!)
drop policy if exists "anyone can submit inquiry" on public.inquiries;
create policy "anyone can submit inquiry"
  on public.inquiries for insert
  with check (char_length(customer_name) >= 2 and char_length(phone) >= 6);

-- Authenticated user self profile & favorites
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "users manage own favorites" on public.favorites;
create policy "users manage own favorites"
  on public.favorites for all to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Admin management policies
drop policy if exists "admin manage properties" on public.properties;
create policy "admin manage properties"
  on public.properties for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage property images" on public.property_images;
create policy "admin manage property images"
  on public.property_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage inquiries" on public.inquiries;
create policy "admin manage inquiries"
  on public.inquiries for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage settings" on public.site_settings;
create policy "admin manage settings"
  on public.site_settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage categories" on public.categories;
create policy "admin manage categories"
  on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manage testimonials" on public.testimonials;
create policy "admin manage testimonials"
  on public.testimonials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Seed defaults
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

insert into public.categories (name, slug) values
  ('فلل ومنازل', 'villas'),
  ('شقق سكنية', 'apartments'),
  ('أراضٍ', 'land'),
  ('فلاحي', 'agriculture'),
  ('تجاري', 'commercial')
on conflict (slug) do nothing;

-- Storage bucket for property images
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

drop policy if exists "public read property images bucket" on storage.objects;
create policy "public read property images bucket"
  on storage.objects for select
  using (bucket_id = 'property-images');

drop policy if exists "admin upload property images bucket" on storage.objects;
create policy "admin upload property images bucket"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'property-images' and public.is_admin());

drop policy if exists "admin delete property images bucket" on storage.objects;
create policy "admin delete property images bucket"
  on storage.objects for delete to authenticated
  using (bucket_id = 'property-images' and public.is_admin());
