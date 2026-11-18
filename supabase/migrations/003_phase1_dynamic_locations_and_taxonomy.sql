-- NFAS IMMO — Migration 003 (Phase 1)
-- Dynamic Moroccan Geography Hierarchy & Dynamic Property Taxonomy Catalogs
-- Strictly additive & idempotent. Never relies on hardcoded frontend lists as the permanent source of truth.

create extension if not exists pgcrypto;

-- 1. Hierarchical Moroccan Locations
-- Hierarchy: region -> province_prefecture -> city_commune -> neighborhood
create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.locations(id) on delete restrict,
  location_type text not null
    check (location_type in ('region', 'province_prefecture', 'city_commune', 'neighborhood')),
  name_ar text not null,
  name_fr text not null default '',
  slug text not null unique,
  code text not null unique,
  country_code text not null default 'MA' check (char_length(country_code) = 2),
  is_active boolean not null default true,
  is_archived boolean not null default false,
  sort_order int not null default 0,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_locations_parent_type
  on public.locations(parent_id, location_type, sort_order asc);

create index if not exists idx_locations_type_active
  on public.locations(location_type, is_active, is_archived, sort_order asc);

drop trigger if exists trg_locations_updated_at on public.locations;
create trigger trg_locations_updated_at
  before update on public.locations
  for each row execute function public.set_updated_at();

-- Validate hierarchy integrity (region has no parent; children cannot be self-parented)
create or replace function public.validate_location_hierarchy()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  parent_type text;
begin
  if new.parent_id is not null and new.parent_id = new.id then
    raise exception 'Location cannot be its own parent.';
  end if;

  if new.location_type = 'region' and new.parent_id is not null then
    raise exception 'Region cannot have a parent location.';
  end if;

  if new.parent_id is not null then
    select l.location_type into parent_type
      from public.locations l
      where l.id = new.parent_id;

    if parent_type is null then
      raise exception 'Parent location does not exist.';
    end if;

    if new.location_type = 'province_prefecture' and parent_type <> 'region' then
      raise exception 'Province/Prefecture parent must be a region.';
    end if;

    if new.location_type = 'city_commune' and parent_type not in ('province_prefecture', 'region') then
      raise exception 'City/Commune parent must be a province_prefecture or region.';
    end if;

    if new.location_type = 'neighborhood' and parent_type <> 'city_commune' then
      raise exception 'Neighborhood parent must be a city_commune.';
    end if;
  end if;

  if new.is_archived then
    new.is_active := false;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_locations_validate_hierarchy on public.locations;
create trigger trg_locations_validate_hierarchy
  before insert or update on public.locations
  for each row execute function public.validate_location_hierarchy();

-- Attach FK from agent_profiles.location_id to public.locations(id) safely
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'agent_profiles_location_id_fkey'
  ) then
    alter table public.agent_profiles
      add constraint agent_profiles_location_id_fkey
      foreign key (location_id) references public.locations(id) on delete restrict;
  end if;
end $$;

-- 2. Dynamic Property Types (stable machine codes independent of translated display labels)
create table if not exists public.property_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name_ar text not null,
  name_fr text not null default '',
  legacy_labels text[] not null default '{}',
  is_active boolean not null default true,
  is_archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_types_active_order
  on public.property_types(is_active, is_archived, sort_order asc);

drop trigger if exists trg_property_types_updated_at on public.property_types;
create trigger trg_property_types_updated_at
  before update on public.property_types
  for each row execute function public.set_updated_at();

-- 3. Dynamic Property Usages
create table if not exists public.property_usages (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name_ar text not null,
  name_fr text not null default '',
  is_active boolean not null default true,
  is_archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_property_usages_active_order
  on public.property_usages(is_active, is_archived, sort_order asc);

drop trigger if exists trg_property_usages_updated_at on public.property_usages;
create trigger trg_property_usages_updated_at
  before update on public.property_usages
  for each row execute function public.set_updated_at();

-- 4. Dynamic Transaction Types
create table if not exists public.transaction_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9_]{1,49}$'),
  name_ar text not null,
  name_fr text not null default '',
  legacy_code text not null default '',
  is_active boolean not null default true,
  is_archived boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_transaction_types_active_order
  on public.transaction_types(is_active, is_archived, sort_order asc);

