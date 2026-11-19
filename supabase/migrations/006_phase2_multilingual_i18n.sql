-- NFAS IMMO — Migration 006 (Phase 2)
-- Multilingual I18N Support (Arabic default + French + English)
-- Strictly additive & idempotent. Preserves all existing columns, constraints, and data.

-- 1. Add English catalog labels to dynamic locations and taxonomy tables
alter table public.locations
  add column if not exists name_en text not null default '';

alter table public.property_types
  add column if not exists name_en text not null default '';

alter table public.property_usages
  add column if not exists name_en text not null default '';

alter table public.transaction_types
  add column if not exists name_en text not null default '';

-- 2. Add per-locale translations JSONB to properties and site_settings
alter table public.properties
  add column if not exists translations jsonb not null default '{}'::jsonb;

alter table public.properties
  drop constraint if exists properties_translations_object_check;

alter table public.properties
  add constraint properties_translations_object_check
  check (jsonb_typeof(translations) = 'object');

alter table public.site_settings
  add column if not exists translations jsonb not null default '{}'::jsonb;

alter table public.site_settings
  drop constraint if exists site_settings_translations_object_check;

alter table public.site_settings
  add constraint site_settings_translations_object_check
  check (jsonb_typeof(translations) = 'object');

-- 3. Seed official English names for Moroccan regions, provinces, cities, and neighborhoods
update public.locations set name_en = v.name_en
from (values
  ('MA-01', 'Tangier-Tetouan-Al Hoceima'),
  ('MA-02', 'Oriental'),
  ('MA-03', 'Fes-Meknes'),
  ('MA-04', 'Rabat-Sale-Kenitra'),
  ('MA-05', 'Beni Mellal-Khenifra'),
  ('MA-06', 'Casablanca-Settat'),
  ('MA-07', 'Marrakech-Safi'),
  ('MA-08', 'Draa-Tafilalet'),
  ('MA-09', 'Souss-Massa'),
  ('MA-10', 'Guelmim-Oued Noun'),
  ('MA-11', 'Laayoune-Sakia El Hamra'),
  ('MA-12', 'Dakhla-Oued Ed-Dahab'),
  ('MA-06-BENSLIMANE', 'Benslimane Province'),
  ('MA-06-CASABLANCA', 'Casablanca Prefecture'),
  ('MA-06-MOHAMMEDIA', 'Mohammedia Prefecture'),
  ('MA-04-RABAT', 'Rabat Prefecture'),
  ('CITY-BENSLIMANE', 'Benslimane'),
  ('CITY-MANSOURIA', 'El Mansouria'),
  ('CITY-BOUZNIKA', 'Bouznika'),
  ('CITY-CASABLANCA', 'Casablanca'),
  ('CITY-MOHAMMEDIA', 'Mohammedia'),
  ('CITY-RABAT', 'Rabat'),
  ('NH-BENSLIMANE-CENTRE', 'City Center'),
  ('NH-BENSLIMANE-AMAL', 'Hay Al Amal'),
  ('NH-BENSLIMANE-FORET', 'Forest Road'),
  ('NH-BENSLIMANE-SALAM', 'Hay Salam'),
  ('NH-MANSOURIA-PLAGE', 'El Mansouria Beach'),
  ('NH-MANSOURIA-NAKHIL', 'Hay Nakhil'),
  ('NH-MANSOURIA-RESIDENCES', 'Coastal Residences'),
  ('NH-MANSOURIA-AIN-TEKKI', 'Ain Tekki'),
  ('NH-BOUZNIKA-BAY', 'Bouznika Bay'),
  ('NH-BOUZNIKA-RIAD', 'Hay Riad'),
  ('NH-BOUZNIKA-CENTRE', 'City Center'),
  ('NH-BOUZNIKA-CHERRAT', 'Cherrat'),
  ('NH-CASABLANCA-ANFA', 'Anfa'),
  ('NH-CASABLANCA-MAARIF', 'Maarif'),
  ('NH-CASABLANCA-DAR-BOUAZZA', 'Dar Bouazza'),
  ('NH-CASABLANCA-AIN-DIAB', 'Ain Diab'),
  ('NH-MOHAMMEDIA-MONICA', 'Monica'),
  ('NH-MOHAMMEDIA-PARC', 'Le Parc'),
  ('NH-MOHAMMEDIA-ALIA', 'El Alia'),
  ('NH-MOHAMMEDIA-PLAGE', 'La Plage'),
  ('NH-RABAT-AGDAL', 'Agdal'),
  ('NH-RABAT-RIAD', 'Hay Riad'),
  ('NH-RABAT-SOUISSI', 'Souissi'),
  ('NH-RABAT-HASSAN', 'Hassan')
) as v(code, name_en)
where public.locations.code = v.code
  and (public.locations.name_en is null or public.locations.name_en = '');

-- 4. Seed English names for property_types, property_usages, and transaction_types
update public.property_types set name_en = v.name_en
from (values
  ('apartment', 'Apartment'),
  ('studio', 'Studio'),
  ('duplex', 'Duplex'),
  ('house', 'House'),
  ('villa', 'Villa'),
  ('riad', 'Riad'),
  ('building', 'Building'),
  ('buildable_land', 'Buildable Land'),
  ('agricultural_land', 'Agricultural Land'),
  ('farm', 'Farm'),
  ('commercial_premises', 'Commercial Premises'),
  ('office', 'Office'),
  ('warehouse', 'Warehouse'),
  ('industrial', 'Industrial Property'),
  ('garage', 'Garage'),
  ('parking', 'Parking'),
  ('other', 'Other')
) as v(code, name_en)
where public.property_types.code = v.code
  and (public.property_types.name_en is null or public.property_types.name_en = '');

update public.property_usages set name_en = v.name_en
from (values
  ('residential', 'Residential'),
  ('commercial', 'Commercial'),
  ('professional', 'Professional'),
  ('industrial', 'Industrial'),
  ('agricultural', 'Agricultural'),
  ('tourist', 'Tourist'),
  ('mixed', 'Mixed'),
  ('unspecified', 'Unspecified')
) as v(code, name_en)
where public.property_usages.code = v.code
  and (public.property_usages.name_en is null or public.property_usages.name_en = '');

update public.transaction_types set name_en = v.name_en
from (values
  ('sale', 'For Sale'),
  ('long_term_rent', 'Long-Term Rent'),
  ('seasonal_rent', 'Seasonal Rent')
) as v(code, name_en)
where public.transaction_types.code = v.code
  and (public.transaction_types.name_en is null or public.transaction_types.name_en = '');

-- 5. Keep approve_property_revision RPC synced with optional translations JSONB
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
    translations = case when payload ? 'translations' and jsonb_typeof(payload->'translations') = 'object' then payload->'translations' else translations end,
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
