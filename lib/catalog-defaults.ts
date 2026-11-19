import { MOROCCO_CITY_VIEWPORT_CENTERS } from './geo'
import type {
  DynamicCatalogData,
  Locale,
  LocationNode,
  LocationType,
  PropertyTypeOption,
  PropertyUsageOption,
  SuggestedLocation,
  TransactionTypeOption,
} from './types'

const SEED_TS = '2026-01-01T00:00:00.000Z'

export const DEFAULT_LOCATION_EN_BY_CODE: Record<string, string> = {
  'MA-01': 'Tangier-Tetouan-Al Hoceima',
  'MA-02': 'Oriental',
  'MA-03': 'Fes-Meknes',
  'MA-04': 'Rabat-Sale-Kenitra',
  'MA-05': 'Beni Mellal-Khenifra',
  'MA-06': 'Casablanca-Settat',
  'MA-07': 'Marrakech-Safi',
  'MA-08': 'Draa-Tafilalet',
  'MA-09': 'Souss-Massa',
  'MA-10': 'Guelmim-Oued Noun',
  'MA-11': 'Laayoune-Sakia El Hamra',
  'MA-12': 'Dakhla-Oued Ed-Dahab',
  'MA-06-BENSLIMANE': 'Benslimane Province',
  'MA-06-CASABLANCA': 'Casablanca Prefecture',
  'MA-06-MOHAMMEDIA': 'Mohammedia Prefecture',
  'MA-04-RABAT': 'Rabat Prefecture',
  'CITY-BENSLIMANE': 'Benslimane',
  'CITY-MANSOURIA': 'El Mansouria',
  'CITY-BOUZNIKA': 'Bouznika',
  'CITY-CASABLANCA': 'Casablanca',
  'CITY-MOHAMMEDIA': 'Mohammedia',
  'CITY-RABAT': 'Rabat',
  'NH-BENSLIMANE-CENTRE': 'City Center',
  'NH-BENSLIMANE-AMAL': 'Hay Al Amal',
  'NH-BENSLIMANE-FORET': 'Forest Road',
  'NH-BENSLIMANE-SALAM': 'Hay Salam',
  'NH-MANSOURIA-PLAGE': 'El Mansouria Beach',
  'NH-MANSOURIA-NAKHIL': 'Hay Nakhil',
  'NH-MANSOURIA-RESIDENCES': 'Coastal Residences',
  'NH-MANSOURIA-AIN-TEKKI': 'Ain Tekki',
  'NH-BOUZNIKA-BAY': 'Bouznika Bay',
  'NH-BOUZNIKA-RIAD': 'Hay Riad',
  'NH-BOUZNIKA-CENTRE': 'City Center',
  'NH-BOUZNIKA-CHERRAT': 'Cherrat',
  'NH-CASABLANCA-ANFA': 'Anfa',
  'NH-CASABLANCA-MAARIF': 'Maarif',
  'NH-CASABLANCA-DAR-BOUAZZA': 'Dar Bouazza',
  'NH-CASABLANCA-AIN-DIAB': 'Ain Diab',
  'NH-MOHAMMEDIA-MONICA': 'Monica',
  'NH-MOHAMMEDIA-PARC': 'Le Parc',
  'NH-MOHAMMEDIA-ALIA': 'El Alia',
  'NH-MOHAMMEDIA-PLAGE': 'La Plage',
  'NH-RABAT-AGDAL': 'Agdal',
  'NH-RABAT-RIAD': 'Hay Riad',
  'NH-RABAT-SOUISSI': 'Souissi',
  'NH-RABAT-HASSAN': 'Hassan',
}

export const DEFAULT_PROPERTY_TYPE_EN_BY_CODE: Record<string, string> = {
  apartment: 'Apartment',
  studio: 'Studio',
  duplex: 'Duplex',
  house: 'House',
  villa: 'Villa',
  riad: 'Riad',
  building: 'Building',
  buildable_land: 'Buildable Land',
  agricultural_land: 'Agricultural Land',
  farm: 'Farm',
  commercial_premises: 'Commercial Premises',
  office: 'Office',
  warehouse: 'Warehouse',
  industrial: 'Industrial Property',
  garage: 'Garage',
  parking: 'Parking',
  other: 'Other',
}

export const DEFAULT_PROPERTY_USAGE_EN_BY_CODE: Record<string, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  professional: 'Professional',
  industrial: 'Industrial',
  agricultural: 'Agricultural',
  tourist: 'Tourist',
  mixed: 'Mixed',
  unspecified: 'Unspecified',
}

export const DEFAULT_TRANSACTION_TYPE_EN_BY_CODE: Record<string, string> = {
  sale: 'For Sale',
  long_term_rent: 'Long-Term Rent',
  seasonal_rent: 'Seasonal Rent',
}