drop trigger if exists trg_transaction_types_updated_at on public.transaction_types;
create trigger trg_transaction_types_updated_at
  before update on public.transaction_types
  for each row execute function public.set_updated_at();

-- 5. Seed the 12 Official Moroccan Regions
insert into public.locations (location_type, name_ar, name_fr, slug, code, country_code, sort_order) values
  ('region', 'طنجة - تطوان - الحسيمة', 'Tanger-Tétouan-Al Hoceïma', 'tanger-tetouan-al-hoceima', 'MA-01', 'MA', 1),
  ('region', 'الشرق', 'Oriental', 'oriental', 'MA-02', 'MA', 2),
  ('region', 'فاس - مكناس', 'Fès-Meknès', 'fes-meknes', 'MA-03', 'MA', 3),
  ('region', 'الرباط - سلا - القنيطرة', 'Rabat-Salé-Kénitra', 'rabat-sale-kenitra', 'MA-04', 'MA', 4),
  ('region', 'بني ملال - خنيفرة', 'Béni Mellal-Khénifra', 'beni-mellal-khenifra', 'MA-05', 'MA', 5),
  ('region', 'الدار البيضاء - سطات', 'Casablanca-Settat', 'casablanca-settat', 'MA-06', 'MA', 6),
  ('region', 'مراكش - آسفي', 'Marrakech-Safi', 'marrakech-safi', 'MA-07', 'MA', 7),
  ('region', 'درعة - تافيلالت', 'Drâa-Tafilalet', 'draa-tafilalet', 'MA-08', 'MA', 8),
  ('region', 'سوس - ماسة', 'Souss-Massa', 'souss-massa', 'MA-09', 'MA', 9),
  ('region', 'كلميم - واد نون', 'Guelmim-Oued Noun', 'guelmim-oued-noun', 'MA-10', 'MA', 10),
  ('region', 'العيون - الساقية الحمراء', 'Laâyoune-Sakia El Hamra', 'laayoune-sakia-el-hamra', 'MA-11', 'MA', 11),
  ('region', 'الداخلة - وادي الذهب', 'Dakhla-Oued Ed-Dahab', 'dakhla-oued-ed-dahab', 'MA-12', 'MA', 12)
on conflict (code) do nothing;

-- 6. Seed verified Provinces/Prefectures for existing NFAS IMMO cities
insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order)
select id, 'province_prefecture', 'إقليم بنسليمان', 'Province de Benslimane', 'province-benslimane', 'MA-06-BENSLIMANE', 'MA', 1
from public.locations where code = 'MA-06'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order)
select id, 'province_prefecture', 'عمالة الدار البيضاء', 'Préfecture de Casablanca', 'prefecture-casablanca', 'MA-06-CASABLANCA', 'MA', 2
from public.locations where code = 'MA-06'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order)
select id, 'province_prefecture', 'عمالة المحمدية', 'Préfecture de Mohammedia', 'prefecture-mohammedia', 'MA-06-MOHAMMEDIA', 'MA', 3
from public.locations where code = 'MA-06'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order)
select id, 'province_prefecture', 'عمالة الرباط', 'Préfecture de Rabat', 'prefecture-rabat', 'MA-04-RABAT', 'MA', 1
from public.locations where code = 'MA-04'
on conflict (code) do nothing;

-- 7. Migrate existing cities from lib/morocco.ts into hierarchical locations
insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'بنسليمان', 'Benslimane', 'benslimane', 'CITY-BENSLIMANE', 'MA', 1, 33.6167, -7.1167
from public.locations where code = 'MA-06-BENSLIMANE'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'المنصورية', 'El Mansouria', 'el-mansouria', 'CITY-MANSOURIA', 'MA', 2, 33.7436, -7.3025
from public.locations where code = 'MA-06-BENSLIMANE'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'بوزنيقة', 'Bouznika', 'bouznika', 'CITY-BOUZNIKA', 'MA', 3, 33.7894, -7.1597
from public.locations where code = 'MA-06-BENSLIMANE'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'الدار البيضاء', 'Casablanca', 'casablanca', 'CITY-CASABLANCA', 'MA', 4, 33.5731, -7.5898
from public.locations where code = 'MA-06-CASABLANCA'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'المحمدية', 'Mohammedia', 'mohammedia', 'CITY-MOHAMMEDIA', 'MA', 5, 33.6866, -7.3829
from public.locations where code = 'MA-06-MOHAMMEDIA'
on conflict (code) do nothing;

insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order, latitude, longitude)
select id, 'city_commune', 'الرباط', 'Rabat', 'rabat', 'CITY-RABAT', 'MA', 6, 34.0209, -6.8416
from public.locations where code = 'MA-04-RABAT'
on conflict (code) do nothing;

-- 8. Migrate existing neighborhoods from lib/morocco.ts
with nh_seed(city_code, name_ar, name_fr, slug, code, sort_order) as (
  values
    ('CITY-BENSLIMANE', 'وسط المدينة', 'Centre-ville', 'benslimane-centre-ville', 'NH-BENSLIMANE-CENTRE', 1),
    ('CITY-BENSLIMANE', 'حي الأمل', 'Hay Al Amal', 'benslimane-hay-al-amal', 'NH-BENSLIMANE-AMAL', 2),
    ('CITY-BENSLIMANE', 'طريق الغابة', 'Route de la Forêt', 'benslimane-route-foret', 'NH-BENSLIMANE-FORET', 3),
    ('CITY-BENSLIMANE', 'حي السلام', 'Hay Salam', 'benslimane-hay-salam', 'NH-BENSLIMANE-SALAM', 4),
    ('CITY-MANSOURIA', 'شاطئ المنصورية', 'Plage El Mansouria', 'mansouria-plage', 'NH-MANSOURIA-PLAGE', 1),
    ('CITY-MANSOURIA', 'حي النخيل', 'Hay Nakhil', 'mansouria-hay-nakhil', 'NH-MANSOURIA-NAKHIL', 2),
    ('CITY-MANSOURIA', 'الإقامات الساحلية', 'Résidences Côtières', 'mansouria-residences', 'NH-MANSOURIA-RESIDENCES', 3),
    ('CITY-MANSOURIA', 'عين تكي', 'Aïn Tekki', 'mansouria-ain-tekki', 'NH-MANSOURIA-AIN-TEKKI', 4),
    ('CITY-BOUZNIKA', 'بوزنيقة باي', 'Bouznika Bay', 'bouznika-bay', 'NH-BOUZNIKA-BAY', 1),
    ('CITY-BOUZNIKA', 'حي الرياض', 'Hay Riad', 'bouznika-hay-riad', 'NH-BOUZNIKA-RIAD', 2),
    ('CITY-BOUZNIKA', 'وسط المدينة', 'Centre-ville', 'bouznika-centre-ville', 'NH-BOUZNIKA-CENTRE', 3),
    ('CITY-BOUZNIKA', 'الشراط', 'Cherrat', 'bouznika-cherrat', 'NH-BOUZNIKA-CHERRAT', 4),
    ('CITY-CASABLANCA', 'أنفا', 'Anfa', 'casablanca-anfa', 'NH-CASABLANCA-ANFA', 1),
    ('CITY-CASABLANCA', 'المعاريف', 'Maârif', 'casablanca-maarif', 'NH-CASABLANCA-MAARIF', 2),
    ('CITY-CASABLANCA', 'دار بوعزة', 'Dar Bouazza', 'casablanca-dar-bouazza', 'NH-CASABLANCA-DAR-BOUAZZA', 3),
    ('CITY-CASABLANCA', 'عين الذئاب', 'Aïn Diab', 'casablanca-ain-diab', 'NH-CASABLANCA-AIN-DIAB', 4),
    ('CITY-MOHAMMEDIA', 'المونيكا', 'Monica', 'mohammedia-monica', 'NH-MOHAMMEDIA-MONICA', 1),
    ('CITY-MOHAMMEDIA', 'البارك', 'Le Parc', 'mohammedia-parc', 'NH-MOHAMMEDIA-PARC', 2),
    ('CITY-MOHAMMEDIA', 'العالية', 'El Alia', 'mohammedia-el-alia', 'NH-MOHAMMEDIA-ALIA', 3),
    ('CITY-MOHAMMEDIA', 'الشاطئ', 'La Plage', 'mohammedia-plage', 'NH-MOHAMMEDIA-PLAGE', 4),
    ('CITY-RABAT', 'أكدال', 'Agdal', 'rabat-agdal', 'NH-RABAT-AGDAL', 1),
    ('CITY-RABAT', 'حي الرياض', 'Hay Riad', 'rabat-hay-riad', 'NH-RABAT-RIAD', 2),
    ('CITY-RABAT', 'السويسي', 'Souissi', 'rabat-souissi', 'NH-RABAT-SOUISSI', 3),
    ('CITY-RABAT', 'حسان', 'Hassan', 'rabat-hassan', 'NH-RABAT-HASSAN', 4)
)
insert into public.locations (parent_id, location_type, name_ar, name_fr, slug, code, country_code, sort_order)
select l.id, 'neighborhood', s.name_ar, s.name_fr, s.slug, s.code, 'MA', s.sort_order
from nh_seed s
join public.locations l on l.code = s.city_code
on conflict (code) do nothing;

