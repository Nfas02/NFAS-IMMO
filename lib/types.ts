export type Locale = 'ar' | 'fr' | 'en'

export type UserRole = 'client' | 'owner' | 'agent' | 'admin' | 'super_admin'

export type PublicRegistrableRole = 'client' | 'owner' | 'agent'

export type AccountStatus = 'active' | 'pending' | 'suspended' | 'banned'

export type AgentVerificationStatus =
  | 'unverified'
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'suspended'

export type TransactionType = 'sale' | 'rent'

export type CanonicalTransactionTypeCode =
  | 'sale'
  | 'long_term_rent'
  | 'seasonal_rent'
  | (string & {})

export type PropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'under_review'
  | 'changes_requested'
  | 'published'
  | 'rejected'
  | 'sold'
  | 'rented'
  | 'unavailable'
  | 'expired'
  | 'archived'

export type LocationVisibility = 'exact' | 'approximate' | 'city_only'

export type LocationType =
  | 'region'
  | 'province_prefecture'
  | 'city_commune'
  | 'neighborhood'

export type RevisionReviewStatus =
  | 'pending_review'
  | 'under_review'
  | 'changes_requested'
  | 'approved'
  | 'rejected'
  | 'cancelled'

export type InquiryType = 'general' | 'buy' | 'rent' | 'sell' | 'lease_out'

export type InquiryStatus =
  | 'new'
  | 'contacted'
  | 'in_progress'
  | 'completed'
  | 'archived'

export type StorageBackendMode = 'supabase' | 'local-demo'

export interface UserProfile {
  id: string
  full_name: string
  email: string
  phone: string
  whatsapp: string
  role: UserRole
  account_status: AccountStatus
  preferred_locale: Locale
  avatar_url: string
  created_at: string
  updated_at: string
}

export interface AgentProfile {
  id: string
  user_id: string
  agency_name: string
  license_or_rc_number: string
  ice_number: string
  location_id: string | null
  city_label: string
  bio: string
  verification_status: AgentVerificationStatus
  verified_by: string | null
  verified_at: string | null
  rejection_reason: string
  created_at: string
  updated_at: string
}

export interface LocationNode {
  id: string
  parent_id: string | null
  location_type: LocationType
  name_ar: string
  name_fr: string
  name_en?: string
  slug: string
  code: string
  country_code: string
  is_active: boolean
  is_archived: boolean
  sort_order: number
  latitude: number | null
  longitude: number | null
  created_at: string
  updated_at: string
}