export const DEFAULT_LOCATIONS: LocationNode[] = [
  // 12 Official Moroccan Regions
  { id: 'loc-reg-01', parent_id: null, location_type: 'region', name_ar: 'طنجة - تطوان - الحسيمة', name_fr: 'Tanger-Tétouan-Al Hoceïma', name_en: 'Tangier-Tetouan-Al Hoceima', slug: 'tanger-tetouan-al-hoceima', code: 'MA-01', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-02', parent_id: null, location_type: 'region', name_ar: 'الشرق', name_fr: 'Oriental', name_en: 'Oriental', slug: 'oriental', code: 'MA-02', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-03', parent_id: null, location_type: 'region', name_ar: 'فاس - مكناس', name_fr: 'Fès-Meknès', name_en: 'Fes-Meknes', slug: 'fes-meknes', code: 'MA-03', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-04', parent_id: null, location_type: 'region', name_ar: 'الرباط - سلا - القنيطرة', name_fr: 'Rabat-Salé-Kénitra', name_en: 'Rabat-Sale-Kenitra', slug: 'rabat-sale-kenitra', code: 'MA-04', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-05', parent_id: null, location_type: 'region', name_ar: 'بني ملال - خنيفرة', name_fr: 'Béni Mellal-Khénifra', name_en: 'Beni Mellal-Khenifra', slug: 'beni-mellal-khenifra', code: 'MA-05', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-06', parent_id: null, location_type: 'region', name_ar: 'الدار البيضاء - سطات', name_fr: 'Casablanca-Settat', name_en: 'Casablanca-Settat', slug: 'casablanca-settat', code: 'MA-06', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-07', parent_id: null, location_type: 'region', name_ar: 'مراكش - آسفي', name_fr: 'Marrakech-Safi', name_en: 'Marrakech-Safi', slug: 'marrakech-safi', code: 'MA-07', country_code: 'MA', is_active: true, is_archived: false, sort_order: 7, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-08', parent_id: null, location_type: 'region', name_ar: 'درعة - تافيلالت', name_fr: 'Drâa-Tafilalet', name_en: 'Draa-Tafilalet', slug: 'draa-tafilalet', code: 'MA-08', country_code: 'MA', is_active: true, is_archived: false, sort_order: 8, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-09', parent_id: null, location_type: 'region', name_ar: 'سوس - ماسة', name_fr: 'Souss-Massa', name_en: 'Souss-Massa', slug: 'souss-massa', code: 'MA-09', country_code: 'MA', is_active: true, is_archived: false, sort_order: 9, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-10', parent_id: null, location_type: 'region', name_ar: 'كلميم - واد نون', name_fr: 'Guelmim-Oued Noun', name_en: 'Guelmim-Oued Noun', slug: 'guelmim-oued-noun', code: 'MA-10', country_code: 'MA', is_active: true, is_archived: false, sort_order: 10, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-11', parent_id: null, location_type: 'region', name_ar: 'العيون - الساقية الحمراء', name_fr: 'Laâyoune-Sakia El Hamra', name_en: 'Laayoune-Sakia El Hamra', slug: 'laayoune-sakia-el-hamra', code: 'MA-11', country_code: 'MA', is_active: true, is_archived: false, sort_order: 11, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-12', parent_id: null, location_type: 'region', name_ar: 'الداخلة - وادي الذهب', name_fr: 'Dakhla-Oued Ed-Dahab', name_en: 'Dakhla-Oued Ed-Dahab', slug: 'dakhla-oued-ed-dahab', code: 'MA-12', country_code: 'MA', is_active: true, is_archived: false, sort_order: 12, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // Verified Provinces & Prefectures for migrated cities
  { id: 'loc-prov-benslimane', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم بنسليمان', name_fr: 'Province de Benslimane', name_en: 'Benslimane Province', slug: 'province-benslimane', code: 'MA-06-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-casablanca', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة الدار البيضاء', name_fr: 'Préfecture de Casablanca', name_en: 'Casablanca Prefecture', slug: 'prefecture-casablanca', code: 'MA-06-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-mohammedia', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة المحمدية', name_fr: 'Préfecture de Mohammedia', name_en: 'Mohammedia Prefecture', slug: 'prefecture-mohammedia', code: 'MA-06-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-rabat', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'عمالة الرباط', name_fr: 'Préfecture de Rabat', name_en: 'Rabat Prefecture', slug: 'prefecture-rabat', code: 'MA-04-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // Migrated Cities / Communes
  { id: 'loc-city-benslimane', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بنسليمان', name_fr: 'Benslimane', name_en: 'Benslimane', slug: 'benslimane', code: 'CITY-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: 33.6167, longitude: -7.1167, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mansouria', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'المنصورية', name_fr: 'El Mansouria', name_en: 'El Mansouria', slug: 'el-mansouria', code: 'CITY-MANSOURIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: 33.7436, longitude: -7.3025, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-bouznika', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بوزنيقة', name_fr: 'Bouznika', name_en: 'Bouznika', slug: 'bouznika', code: 'CITY-BOUZNIKA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: 33.7894, longitude: -7.1597, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-casablanca', parent_id: 'loc-prov-casablanca', location_type: 'city_commune', name_ar: 'الدار البيضاء', name_fr: 'Casablanca', name_en: 'Casablanca', slug: 'casablanca', code: 'CITY-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: 33.5731, longitude: -7.5898, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mohammedia', parent_id: 'loc-prov-mohammedia', location_type: 'city_commune', name_ar: 'المحمدية', name_fr: 'Mohammedia', name_en: 'Mohammedia', slug: 'mohammedia', code: 'CITY-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: 33.6866, longitude: -7.3829, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-rabat', parent_id: 'loc-prov-rabat', location_type: 'city_commune', name_ar: 'الرباط', name_fr: 'Rabat', name_en: 'Rabat', slug: 'rabat', code: 'CITY-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: 34.0209, longitude: -6.8416, created_at: SEED_TS, updated_at: SEED_TS },

  // Migrated Neighborhoods
  { id: 'loc-nh-bs-1', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'وسط المدينة', name_fr: 'Centre-ville', name_en: 'City Center', slug: 'benslimane-centre-ville', code: 'NH-BENSLIMANE-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-2', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'حي الأمل', name_fr: 'Hay Al Amal', name_en: 'Hay Al Amal', slug: 'benslimane-hay-al-amal', code: 'NH-BENSLIMANE-AMAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-3', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'طريق الغابة', name_fr: 'Route de la Forêt', name_en: 'Forest Road', slug: 'benslimane-route-foret', code: 'NH-BENSLIMANE-FORET', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-4', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'حي السلام', name_fr: 'Hay Salam', name_en: 'Hay Salam', slug: 'benslimane-hay-salam', code: 'NH-BENSLIMANE-SALAM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-mn-1', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'شاطئ المنصورية', name_fr: 'Plage El Mansouria', name_en: 'El Mansouria Beach', slug: 'mansouria-plage', code: 'NH-MANSOURIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-2', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'حي النخيل', name_fr: 'Hay Nakhil', name_en: 'Hay Nakhil', slug: 'mansouria-hay-nakhil', code: 'NH-MANSOURIA-NAKHIL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-3', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'الإقامات الساحلية', name_fr: 'Résidences Côtières', name_en: 'Coastal Residences', slug: 'mansouria-residences', code: 'NH-MANSOURIA-RESIDENCES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-4', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'عين تكي', name_fr: 'Aïn Tekki', name_en: 'Ain Tekki', slug: 'mansouria-ain-tekki', code: 'NH-MANSOURIA-AIN-TEKKI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-bz-1', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'بوزنيقة باي', name_fr: 'Bouznika Bay', name_en: 'Bouznika Bay', slug: 'bouznika-bay', code: 'NH-BOUZNIKA-BAY', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-2', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'حي الرياض', name_fr: 'Hay Riad', name_en: 'Hay Riad', slug: 'bouznika-hay-riad', code: 'NH-BOUZNIKA-RIAD', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-3', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'وسط المدينة', name_fr: 'Centre-ville', name_en: 'City Center', slug: 'bouznika-centre-ville', code: 'NH-BOUZNIKA-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-4', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'الشراط', name_fr: 'Cherrat', name_en: 'Cherrat', slug: 'bouznika-cherrat', code: 'NH-BOUZNIKA-CHERRAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-cs-1', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'أنفا', name_fr: 'Anfa', name_en: 'Anfa', slug: 'casablanca-anfa', code: 'NH-CASABLANCA-ANFA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-2', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'المعاريف', name_fr: 'Maârif', name_en: 'Maarif', slug: 'casablanca-maarif', code: 'NH-CASABLANCA-MAARIF', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-3', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'دار بوعزة', name_fr: 'Dar Bouazza', name_en: 'Dar Bouazza', slug: 'casablanca-dar-bouazza', code: 'NH-CASABLANCA-DAR-BOUAZZA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-4', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'عين الذئاب', name_fr: 'Aïn Diab', name_en: 'Ain Diab', slug: 'casablanca-ain-diab', code: 'NH-CASABLANCA-AIN-DIAB', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-mh-1', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'المونيكا', name_fr: 'Monica', name_en: 'Monica', slug: 'mohammedia-monica', code: 'NH-MOHAMMEDIA-MONICA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-2', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'البارك', name_fr: 'Le Parc', name_en: 'Le Parc', slug: 'mohammedia-parc', code: 'NH-MOHAMMEDIA-PARC', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-3', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'العالية', name_fr: 'El Alia', name_en: 'El Alia', slug: 'mohammedia-el-alia', code: 'NH-MOHAMMEDIA-ALIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-4', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'الشاطئ', name_fr: 'La Plage', name_en: 'La Plage', slug: 'mohammedia-plage', code: 'NH-MOHAMMEDIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-rb-1', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'أكدال', name_fr: 'Agdal', name_en: 'Agdal', slug: 'rabat-agdal', code: 'NH-RABAT-AGDAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-2', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حي الرياض', name_fr: 'Hay Riad', name_en: 'Hay Riad', slug: 'rabat-hay-riad', code: 'NH-RABAT-RIAD', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-3', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'السويسي', name_fr: 'Souissi', name_en: 'Souissi', slug: 'rabat-souissi', code: 'NH-RABAT-SOUISSI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-4', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حسان', name_fr: 'Hassan', name_en: 'Hassan', slug: 'rabat-hassan', code: 'NH-RABAT-HASSAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_PROPERTY_TYPES: PropertyTypeOption[] = [
  { id: 'pt-apartment', code: 'apartment', name_ar: 'شقة', name_fr: 'Appartement', name_en: 'Apartment', legacy_labels: ['شقق سكنية', 'شقة'], is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-studio', code: 'studio', name_ar: 'ستوديو', name_fr: 'Studio', name_en: 'Studio', legacy_labels: ['ستوديو'], is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-duplex', code: 'duplex', name_ar: 'دوبلكس', name_fr: 'Duplex', name_en: 'Duplex', legacy_labels: ['دوبلكس'], is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-house', code: 'house', name_ar: 'منزل', name_fr: 'Maison', name_en: 'House', legacy_labels: ['منزل', 'دار'], is_active: true, is_archived: false, sort_order: 4, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-villa', code: 'villa', name_ar: 'فيلا', name_fr: 'Villa', name_en: 'Villa', legacy_labels: ['فلل ومنازل', 'فيلا'], is_active: true, is_archived: false, sort_order: 5, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-riad', code: 'riad', name_ar: 'رياض', name_fr: 'Riad', name_en: 'Riad', legacy_labels: ['رياض'], is_active: true, is_archived: false, sort_order: 6, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-building', code: 'building', name_ar: 'عمارة', name_fr: 'Immeuble', name_en: 'Building', legacy_labels: ['عمارة'], is_active: true, is_archived: false, sort_order: 7, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-buildable-land', code: 'buildable_land', name_ar: 'أرض صالحة للبناء', name_fr: 'Terrain constructible', name_en: 'Buildable Land', legacy_labels: ['أراضٍ', 'أرض', 'أرض صالحة للبناء'], is_active: true, is_archived: false, sort_order: 8, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-agricultural-land', code: 'agricultural_land', name_ar: 'أرض فلاحية', name_fr: 'Terrain agricole', name_en: 'Agricultural Land', legacy_labels: ['فلاحي', 'أرض فلاحية'], is_active: true, is_archived: false, sort_order: 9, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-farm', code: 'farm', name_ar: 'ضيعة فلاحية', name_fr: 'Ferme', name_en: 'Farm', legacy_labels: ['ضيعة فلاحية', 'فيرمة'], is_active: true, is_archived: false, sort_order: 10, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-commercial', code: 'commercial_premises', name_ar: 'محل تجاري', name_fr: 'Local commercial', name_en: 'Commercial Premises', legacy_labels: ['تجاري', 'محل تجاري'], is_active: true, is_archived: false, sort_order: 11, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-office', code: 'office', name_ar: 'مكتب', name_fr: 'Bureau', name_en: 'Office', legacy_labels: ['مكتب'], is_active: true, is_archived: false, sort_order: 12, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-warehouse', code: 'warehouse', name_ar: 'مستودع', name_fr: 'Entrepôt', name_en: 'Warehouse', legacy_labels: ['مستودع'], is_active: true, is_archived: false, sort_order: 13, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-industrial', code: 'industrial', name_ar: 'عقار صناعي', name_fr: 'Local industriel', name_en: 'Industrial Property', legacy_labels: ['صناعي', 'عقار صناعي'], is_active: true, is_archived: false, sort_order: 14, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-garage', code: 'garage', name_ar: 'مرآب (كراج)', name_fr: 'Garage', name_en: 'Garage', legacy_labels: ['مرآب', 'كراج'], is_active: true, is_archived: false, sort_order: 15, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-parking', code: 'parking', name_ar: 'موقف سيارات', name_fr: 'Parking', name_en: 'Parking', legacy_labels: ['موقف سيارات'], is_active: true, is_archived: false, sort_order: 16, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-other', code: 'other', name_ar: 'أخرى', name_fr: 'Autre', name_en: 'Other', legacy_labels: ['أخرى'], is_active: true, is_archived: false, sort_order: 17, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_PROPERTY_USAGES: PropertyUsageOption[] = [
  { id: 'pu-residential', code: 'residential', name_ar: 'سكني', name_fr: 'Résidentiel', name_en: 'Residential', is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-commercial', code: 'commercial', name_ar: 'تجاري', name_fr: 'Commercial', name_en: 'Commercial', is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-professional', code: 'professional', name_ar: 'مهني', name_fr: 'Professionnel', name_en: 'Professional', is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-industrial', code: 'industrial', name_ar: 'صناعي', name_fr: 'Industriel', name_en: 'Industrial', is_active: true, is_archived: false, sort_order: 4, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-agricultural', code: 'agricultural', name_ar: 'فلاحي', name_fr: 'Agricole', name_en: 'Agricultural', is_active: true, is_archived: false, sort_order: 5, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-tourist', code: 'tourist', name_ar: 'سياحي', name_fr: 'Touristique', name_en: 'Tourist', is_active: true, is_archived: false, sort_order: 6, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-mixed', code: 'mixed', name_ar: 'مختلط', name_fr: 'Mixte', name_en: 'Mixed', is_active: true, is_archived: false, sort_order: 7, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-unspecified', code: 'unspecified', name_ar: 'غير محدد', name_fr: 'Non spécifié', name_en: 'Unspecified', is_active: true, is_archived: false, sort_order: 8, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_TRANSACTION_TYPES: TransactionTypeOption[] = [
  { id: 'tt-sale', code: 'sale', name_ar: 'للبيع', name_fr: 'Vente', name_en: 'For Sale', legacy_code: 'sale', is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'tt-long-term-rent', code: 'long_term_rent', name_ar: 'للكراء طويل الأمد', name_fr: 'Location longue durée', name_en: 'Long-Term Rent', legacy_code: 'rent', is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'tt-seasonal-rent', code: 'seasonal_rent', name_ar: 'للكراء الموسمي', name_fr: 'Location saisonnière', name_en: 'Seasonal Rent', legacy_code: 'rent', is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
]

export function buildDefaultCatalog(
  mode: 'supabase' | 'local-demo' = 'local-demo',
): DynamicCatalogData {
  return {
    locations: DEFAULT_LOCATIONS.map((item) => ({ ...item })),
    propertyTypes: DEFAULT_PROPERTY_TYPES.map((item) => ({
      ...item,
      legacy_labels: [...item.legacy_labels],
    })),
    propertyUsages: DEFAULT_PROPERTY_USAGES.map((item) => ({ ...item })),
    transactionTypes: DEFAULT_TRANSACTION_TYPES.map((item) => ({ ...item })),
    mode,
  }
}

export function filterActiveCatalog(catalog: DynamicCatalogData): DynamicCatalogData {
  return {
    locations: catalog.locations
      .filter((l) => l.is_active && !l.is_archived)
      .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar')),
    propertyTypes: catalog.propertyTypes
      .filter((t) => t.is_active && !t.is_archived)
      .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar')),
    propertyUsages: catalog.propertyUsages
      .filter((u) => u.is_active && !u.is_archived)
      .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar')),
    transactionTypes: catalog.transactionTypes
      .filter((tx) => tx.is_active && !tx.is_archived)
      .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar')),
    mode: catalog.mode,
  }
}

export function getLocationsByType(
  locations: LocationNode[],
  type: LocationType,
  parentId?: string | null,
): LocationNode[] {
  return locations
    .filter((loc) => {
      if (loc.location_type !== type) return false
      if (parentId !== undefined) {
        return loc.parent_id === parentId
      }
      return true
    })
    .sort((a, b) => a.sort_order - b.sort_order || a.name_ar.localeCompare(b.name_ar, 'ar'))
}

/**
 * Cascading hierarchy helpers:
 * Region -> Provinces/Prefectures -> Cities/Communes -> Neighborhoods
 */
export function getFilteredProvinces(
  locations: LocationNode[],
  regionId?: string | null,
): LocationNode[] {
  if (!regionId) {
    return getLocationsByType(locations, 'province_prefecture')
  }
  return getLocationsByType(locations, 'province_prefecture', regionId)
}

export function getFilteredCities(
  locations: LocationNode[],
  filters: { regionId?: string | null; provinceId?: string | null } = {},
): LocationNode[] {
  const allCities = getLocationsByType(locations, 'city_commune')
  if (filters.provinceId) {
    return allCities.filter((c) => c.parent_id === filters.provinceId)
  }
  if (filters.regionId) {
    const provinceIds = new Set(
      locations
        .filter(
          (l) =>
            l.location_type === 'province_prefecture' &&
            l.parent_id === filters.regionId,
        )
        .map((l) => l.id),
    )
    return allCities.filter(
      (c) =>
        c.parent_id === filters.regionId ||
        (c.parent_id !== null && provinceIds.has(c.parent_id)),
    )
  }
  return allCities
}

export function getFilteredNeighborhoods(
  locations: LocationNode[],
  filters: {
    cityId?: string | null
    cityNameAr?: string | null
    regionId?: string | null
    provinceId?: string | null
  } = {},
): LocationNode[] {
  const allNeighborhoods = getLocationsByType(locations, 'neighborhood')
  const scopedCities = getFilteredCities(locations, {
    regionId: filters.regionId,
    provinceId: filters.provinceId,
  })
  const scopedCityIds = new Set(scopedCities.map((c) => c.id))

  if (filters.cityId) {
    if (!scopedCityIds.has(filters.cityId)) return []
    return allNeighborhoods.filter((n) => n.parent_id === filters.cityId)
  }

  if (filters.cityNameAr) {
    const normalized = filters.cityNameAr.trim()
    const matchingCityIds = new Set(
      scopedCities
        .filter(
          (c) =>
            c.name_ar === normalized ||
            c.name_fr.toLowerCase() === normalized.toLowerCase() ||
            (c.name_en || '').toLowerCase() === normalized.toLowerCase(),
        )
        .map((c) => c.id),
    )
    if (matchingCityIds.size === 0) return []
    return allNeighborhoods.filter(
      (n) => n.parent_id !== null && matchingCityIds.has(n.parent_id),
    )
  }

  if (filters.provinceId || filters.regionId) {
    return allNeighborhoods.filter(
      (n) => n.parent_id !== null && scopedCityIds.has(n.parent_id),
    )
  }

  return allNeighborhoods
}

export function resolveLocationAncestry(
  locations: LocationNode[],
  locationId: string | null | undefined,
): {
  region_id: string | null
  province_id: string | null
  city_id: string | null
  neighborhood_id: string | null
} {
  const result = {
    region_id: null as string | null,
    province_id: null as string | null,
    city_id: null as string | null,
    neighborhood_id: null as string | null,
  }
  if (!locationId) return result

  const byId = new Map(locations.map((l) => [l.id, l]))
  let cursor = byId.get(locationId) || null
  const visited = new Set<string>()

  while (cursor && !visited.has(cursor.id)) {
    visited.add(cursor.id)
    if (cursor.location_type === 'neighborhood') result.neighborhood_id = cursor.id
    if (cursor.location_type === 'city_commune') result.city_id = cursor.id
    if (cursor.location_type === 'province_prefecture') result.province_id = cursor.id
    if (cursor.location_type === 'region') result.region_id = cursor.id
    cursor = cursor.parent_id ? byId.get(cursor.parent_id) || null : null
  }

  return result
}

export function resolveCityHierarchy(
  locations: LocationNode[],
  input: {
    cityId?: string | null
    cityName?: string | null
    provinceId?: string | null
    regionId?: string | null
  },
): {
  cityNode: LocationNode | null
  region_id: string | null
  province_id: string | null
  city_id: string | null
} {
  let cityNode: LocationNode | null = null
  if (input.cityId) {
    cityNode =
      locations.find(
        (l) => l.id === input.cityId && l.location_type === 'city_commune',
      ) || null
  } else if (input.cityName) {
    const clean = input.cityName.trim().toLowerCase()
    const scoped = getFilteredCities(locations, {
      regionId: input.regionId,
      provinceId: input.provinceId,
    })
    cityNode =
      scoped.find(
        (c) =>
          c.name_ar === input.cityName?.trim() ||
          c.name_fr.toLowerCase() === clean ||
          (c.name_en || '').toLowerCase() === clean ||
          c.slug.toLowerCase() === clean,
      ) || null
  }

  if (!cityNode) {
    return {
      cityNode: null,
      region_id: null,
      province_id: null,
      city_id: null,
    }
  }

  const ancestry = resolveLocationAncestry(locations, cityNode.id)
  return {
    cityNode,
    region_id: ancestry.region_id,
    province_id: ancestry.province_id,
    city_id: ancestry.city_id,
  }
}

function locationConflictMessage(locale: Locale = 'ar'): string {
  if (locale === 'fr') {
    return 'Incohérence dans la hiérarchie géographique sélectionnée (région, province, ville ou quartier).'
  }
  if (locale === 'en') {
    return 'Selected location hierarchy is inconsistent (region, province, city, or neighborhood mismatch).'
  }
  return 'عدم تطابق في التبعية الجغرافية المحددة (الجهة / الإقليم / المدينة / الحي).'
}

export function canonicalizePropertyLocation(
  locations: LocationNode[],
  input: {
    location_id?: string | null
    region_id?: string | null
    province_id?: string | null
    city_id?: string | null
    neighborhood_id?: string | null
    city?: string
    neighborhood?: string
  },
  locale: Locale = 'ar',
):
  | {
      valid: true
      location_id: string | null
      region_id: string | null
      province_id: string | null
      city_id: string | null
      neighborhood_id: string | null
      city: string
      neighborhood: string
    }
  | { valid: false; error: string } {
  const byId = new Map(locations.map((l) => [l.id, l]))

  const explicitRegionId = input.region_id || null
  const explicitProvinceId = input.province_id || null
  const explicitCityId = input.city_id || null
  const explicitNeighborhoodId = input.neighborhood_id || null

  if (explicitRegionId) {
    const reg = byId.get(explicitRegionId)
    if (!reg || reg.location_type !== 'region') {
      return { valid: false, error: locationConflictMessage(locale) }
    }
  }

  if (explicitProvinceId) {
    const prov = byId.get(explicitProvinceId)
    if (!prov || prov.location_type !== 'province_prefecture') {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    if (explicitRegionId && prov.parent_id !== explicitRegionId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
  }

  let resolvedCityNode: LocationNode | null = null
  if (explicitCityId) {
    const cityNode = byId.get(explicitCityId)
    if (!cityNode || cityNode.location_type !== 'city_commune') {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    const cityAncestry = resolveLocationAncestry(locations, cityNode.id)
    if (explicitProvinceId && cityAncestry.province_id !== explicitProvinceId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    if (explicitRegionId && cityAncestry.region_id !== explicitRegionId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    resolvedCityNode = cityNode
  }

  let resolvedNeighborhoodNode: LocationNode | null = null
  if (explicitNeighborhoodId) {
    const nhNode = byId.get(explicitNeighborhoodId)
    if (!nhNode || nhNode.location_type !== 'neighborhood') {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    const nhAncestry = resolveLocationAncestry(locations, nhNode.id)
    if (explicitCityId && nhAncestry.city_id !== explicitCityId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    if (explicitProvinceId && nhAncestry.province_id !== explicitProvinceId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    if (explicitRegionId && nhAncestry.region_id !== explicitRegionId) {
      return { valid: false, error: locationConflictMessage(locale) }
    }
    resolvedNeighborhoodNode = nhNode
    if (!resolvedCityNode && nhAncestry.city_id) {
      resolvedCityNode = byId.get(nhAncestry.city_id) || null
    }
  }

  const rawCityName = (input.city || '').trim()
  if (!resolvedCityNode && rawCityName) {
    // Try scoped match first, then global check for conflicts
    const scopedMatch = resolveCityHierarchy(locations, {
      cityName: rawCityName,
      provinceId: explicitProvinceId,
      regionId: explicitRegionId,
    }).cityNode

    if (scopedMatch) {
      resolvedCityNode = scopedMatch
    } else if (explicitProvinceId || explicitRegionId) {
      const globalMatch = resolveCityHierarchy(locations, {
        cityName: rawCityName,
      }).cityNode
      if (globalMatch) {
        return { valid: false, error: locationConflictMessage(locale) }
      }
    }
  }

  const rawNeighborhoodName = (input.neighborhood || '').trim()
  if (!resolvedNeighborhoodNode && rawNeighborhoodName && resolvedCityNode) {
    const cleanNh = rawNeighborhoodName.toLowerCase()
    const cityNeighborhoods = getFilteredNeighborhoods(locations, {
      cityId: resolvedCityNode.id,
    })
    resolvedNeighborhoodNode =
      cityNeighborhoods.find(
        (n) =>
          n.name_ar === rawNeighborhoodName ||
          n.name_fr.toLowerCase() === cleanNh ||
          (n.name_en || '').toLowerCase() === cleanNh,
      ) || null
  }

  const deepId =
    resolvedNeighborhoodNode?.id ||
    resolvedCityNode?.id ||
    explicitProvinceId ||
    explicitRegionId ||
    input.location_id ||
    null

  const deepAncestry = deepId
    ? resolveLocationAncestry(locations, deepId)
    : {
        region_id: null,
        province_id: null,
        city_id: null,
        neighborhood_id: null,
      }

  const finalRegionId = deepAncestry.region_id || explicitRegionId
  const finalProvinceId = deepAncestry.province_id || explicitProvinceId
  const finalCityId = deepAncestry.city_id || resolvedCityNode?.id || null
  const finalNeighborhoodId =
    deepAncestry.neighborhood_id || resolvedNeighborhoodNode?.id || null

  const finalCityName = resolvedCityNode?.name_ar || rawCityName
  const finalNeighborhoodName =
    resolvedNeighborhoodNode?.name_ar || rawNeighborhoodName

  return {
    valid: true,
    location_id:
      finalNeighborhoodId ||
      finalCityId ||
      finalProvinceId ||
      finalRegionId ||
      input.location_id ||
      null,
    region_id: finalRegionId,
    province_id: finalProvinceId,
    city_id: finalCityId,
    neighborhood_id: finalNeighborhoodId,
    city: finalCityName,
    neighborhood: finalNeighborhoodName,
  }
}

export function getCityCoordinates(
  locations: LocationNode[],
  input: { cityId?: string | null; cityName?: string | null },
): [number, number] | null {
  const { cityNode } = resolveCityHierarchy(locations, input)
  if (
    cityNode &&
    typeof cityNode.latitude === 'number' &&
    typeof cityNode.longitude === 'number' &&
    Number.isFinite(cityNode.latitude) &&
    Number.isFinite(cityNode.longitude)
  ) {
    return [cityNode.latitude, cityNode.longitude]
  }
  const key = cityNode?.name_ar || input.cityName?.trim() || ''
  return key && MOROCCO_CITY_VIEWPORT_CENTERS[key]
    ? MOROCCO_CITY_VIEWPORT_CENTERS[key]
    : null
}

function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function normalizeToken(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export function findNearestCatalogLocation(
  locations: LocationNode[],
  latitude: number,
  longitude: number,
  placeHints: string[] = [],
): SuggestedLocation | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null

  const activeCities = locations.filter(
    (l) => l.location_type === 'city_commune' && l.is_active && !l.is_archived,
  )
  const activeNeighborhoods = locations.filter(
    (l) => l.location_type === 'neighborhood' && l.is_active && !l.is_archived,
  )

  // 1. Score cities by distance first
  let nearestCity: LocationNode | null = null
  let nearestCityKm = Number.POSITIVE_INFINITY

  for (const city of activeCities) {
    const coords =
      city.latitude !== null && city.longitude !== null
        ? ([city.latitude, city.longitude] as [number, number])
        : MOROCCO_CITY_VIEWPORT_CENTERS[city.name_ar]
    if (!coords) continue
    const dist = haversineKm(latitude, longitude, coords[0], coords[1])
    if (dist < nearestCityKm) {
      nearestCityKm = dist
      nearestCity = city
    }
  }

  // 2. Refine via URL/HTML place hints if any match known catalog cities or neighborhoods
  const normalizedHints = placeHints.map(normalizeToken).filter(Boolean)
  let matchedNeighborhood: LocationNode | null = null

  if (normalizedHints.length > 0) {
    const hintText = normalizedHints.join(' ')

    // Try finding a city referenced in hints
    const hintCity = activeCities.find((c) => {
      const names = [c.name_ar, c.name_fr, c.name_en || '', c.slug].map(normalizeToken)
      return names.some((n) => n.length >= 3 && hintText.includes(n))
    })
    if (hintCity) {
      nearestCity = hintCity
      nearestCityKm = 0
    }

    // Try finding a neighborhood scoped to nearestCity (or globally if uniquely matched)
    const candidateNeighborhoods = nearestCity
      ? activeNeighborhoods.filter((n) => n.parent_id === nearestCity?.id)
      : activeNeighborhoods

    matchedNeighborhood =
      candidateNeighborhoods.find((n) => {
        const names = [n.name_ar, n.name_fr, n.name_en || ''].map(normalizeToken)
        return names.some((name) => name.length >= 3 && hintText.includes(name))
      }) || null

    if (matchedNeighborhood && !nearestCity && matchedNeighborhood.parent_id) {
      nearestCity =
        activeCities.find((c) => c.id === matchedNeighborhood?.parent_id) || null
    }
  }

  // Require reasonable Moroccan urban proximity (~45km) when no explicit city hint matched
  if (!nearestCity || nearestCityKm > 45) {
    return null
  }

  const ancestry = resolveLocationAncestry(
    locations,
    matchedNeighborhood?.id || nearestCity.id,
  )

  return {
    region_id: ancestry.region_id,
    province_id: ancestry.province_id,
    city_id: ancestry.city_id || nearestCity.id,
    neighborhood_id: matchedNeighborhood?.id || null,
    city: nearestCity.name_ar,
    neighborhood: matchedNeighborhood?.name_ar || '',
  }
}

export function matchesPropertyTypeFilter(
  property: { property_type: string; property_type_code?: string | null },
  filterValue: string,
  propertyTypes: PropertyTypeOption[],
): boolean {
  const clean = filterValue.trim()
  if (!clean) return true
  if (property.property_type === clean || property.property_type_code === clean) {
    return true
  }
  const matchedOption = propertyTypes.find(
    (pt) =>
      pt.code === clean ||
      pt.name_ar === clean ||
      pt.name_fr.toLowerCase() === clean.toLowerCase() ||
      (pt.name_en || '').toLowerCase() === clean.toLowerCase() ||
      pt.legacy_labels.includes(clean),
  )
  if (!matchedOption) return false
  return (
    property.property_type_code === matchedOption.code ||
    property.property_type === matchedOption.code ||
    property.property_type === matchedOption.name_ar ||
    matchedOption.legacy_labels.includes(property.property_type)
  )
}

export function matchesTransactionFilter(
  property: { transaction_type: string; transaction_type_code?: string | null },
  filterValue: string,
): boolean {
  const clean = filterValue.trim()
  if (!clean) return true
  if (
    property.transaction_type === clean ||
    property.transaction_type_code === clean
  ) {
    return true
  }
  if (clean === 'rent') {
    return (
      property.transaction_type === 'rent' ||
      property.transaction_type_code === 'long_term_rent' ||
      property.transaction_type_code === 'seasonal_rent'
    )
  }
  if (clean === 'long_term_rent') {
    return (
      property.transaction_type_code === 'long_term_rent' ||
      (!property.transaction_type_code && property.transaction_type === 'rent')
    )
  }
  return false
}