-- 9. Seed Canonical Property Types (17 initial types)
insert into public.property_types (code, name_ar, name_fr, legacy_labels, sort_order) values
  ('apartment', 'شقة', 'Appartement', array['شقق سكنية', 'شقة'], 1),
  ('studio', 'ستوديو', 'Studio', array['ستوديو'], 2),
  ('duplex', 'دوبلكس', 'Duplex', array['دوبلكس'], 3),
  ('house', 'منزل', 'Maison', array['منزل', 'دار'], 4),
  ('villa', 'فيلا', 'Villa', array['فلل ومنازل', 'فيلا'], 5),
  ('riad', 'رياض', 'Riad', array['رياض'], 6),
  ('building', 'عمارة', 'Immeuble', array['عمارة'], 7),
  ('buildable_land', 'أرض صالحة للبناء', 'Terrain constructible', array['أراضٍ', 'أرض', 'أرض صالحة للبناء'], 8),
  ('agricultural_land', 'أرض فلاحية', 'Terrain agricole', array['فلاحي', 'أرض فلاحية'], 9),
  ('farm', 'ضيعة فلاحية', 'Ferme', array['ضيعة فلاحية', 'فيرمة'], 10),
  ('commercial_premises', 'محل تجاري', 'Local commercial', array['تجاري', 'محل تجاري'], 11),
  ('office', 'مكتب', 'Bureau', array['مكتب'], 12),
  ('warehouse', 'مستودع', 'Entrepôt', array['مستودع'], 13),
  ('industrial', 'عقار صناعي', 'Local industriel', array['صناعي', 'عقار صناعي'], 14),
  ('garage', 'مرآب (كراج)', 'Garage', array['مرآب', 'كراج'], 15),
  ('parking', 'موقف سيارات', 'Parking', array['موقف سيارات'], 16),
  ('other', 'أخرى', 'Autre', array['أخرى'], 17)
on conflict (code) do nothing;

-- 10. Seed Canonical Property Usages (8 initial categories)
insert into public.property_usages (code, name_ar, name_fr, sort_order) values
  ('residential', 'سكني', 'Résidentiel', 1),
  ('commercial', 'تجاري', 'Commercial', 2),
  ('professional', 'مهني', 'Professionnel', 3),
  ('industrial', 'صناعي', 'Industriel', 4),
  ('agricultural', 'فلاحي', 'Agricole', 5),
  ('tourist', 'سياحي', 'Touristique', 6),
  ('mixed', 'مختلط', 'Mixte', 7),
  ('unspecified', 'غير محدد', 'Non spécifié', 8)
on conflict (code) do nothing;

-- 11. Seed Canonical Transaction Types (3 initial options)
insert into public.transaction_types (code, name_ar, name_fr, legacy_code, sort_order) values
  ('sale', 'للبيع', 'Vente', 'sale', 1),
  ('long_term_rent', 'للكراء طويل الأمد', 'Location longue durée', 'rent', 2),
  ('seasonal_rent', 'للكراء الموسمي', 'Location saisonnière', 'rent', 3)
on conflict (code) do nothing;