export interface PropertyTypeOption {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en?: string
  legacy_labels: string[]
  is_active: boolean
  is_archived: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PropertyUsageOption {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en?: string
  is_active: boolean
  is_archived: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface TransactionTypeOption {
  id: string
  code: string
  name_ar: string
  name_fr: string
  name_en?: string
  legacy_code: string
  is_active: boolean
  is_archived: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface DynamicCatalogData {
  locations: LocationNode[]
  propertyTypes: PropertyTypeOption[]
  propertyUsages: PropertyUsageOption[]
  transactionTypes: TransactionTypeOption[]
  mode: StorageBackendMode
}

export type FurnishedStatus = 'furnished' | 'semi_furnished' | 'unfurnished'

export type LegalTenure =
  | 'titre_foncier'
  | 'requisition'
  | 'melkia'
  | 'habous'
  | 'collective'
  | 'other'

export interface PropertySpecifications {
  bedrooms?: number | null
  bathrooms?: number | null
  floor?: number | null
  building_floors?: number | null
  elevator?: boolean | null
  parking?: boolean | null
  garden?: boolean | null
  pool?: boolean | null
  frontage_meters?: number | null
  agricultural_irrigation?: boolean | null
  well_available?: boolean | null
  electricity?: boolean | null
  three_phase_power?: boolean | null
  ceiling_height_meters?: number | null
  furnished_status?: FurnishedStatus | null
  legal_tenure?: LegalTenure | null
}

export interface PropertyImageRecord {
  id: string
  property_id: string
  storage_path: string
  url: string
  alt_text: string
  sort_order: number
}

export interface PropertyTranslationFields {
  title?: string
  description?: string
  address?: string
  features?: string[]
  amenities?: string[]
}

export type PropertyTranslations = Partial<Record<'fr' | 'en', PropertyTranslationFields>>

export interface Property {
  id: string
  slug: string
  title: string
  description: string
  property_type: string
  property_type_code?: string | null
  property_usage_code?: string | null
  transaction_type: TransactionType
  transaction_type_code?: string | null
  price: number
  currency: 'MAD'
  city: string
  neighborhood: string
  address: string
  location_id?: string | null
  region_id?: string | null
  province_id?: string | null
  city_id?: string | null
  neighborhood_id?: string | null
  location_visibility?: LocationVisibility
  surface_area: number
  bedrooms: number
  bathrooms: number
  features: string[]
  amenities: string[]
  specifications?: PropertySpecifications
  translations?: PropertyTranslations
  images: string[]
  latitude: number | null
  longitude: number | null
  status: PropertyStatus
  owner_id?: string | null
  publisher_role?: 'owner' | 'agent' | 'admin' | 'super_admin' | null
  published_at?: string | null
  expires_at?: string | null
  expiry_reminder_sent_at?: string | null
  renewed_at?: string | null
  renewal_count?: number
  last_approved_at?: string | null
  last_approved_by?: string | null
  rejection_reason?: string
  is_demo: boolean
  featured: boolean
  verified: boolean
  created_at: string
  updated_at: string
}

export interface PropertyRevision {
  id: string
  property_id: string
  submitted_by: string
  revision_payload: Partial<Property>
  review_status: RevisionReviewStatus
  reviewer_id: string | null
  reviewed_at: string | null
  reason: string
  created_at: string
  updated_at: string
}

export interface ModerationLog {
  id: string
  entity_type:
    | 'property'
    | 'property_revision'
    | 'agent_profile'
    | 'location'
    | 'taxonomy'
    | 'profile'
  entity_id: string
  property_id: string | null
  revision_id: string | null
  actor_id: string | null
  actor_role: string
  action: string
  previous_status: string
  new_status: string
  reason: string
  metadata: Record<string, unknown>
  created_at: string
}

export interface PropertySearchParams {
  q?: string
  type?: string
  usage?: string
  regionId?: string
  provinceId?: string
  cityId?: string
  neighborhoodId?: string
  city?: string
  neighborhood?: string
  transaction?: TransactionType | CanonicalTransactionTypeCode | ''
  minPrice?: number | null
  maxPrice?: number | null
  minArea?: number | null
  bedrooms?: number | null
  bathrooms?: number | null
  featured?: boolean
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'area_desc'
  page?: number
  limit?: number
}

export interface PaginatedPropertiesResponse {
  items: Property[]
  total: number
  page: number
  limit: number
  totalPages: number
  mode: StorageBackendMode
}

export interface Inquiry {
  id: string
  customer_name: string
  email: string
  phone: string
  property_id: string | null
  property_title: string
  message: string
  inquiry_type: InquiryType
  status: InquiryStatus
  property_type?: string
  region_id?: string | null
  province_id?: string | null
  city_id?: string | null
  neighborhood_id?: string | null
  city?: string
  neighborhood?: string
  surface_area?: number | null
  asking_price?: number | null
  images?: string[]
  created_at: string
  updated_at: string
}

export interface FooterPropertyLink {
  id: string
  label_ar: string
  label_fr?: string
  label_en?: string
  type_code?: string
  href?: string
  is_active: boolean
  sort_order: number
}

export interface SiteMediaAsset {
  url: string
  alt_ar?: string
  alt_fr?: string
  alt_en?: string
  caption_ar?: string
  caption_fr?: string
  caption_en?: string
}

export interface SiteMediaConfig {
  hero?: SiteMediaAsset
  about?: SiteMediaAsset
  default_property?: SiteMediaAsset
}

export interface SiteTextOverrides {
  hero_regions_line?: string
  hero_discover_cta?: string
  hero_contact_cta?: string
  featured_eyebrow?: string
  featured_title?: string
  featured_view_all?: string
  about_eyebrow?: string
  about_title?: string
  about_body?: string
  owner_eyebrow?: string
  owner_title?: string
  owner_subtitle?: string
  contact_eyebrow?: string
  contact_title?: string
  contact_subtitle?: string
  footer_description?: string
  footer_property_heading?: string
}

export interface SiteConfig {
  logo_url?: string
  logo_alt?: string
  media?: SiteMediaConfig
  footer_property_links?: FooterPropertyLink[]
  footer_links_customized?: boolean
  visible_property_type_codes?: string[] | null
  content?: Partial<Record<Locale, SiteTextOverrides>>
}

export interface SiteSettingsTranslationFields {
  agency_name?: string
  address?: string
  hero_title?: string
  hero_subtitle?: string
  seo_title?: string
  seo_description?: string
}

export type SiteSettingsTranslations = Partial<
  Record<'fr' | 'en', SiteSettingsTranslationFields>
> & {
  site_config?: SiteConfig
}

export interface SiteSettings {
  id: number
  agency_name: string
  phone: string
  whatsapp: string
  email: string
  address: string
  hero_title: string
  hero_subtitle: string
  seo_title: string
  seo_description: string
  translations?: SiteSettingsTranslations
  updated_at: string
}

export interface SuggestedLocation {
  region_id: string | null
  province_id: string | null
  city_id: string | null
  neighborhood_id: string | null
  city: string
  neighborhood: string
}

export interface Testimonial {
  id: string
  name: string
  quote: string
  role: string
  is_placeholder: boolean
  sort_order: number
  published: boolean
}

export interface AdminDashboardStats {
  totalProperties: number
  publishedProperties: number
  reviewProperties: number
  featuredProperties: number
  totalInquiries: number
  newInquiries: number
}

export interface MapPropertyMarker {
  id: string
  slug: string
  title: string
  property_type: string
  property_type_code?: string | null
  transaction_type: TransactionType
  transaction_type_code?: string | null
  price: number
  currency: 'MAD'
  city: string
  neighborhood: string
  city_id?: string | null
  neighborhood_id?: string | null
  translations?: PropertyTranslations
  location_visibility?: LocationVisibility
  surface_area: number
  bedrooms: number
  bathrooms: number
  cover_image: string
  latitude: number
  longitude: number
  status: PropertyStatus
  is_demo: boolean
  featured: boolean
  verified: boolean
}

export interface MapPropertiesFilters {
  regionId?: string
  provinceId?: string
  cityId?: string
  neighborhoodId?: string
  city?: string
  neighborhood?: string
  type?: string
  transaction?: TransactionType | CanonicalTransactionTypeCode | ''
  minPrice?: number | null
  maxPrice?: number | null
}

export interface MapPropertiesResponse {
  items: MapPropertyMarker[]
  total: number
  totalWithoutCoordinates: number
  mode: StorageBackendMode
}
