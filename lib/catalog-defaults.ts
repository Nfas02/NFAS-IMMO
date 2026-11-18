import type {
  DynamicCatalogData,
  LocationNode,
  LocationType,
  PropertyTypeOption,
  PropertyUsageOption,
  TransactionTypeOption,
} from './types'

const SEED_TS = '2026-01-01T00:00:00.000Z'

export const DEFAULT_LOCATIONS: LocationNode[] = [
  // 12 Official Moroccan Regions
  { id: 'loc-reg-01', parent_id: null, location_type: 'region', name_ar: 'طنجة - تطوان - الحسيمة', name_fr: 'Tanger-Tétouan-Al Hoceïma', slug: 'tanger-tetouan-al-hoceima', code: 'MA-01', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-02', parent_id: null, location_type: 'region', name_ar: 'الشرق', name_fr: 'Oriental', slug: 'oriental', code: 'MA-02', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-03', parent_id: null, location_type: 'region', name_ar: 'فاس - مكناس', name_fr: 'Fès-Meknès', slug: 'fes-meknes', code: 'MA-03', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-04', parent_id: null, location_type: 'region', name_ar: 'الرباط - سلا - القنيطرة', name_fr: 'Rabat-Salé-Kénitra', slug: 'rabat-sale-kenitra', code: 'MA-04', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-05', parent_id: null, location_type: 'region', name_ar: 'بني ملال - خنيفرة', name_fr: 'Béni Mellal-Khénifra', slug: 'beni-mellal-khenifra', code: 'MA-05', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-06', parent_id: null, location_type: 'region', name_ar: 'الدار البيضاء - سطات', name_fr: 'Casablanca-Settat', slug: 'casablanca-settat', code: 'MA-06', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-07', parent_id: null, location_type: 'region', name_ar: 'مراكش - آسفي', name_fr: 'Marrakech-Safi', slug: 'marrakech-safi', code: 'MA-07', country_code: 'MA', is_active: true, is_archived: false, sort_order: 7, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-08', parent_id: null, location_type: 'region', name_ar: 'درعة - تافيلالت', name_fr: 'Drâa-Tafilalet', slug: 'draa-tafilalet', code: 'MA-08', country_code: 'MA', is_active: true, is_archived: false, sort_order: 8, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-09', parent_id: null, location_type: 'region', name_ar: 'سوس - ماسة', name_fr: 'Souss-Massa', slug: 'souss-massa', code: 'MA-09', country_code: 'MA', is_active: true, is_archived: false, sort_order: 9, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-10', parent_id: null, location_type: 'region', name_ar: 'كلميم - واد نون', name_fr: 'Guelmim-Oued Noun', slug: 'guelmim-oued-noun', code: 'MA-10', country_code: 'MA', is_active: true, is_archived: false, sort_order: 10, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-11', parent_id: null, location_type: 'region', name_ar: 'العيون - الساقية الحمراء', name_fr: 'Laâyoune-Sakia El Hamra', slug: 'laayoune-sakia-el-hamra', code: 'MA-11', country_code: 'MA', is_active: true, is_archived: false, sort_order: 11, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-reg-12', parent_id: null, location_type: 'region', name_ar: 'الداخلة - وادي الذهب', name_fr: 'Dakhla-Oued Ed-Dahab', slug: 'dakhla-oued-ed-dahab', code: 'MA-12', country_code: 'MA', is_active: true, is_archived: false, sort_order: 12, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // Verified Provinces & Prefectures for migrated cities
  { id: 'loc-prov-benslimane', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم بنسليمان', name_fr: 'Province de Benslimane', slug: 'province-benslimane', code: 'MA-06-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-casablanca', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة الدار البيضاء', name_fr: 'Préfecture de Casablanca', slug: 'prefecture-casablanca', code: 'MA-06-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-mohammedia', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة المحمدية', name_fr: 'Préfecture de Mohammedia', slug: 'prefecture-mohammedia', code: 'MA-06-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-rabat', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'عمالة الرباط', name_fr: 'Préfecture de Rabat', slug: 'prefecture-rabat', code: 'MA-04-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // Migrated Cities / Communes
  { id: 'loc-city-benslimane', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بنسليمان', name_fr: 'Benslimane', slug: 'benslimane', code: 'CITY-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: 33.6167, longitude: -7.1167, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mansouria', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'المنصورية', name_fr: 'El Mansouria', slug: 'el-mansouria', code: 'CITY-MANSOURIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: 33.7436, longitude: -7.3025, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-bouznika', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بوزنيقة', name_fr: 'Bouznika', slug: 'bouznika', code: 'CITY-BOUZNIKA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: 33.7894, longitude: -7.1597, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-casablanca', parent_id: 'loc-prov-casablanca', location_type: 'city_commune', name_ar: 'الدار البيضاء', name_fr: 'Casablanca', slug: 'casablanca', code: 'CITY-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: 33.5731, longitude: -7.5898, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mohammedia', parent_id: 'loc-prov-mohammedia', location_type: 'city_commune', name_ar: 'المحمدية', name_fr: 'Mohammedia', slug: 'mohammedia', code: 'CITY-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: 33.6866, longitude: -7.3829, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-rabat', parent_id: 'loc-prov-rabat', location_type: 'city_commune', name_ar: 'الرباط', name_fr: 'Rabat', slug: 'rabat', code: 'CITY-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: 34.0209, longitude: -6.8416, created_at: SEED_TS, updated_at: SEED_TS },

  // Migrated Neighborhoods
  { id: 'loc-nh-bs-1', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'وسط المدينة', name_fr: 'Centre-ville', slug: 'benslimane-centre-ville', code: 'NH-BENSLIMANE-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-2', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'حي الأمل', name_fr: 'Hay Al Amal', slug: 'benslimane-hay-al-amal', code: 'NH-BENSLIMANE-AMAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-3', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'طريق الغابة', name_fr: 'Route de la Forêt', slug: 'benslimane-route-foret', code: 'NH-BENSLIMANE-FORET', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bs-4', parent_id: 'loc-city-benslimane', location_type: 'neighborhood', name_ar: 'حي السلام', name_fr: 'Hay Salam', slug: 'benslimane-hay-salam', code: 'NH-BENSLIMANE-SALAM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-mn-1', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'شاطئ المنصورية', name_fr: 'Plage El Mansouria', slug: 'mansouria-plage', code: 'NH-MANSOURIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-2', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'حي النخيل', name_fr: 'Hay Nakhil', slug: 'mansouria-hay-nakhil', code: 'NH-MANSOURIA-NAKHIL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-3', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'الإقامات الساحلية', name_fr: 'Résidences Côtières', slug: 'mansouria-residences', code: 'NH-MANSOURIA-RESIDENCES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mn-4', parent_id: 'loc-city-mansouria', location_type: 'neighborhood', name_ar: 'عين تكي', name_fr: 'Aïn Tekki', slug: 'mansouria-ain-tekki', code: 'NH-MANSOURIA-AIN-TEKKI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-bz-1', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'بوزنيقة باي', name_fr: 'Bouznika Bay', slug: 'bouznika-bay', code: 'NH-BOUZNIKA-BAY', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-2', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'حي الرياض', name_fr: 'Hay Riad', slug: 'bouznika-hay-riad', code: 'NH-BOUZNIKA-RIAD', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-3', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'وسط المدينة', name_fr: 'Centre-ville', slug: 'bouznika-centre-ville', code: 'NH-BOUZNIKA-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bz-4', parent_id: 'loc-city-bouznika', location_type: 'neighborhood', name_ar: 'الشراط', name_fr: 'Cherrat', slug: 'bouznika-cherrat', code: 'NH-BOUZNIKA-CHERRAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-cs-1', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'أنفا', name_fr: 'Anfa', slug: 'casablanca-anfa', code: 'NH-CASABLANCA-ANFA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-2', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'المعاريف', name_fr: 'Maârif', slug: 'casablanca-maarif', code: 'NH-CASABLANCA-MAARIF', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-3', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'دار بوعزة', name_fr: 'Dar Bouazza', slug: 'casablanca-dar-bouazza', code: 'NH-CASABLANCA-DAR-BOUAZZA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-4', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'عين الذئاب', name_fr: 'Aïn Diab', slug: 'casablanca-ain-diab', code: 'NH-CASABLANCA-AIN-DIAB', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-mh-1', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'المونيكا', name_fr: 'Monica', slug: 'mohammedia-monica', code: 'NH-MOHAMMEDIA-MONICA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-2', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'البارك', name_fr: 'Le Parc', slug: 'mohammedia-parc', code: 'NH-MOHAMMEDIA-PARC', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-3', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'العالية', name_fr: 'El Alia', slug: 'mohammedia-el-alia', code: 'NH-MOHAMMEDIA-ALIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-4', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'الشاطئ', name_fr: 'La Plage', slug: 'mohammedia-plage', code: 'NH-MOHAMMEDIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-rb-1', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'أكدال', name_fr: 'Agdal', slug: 'rabat-agdal', code: 'NH-RABAT-AGDAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-2', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حي الرياض', name_fr: 'Hay Riad', slug: 'rabat-hay-riad', code: 'NH-RABAT-RIAD', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-3', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'السويسي', name_fr: 'Souissi', slug: 'rabat-souissi', code: 'NH-RABAT-SOUISSI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-4', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حسان', name_fr: 'Hassan', slug: 'rabat-hassan', code: 'NH-RABAT-HASSAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_PROPERTY_TYPES: PropertyTypeOption[] = [
  { id: 'pt-apartment', code: 'apartment', name_ar: 'شقة', name_fr: 'Appartement', legacy_labels: ['شقق سكنية', 'شقة'], is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-studio', code: 'studio', name_ar: 'ستوديو', name_fr: 'Studio', legacy_labels: ['ستوديو'], is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-duplex', code: 'duplex', name_ar: 'دوبلكس', name_fr: 'Duplex', legacy_labels: ['دوبلكس'], is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-house', code: 'house', name_ar: 'منزل', name_fr: 'Maison', legacy_labels: ['منزل', 'دار'], is_active: true, is_archived: false, sort_order: 4, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-villa', code: 'villa', name_ar: 'فيلا', name_fr: 'Villa', legacy_labels: ['فلل ومنازل', 'فيلا'], is_active: true, is_archived: false, sort_order: 5, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-riad', code: 'riad', name_ar: 'رياض', name_fr: 'Riad', legacy_labels: ['رياض'], is_active: true, is_archived: false, sort_order: 6, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-building', code: 'building', name_ar: 'عمارة', name_fr: 'Immeuble', legacy_labels: ['عمارة'], is_active: true, is_archived: false, sort_order: 7, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-buildable-land', code: 'buildable_land', name_ar: 'أرض صالحة للبناء', name_fr: 'Terrain constructible', legacy_labels: ['أراضٍ', 'أرض', 'أرض صالحة للبناء'], is_active: true, is_archived: false, sort_order: 8, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-agricultural-land', code: 'agricultural_land', name_ar: 'أرض فلاحية', name_fr: 'Terrain agricole', legacy_labels: ['فلاحي', 'أرض فلاحية'], is_active: true, is_archived: false, sort_order: 9, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-farm', code: 'farm', name_ar: 'ضيعة فلاحية', name_fr: 'Ferme', legacy_labels: ['ضيعة فلاحية', 'فيرمة'], is_active: true, is_archived: false, sort_order: 10, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-commercial', code: 'commercial_premises', name_ar: 'محل تجاري', name_fr: 'Local commercial', legacy_labels: ['تجاري', 'محل تجاري'], is_active: true, is_archived: false, sort_order: 11, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-office', code: 'office', name_ar: 'مكتب', name_fr: 'Bureau', legacy_labels: ['مكتب'], is_active: true, is_archived: false, sort_order: 12, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-warehouse', code: 'warehouse', name_ar: 'مستودع', name_fr: 'Entrepôt', legacy_labels: ['مستودع'], is_active: true, is_archived: false, sort_order: 13, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-industrial', code: 'industrial', name_ar: 'عقار صناعي', name_fr: 'Local industriel', legacy_labels: ['صناعي', 'عقار صناعي'], is_active: true, is_archived: false, sort_order: 14, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-garage', code: 'garage', name_ar: 'مرآب (كراج)', name_fr: 'Garage', legacy_labels: ['مرآب', 'كراج'], is_active: true, is_archived: false, sort_order: 15, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-parking', code: 'parking', name_ar: 'موقف سيارات', name_fr: 'Parking', legacy_labels: ['موقف سيارات'], is_active: true, is_archived: false, sort_order: 16, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pt-other', code: 'other', name_ar: 'أخرى', name_fr: 'Autre', legacy_labels: ['أخرى'], is_active: true, is_archived: false, sort_order: 17, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_PROPERTY_USAGES: PropertyUsageOption[] = [
  { id: 'pu-residential', code: 'residential', name_ar: 'سكني', name_fr: 'Résidentiel', is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-commercial', code: 'commercial', name_ar: 'تجاري', name_fr: 'Commercial', is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-professional', code: 'professional', name_ar: 'مهني', name_fr: 'Professionnel', is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-industrial', code: 'industrial', name_ar: 'صناعي', name_fr: 'Industriel', is_active: true, is_archived: false, sort_order: 4, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-agricultural', code: 'agricultural', name_ar: 'فلاحي', name_fr: 'Agricole', is_active: true, is_archived: false, sort_order: 5, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-tourist', code: 'tourist', name_ar: 'سياحي', name_fr: 'Touristique', is_active: true, is_archived: false, sort_order: 6, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-mixed', code: 'mixed', name_ar: 'مختلط', name_fr: 'Mixte', is_active: true, is_archived: false, sort_order: 7, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'pu-unspecified', code: 'unspecified', name_ar: 'غير محدد', name_fr: 'Non spécifié', is_active: true, is_archived: false, sort_order: 8, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_TRANSACTION_TYPES: TransactionTypeOption[] = [
  { id: 'tt-sale', code: 'sale', name_ar: 'للبيع', name_fr: 'Vente', legacy_code: 'sale', is_active: true, is_archived: false, sort_order: 1, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'tt-long-term-rent', code: 'long_term_rent', name_ar: 'للكراء طويل الأمد', name_fr: 'Location longue durée', legacy_code: 'rent', is_active: true, is_archived: false, sort_order: 2, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'tt-seasonal-rent', code: 'seasonal_rent', name_ar: 'للكراء الموسمي', name_fr: 'Location saisonnière', legacy_code: 'rent', is_active: true, is_archived: false, sort_order: 3, created_at: SEED_TS, updated_at: SEED_TS },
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
  filters: { cityId?: string | null; cityNameAr?: string | null } = {},
): LocationNode[] {
  const allNeighborhoods = getLocationsByType(locations, 'neighborhood')
  if (filters.cityId) {
    return allNeighborhoods.filter((n) => n.parent_id === filters.cityId)
  }
  if (filters.cityNameAr) {
    const city = locations.find(
      (l) =>
        l.location_type === 'city_commune' &&
        l.name_ar === filters.cityNameAr,
    )
    if (city) {
      return allNeighborhoods.filter((n) => n.parent_id === city.id)
    }
    return []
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
