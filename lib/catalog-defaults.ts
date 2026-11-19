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

export const DEFAULT_LOCATIONS: LocationNode[] = [
  // =========================================================================
  // 12 Official Moroccan Regions (MA-01 .. MA-12)
  // =========================================================================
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

  // =========================================================================
  // Provinces & Prefectures across all 12 regions
  // =========================================================================
  // MA-06 Casablanca-Settat (preserve existing 3 first)
  { id: 'loc-prov-benslimane', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم بنسليمان', name_fr: 'Province de Benslimane', name_en: 'Benslimane Province', slug: 'province-benslimane', code: 'MA-06-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-casablanca', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة الدار البيضاء', name_fr: 'Préfecture de Casablanca', name_en: 'Casablanca Prefecture', slug: 'prefecture-casablanca', code: 'MA-06-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-mohammedia', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'عمالة المحمدية', name_fr: 'Préfecture de Mohammedia', name_en: 'Mohammedia Prefecture', slug: 'prefecture-mohammedia', code: 'MA-06-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-nouaceur', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم النواصر', name_fr: 'Province de Nouaceur', name_en: 'Nouaceur Province', slug: 'province-nouaceur', code: 'MA-06-NOUACEUR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-mediouna', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم مديونة', name_fr: 'Province de Médiouna', name_en: 'Mediouna Province', slug: 'province-mediouna', code: 'MA-06-MEDIOUNA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-berrechid', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم برشيد', name_fr: 'Province de Berrechid', name_en: 'Berrechid Province', slug: 'province-berrechid', code: 'MA-06-BERRECHID', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-settat', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم سطات', name_fr: 'Province de Settat', name_en: 'Settat Province', slug: 'province-settat', code: 'MA-06-SETTAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 7, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-eljadida', parent_id: 'loc-reg-06', location_type: 'province_prefecture', name_ar: 'إقليم الجديدة', name_fr: "Province d'El Jadida", name_en: 'El Jadida Province', slug: 'province-el-jadida', code: 'MA-06-ELJADIDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 8, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-04 Rabat-Salé-Kénitra (preserve existing Rabat first)
  { id: 'loc-prov-rabat', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'عمالة الرباط', name_fr: 'Préfecture de Rabat', name_en: 'Rabat Prefecture', slug: 'prefecture-rabat', code: 'MA-04-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-sale', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'عمالة سلا', name_fr: 'Préfecture de Salé', name_en: 'Sale Prefecture', slug: 'prefecture-sale', code: 'MA-04-SALE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-skhirat-temara', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'عمالة الصخيرات - تمارة', name_fr: 'Préfecture de Skhirat-Témara', name_en: 'Skhirat-Temara Prefecture', slug: 'prefecture-skhirat-temara', code: 'MA-04-SKHIRAT-TEMARA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-kenitra', parent_id: 'loc-reg-04', location_type: 'province_prefecture', name_ar: 'إقليم القنيطرة', name_fr: 'Province de Kénitra', name_en: 'Kenitra Province', slug: 'province-kenitra', code: 'MA-04-KENITRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-01 Tanger-Tétouan-Al Hoceïma
  { id: 'loc-prov-tanger', parent_id: 'loc-reg-01', location_type: 'province_prefecture', name_ar: 'عمالة طنجة - أصيلة', name_fr: 'Préfecture de Tanger-Assilah', name_en: 'Tangier-Assilah Prefecture', slug: 'prefecture-tanger-assilah', code: 'MA-01-TANGER', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-tetouan', parent_id: 'loc-reg-01', location_type: 'province_prefecture', name_ar: 'إقليم تطوان', name_fr: 'Province de Tétouan', name_en: 'Tetouan Province', slug: 'province-tetouan', code: 'MA-01-TETOUAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-mdiq', parent_id: 'loc-reg-01', location_type: 'province_prefecture', name_ar: 'عمالة المضيق - الفنيدق', name_fr: "Préfecture de M'diq-Fnideq", name_en: "M'diq-Fnideq Prefecture", slug: 'prefecture-mdiq-fnideq', code: 'MA-01-MDIQ', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-alhoceima', parent_id: 'loc-reg-01', location_type: 'province_prefecture', name_ar: 'إقليم الحسيمة', name_fr: "Province d'Al Hoceïma", name_en: 'Al Hoceima Province', slug: 'province-al-hoceima', code: 'MA-01-ALHOCEIMA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-02 Oriental
  { id: 'loc-prov-oujda', parent_id: 'loc-reg-02', location_type: 'province_prefecture', name_ar: 'عمالة وجدة - أنجاد', name_fr: "Préfecture d'Oujda-Angad", name_en: 'Oujda-Angad Prefecture', slug: 'prefecture-oujda-angad', code: 'MA-02-OUJDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-nador', parent_id: 'loc-reg-02', location_type: 'province_prefecture', name_ar: 'إقليم الناظور', name_fr: 'Province de Nador', name_en: 'Nador Province', slug: 'province-nador', code: 'MA-02-NADOR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-berkane', parent_id: 'loc-reg-02', location_type: 'province_prefecture', name_ar: 'إقليم بركان', name_fr: 'Province de Berkane', name_en: 'Berkane Province', slug: 'province-berkane', code: 'MA-02-BERKANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-03 Fès-Meknès
  { id: 'loc-prov-fes', parent_id: 'loc-reg-03', location_type: 'province_prefecture', name_ar: 'عمالة فاس', name_fr: 'Préfecture de Fès', name_en: 'Fes Prefecture', slug: 'prefecture-fes', code: 'MA-03-FES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-meknes', parent_id: 'loc-reg-03', location_type: 'province_prefecture', name_ar: 'عمالة مكناس', name_fr: 'Préfecture de Meknès', name_en: 'Meknes Prefecture', slug: 'prefecture-meknes', code: 'MA-03-MEKNES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-ifrane', parent_id: 'loc-reg-03', location_type: 'province_prefecture', name_ar: 'إقليم إفران', name_fr: "Province d'Ifrane", name_en: 'Ifrane Province', slug: 'province-ifrane', code: 'MA-03-IFRANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-05 Béni Mellal-Khénifra
  { id: 'loc-prov-benimellal', parent_id: 'loc-reg-05', location_type: 'province_prefecture', name_ar: 'إقليم بني ملال', name_fr: 'Province de Béni Mellal', name_en: 'Beni Mellal Province', slug: 'province-beni-mellal', code: 'MA-05-BENIMELLAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-khouribga', parent_id: 'loc-reg-05', location_type: 'province_prefecture', name_ar: 'إقليم خريبكة', name_fr: 'Province de Khouribga', name_en: 'Khouribga Province', slug: 'province-khouribga', code: 'MA-05-KHOURIBGA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-07 Marrakech-Safi
  { id: 'loc-prov-marrakech', parent_id: 'loc-reg-07', location_type: 'province_prefecture', name_ar: 'عمالة مراكش', name_fr: 'Préfecture de Marrakech', name_en: 'Marrakech Prefecture', slug: 'prefecture-marrakech', code: 'MA-07-MARRAKECH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-safi', parent_id: 'loc-reg-07', location_type: 'province_prefecture', name_ar: 'إقليم آسفي', name_fr: 'Province de Safi', name_en: 'Safi Province', slug: 'province-safi', code: 'MA-07-SAFI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-essaouira', parent_id: 'loc-reg-07', location_type: 'province_prefecture', name_ar: 'إقليم الصويرة', name_fr: "Province d'Essaouira", name_en: 'Essaouira Province', slug: 'province-essaouira', code: 'MA-07-ESSAOUIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-08 Drâa-Tafilalet
  { id: 'loc-prov-errachidia', parent_id: 'loc-reg-08', location_type: 'province_prefecture', name_ar: 'إقليم الرشيدية', name_fr: "Province d'Errachidia", name_en: 'Errachidia Province', slug: 'province-errachidia', code: 'MA-08-ERRACHIDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-ouarzazate', parent_id: 'loc-reg-08', location_type: 'province_prefecture', name_ar: 'إقليم ورزازات', name_fr: 'Province de Ouarzazate', name_en: 'Ouarzazate Province', slug: 'province-ouarzazate', code: 'MA-08-OUARZAZATE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-09 Souss-Massa
  { id: 'loc-prov-agadir', parent_id: 'loc-reg-09', location_type: 'province_prefecture', name_ar: 'عمالة أكادير إداوتنان', name_fr: "Préfecture d'Agadir Ida-Outanane", name_en: 'Agadir Ida-Outanane Prefecture', slug: 'prefecture-agadir-ida-outanane', code: 'MA-09-AGADIR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-inezgane', parent_id: 'loc-reg-09', location_type: 'province_prefecture', name_ar: 'عمالة إنزكان أيت ملول', name_fr: "Préfecture d'Inezgane-Aït Melloul", name_en: 'Inezgane-Ait Melloul Prefecture', slug: 'prefecture-inezgane-ait-melloul', code: 'MA-09-INEZGANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-taroudant', parent_id: 'loc-reg-09', location_type: 'province_prefecture', name_ar: 'إقليم تارودانت', name_fr: 'Province de Taroudant', name_en: 'Taroudant Province', slug: 'province-taroudant', code: 'MA-09-TAROUDANT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-10 Guelmim-Oued Noun
  { id: 'loc-prov-guelmim', parent_id: 'loc-reg-10', location_type: 'province_prefecture', name_ar: 'إقليم كلميم', name_fr: 'Province de Guelmim', name_en: 'Guelmim Province', slug: 'province-guelmim', code: 'MA-10-GUELMIM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-tantan', parent_id: 'loc-reg-10', location_type: 'province_prefecture', name_ar: 'إقليم طانطان', name_fr: 'Province de Tan-Tan', name_en: 'Tan-Tan Province', slug: 'province-tantan', code: 'MA-10-TANTAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-11 Laâyoune-Sakia El Hamra
  { id: 'loc-prov-laayoune', parent_id: 'loc-reg-11', location_type: 'province_prefecture', name_ar: 'إقليم العيون', name_fr: 'Province de Laâyoune', name_en: 'Laayoune Province', slug: 'province-laayoune', code: 'MA-11-LAAYOUNE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-prov-boujdour', parent_id: 'loc-reg-11', location_type: 'province_prefecture', name_ar: 'إقليم بوجدور', name_fr: 'Province de Boujdour', name_en: 'Boujdour Province', slug: 'province-boujdour', code: 'MA-11-BOUJDOUR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-12 Dakhla-Oued Ed-Dahab
  { id: 'loc-prov-dakhla', parent_id: 'loc-reg-12', location_type: 'province_prefecture', name_ar: 'إقليم وادي الذهب', name_fr: "Province d'Oued Ed-Dahab", name_en: 'Oued Ed-Dahab Province', slug: 'province-oued-ed-dahab', code: 'MA-12-DAKHLA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // =========================================================================
  // Cities / Communes across all 12 regions
  // =========================================================================
  // MA-06 Casablanca-Settat (preserve existing 5 cities first)
  { id: 'loc-city-benslimane', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بنسليمان', name_fr: 'Benslimane', name_en: 'Benslimane', slug: 'benslimane', code: 'CITY-BENSLIMANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: 33.6167, longitude: -7.1167, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mansouria', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'المنصورية', name_fr: 'El Mansouria', name_en: 'El Mansouria', slug: 'el-mansouria', code: 'CITY-MANSOURIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: 33.7436, longitude: -7.3025, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-bouznika', parent_id: 'loc-prov-benslimane', location_type: 'city_commune', name_ar: 'بوزنيقة', name_fr: 'Bouznika', name_en: 'Bouznika', slug: 'bouznika', code: 'CITY-BOUZNIKA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: 33.7894, longitude: -7.1597, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-casablanca', parent_id: 'loc-prov-casablanca', location_type: 'city_commune', name_ar: 'الدار البيضاء', name_fr: 'Casablanca', name_en: 'Casablanca', slug: 'casablanca', code: 'CITY-CASABLANCA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: 33.5731, longitude: -7.5898, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mohammedia', parent_id: 'loc-prov-mohammedia', location_type: 'city_commune', name_ar: 'المحمدية', name_fr: 'Mohammedia', name_en: 'Mohammedia', slug: 'mohammedia', code: 'CITY-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: 33.6866, longitude: -7.3829, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-bouskoura', parent_id: 'loc-prov-nouaceur', location_type: 'city_commune', name_ar: 'بوسكورة', name_fr: 'Bouskoura', name_en: 'Bouskoura', slug: 'bouskoura', code: 'CITY-BOUSKOURA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: 33.4489, longitude: -7.6486, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-nouaceur', parent_id: 'loc-prov-nouaceur', location_type: 'city_commune', name_ar: 'النواصر', name_fr: 'Nouaceur', name_en: 'Nouaceur', slug: 'nouaceur', code: 'CITY-NOUACEUR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 7, latitude: 33.3688, longitude: -7.6119, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-titmellil', parent_id: 'loc-prov-mediouna', location_type: 'city_commune', name_ar: 'تيط مليل', name_fr: 'Tit Mellil', name_en: 'Tit Mellil', slug: 'tit-mellil', code: 'CITY-TITMELLIL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 8, latitude: 33.5533, longitude: -7.4825, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-berrechid', parent_id: 'loc-prov-berrechid', location_type: 'city_commune', name_ar: 'برشيد', name_fr: 'Berrechid', name_en: 'Berrechid', slug: 'berrechid', code: 'CITY-BERRECHID', country_code: 'MA', is_active: true, is_archived: false, sort_order: 9, latitude: 33.2655, longitude: -7.5875, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-had-soualem', parent_id: 'loc-prov-berrechid', location_type: 'city_commune', name_ar: 'حد السوالم', name_fr: 'Had Soualem', name_en: 'Had Soualem', slug: 'had-soualem', code: 'CITY-HADSOUALEM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 10, latitude: 33.4189, longitude: -7.8422, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-settat', parent_id: 'loc-prov-settat', location_type: 'city_commune', name_ar: 'سطات', name_fr: 'Settat', name_en: 'Settat', slug: 'settat', code: 'CITY-SETTAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 11, latitude: 33.001, longitude: -7.6166, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-eljadida', parent_id: 'loc-prov-eljadida', location_type: 'city_commune', name_ar: 'الجديدة', name_fr: 'El Jadida', name_en: 'El Jadida', slug: 'el-jadida', code: 'CITY-ELJADIDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 12, latitude: 33.2316, longitude: -8.5007, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-azemmour', parent_id: 'loc-prov-eljadida', location_type: 'city_commune', name_ar: 'أزمور', name_fr: 'Azemmour', name_en: 'Azemmour', slug: 'azemmour', code: 'CITY-AZEMMOUR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 13, latitude: 33.2878, longitude: -8.3422, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-04 Rabat-Salé-Kénitra (preserve existing Rabat first)
  { id: 'loc-city-rabat', parent_id: 'loc-prov-rabat', location_type: 'city_commune', name_ar: 'الرباط', name_fr: 'Rabat', name_en: 'Rabat', slug: 'rabat', code: 'CITY-RABAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 14, latitude: 34.0209, longitude: -6.8416, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-sale', parent_id: 'loc-prov-sale', location_type: 'city_commune', name_ar: 'سلا', name_fr: 'Salé', name_en: 'Sale', slug: 'sale', code: 'CITY-SALE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 15, latitude: 34.0531, longitude: -6.7985, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-temara', parent_id: 'loc-prov-skhirat-temara', location_type: 'city_commune', name_ar: 'تمارة', name_fr: 'Témara', name_en: 'Temara', slug: 'temara', code: 'CITY-TEMARA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 16, latitude: 33.9287, longitude: -6.9066, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-skhirat', parent_id: 'loc-prov-skhirat-temara', location_type: 'city_commune', name_ar: 'الصخيرات', name_fr: 'Skhirat', name_en: 'Skhirat', slug: 'skhirat', code: 'CITY-SKHIRAT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 17, latitude: 33.8528, longitude: -7.0319, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-kenitra', parent_id: 'loc-prov-kenitra', location_type: 'city_commune', name_ar: 'القنيطرة', name_fr: 'Kénitra', name_en: 'Kenitra', slug: 'kenitra', code: 'CITY-KENITRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 18, latitude: 34.261, longitude: -6.5802, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-01 Tanger-Tétouan-Al Hoceïma
  { id: 'loc-city-tanger', parent_id: 'loc-prov-tanger', location_type: 'city_commune', name_ar: 'طنجة', name_fr: 'Tanger', name_en: 'Tangier', slug: 'tanger', code: 'CITY-TANGER', country_code: 'MA', is_active: true, is_archived: false, sort_order: 19, latitude: 35.7595, longitude: -5.834, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-asilah', parent_id: 'loc-prov-tanger', location_type: 'city_commune', name_ar: 'أصيلة', name_fr: 'Asilah', name_en: 'Asilah', slug: 'asilah', code: 'CITY-ASILAH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 20, latitude: 35.4652, longitude: -6.0348, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-tetouan', parent_id: 'loc-prov-tetouan', location_type: 'city_commune', name_ar: 'تطوان', name_fr: 'Tétouan', name_en: 'Tetouan', slug: 'tetouan', code: 'CITY-TETOUAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 21, latitude: 35.5889, longitude: -5.3626, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-martil', parent_id: 'loc-prov-tetouan', location_type: 'city_commune', name_ar: 'مرتيل', name_fr: 'Martil', name_en: 'Martil', slug: 'martil', code: 'CITY-MARTIL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 22, latitude: 35.6166, longitude: -5.2752, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-mdiq', parent_id: 'loc-prov-mdiq', location_type: 'city_commune', name_ar: 'المضيق', name_fr: "M'diq", name_en: "M'diq", slug: 'mdiq', code: 'CITY-MDIQ', country_code: 'MA', is_active: true, is_archived: false, sort_order: 23, latitude: 35.6858, longitude: -5.3253, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-alhoceima', parent_id: 'loc-prov-alhoceima', location_type: 'city_commune', name_ar: 'الحسيمة', name_fr: 'Al Hoceïma', name_en: 'Al Hoceima', slug: 'al-hoceima', code: 'CITY-ALHOCEIMA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 24, latitude: 35.2517, longitude: -3.9372, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-02 Oriental
  { id: 'loc-city-oujda', parent_id: 'loc-prov-oujda', location_type: 'city_commune', name_ar: 'وجدة', name_fr: 'Oujda', name_en: 'Oujda', slug: 'oujda', code: 'CITY-OUJDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 25, latitude: 34.6814, longitude: -1.9086, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-nador', parent_id: 'loc-prov-nador', location_type: 'city_commune', name_ar: 'الناظور', name_fr: 'Nador', name_en: 'Nador', slug: 'nador', code: 'CITY-NADOR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 26, latitude: 35.1681, longitude: -2.9335, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-saidia', parent_id: 'loc-prov-berkane', location_type: 'city_commune', name_ar: 'السعيدية', name_fr: 'Saïdia', name_en: 'Saidia', slug: 'saidia', code: 'CITY-SAIDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 27, latitude: 35.0869, longitude: -2.2303, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-03 Fès-Meknès
  { id: 'loc-city-fes', parent_id: 'loc-prov-fes', location_type: 'city_commune', name_ar: 'فاس', name_fr: 'Fès', name_en: 'Fes', slug: 'fes', code: 'CITY-FES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 28, latitude: 34.0181, longitude: -5.0078, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-meknes', parent_id: 'loc-prov-meknes', location_type: 'city_commune', name_ar: 'مكناس', name_fr: 'Meknès', name_en: 'Meknes', slug: 'meknes', code: 'CITY-MEKNES', country_code: 'MA', is_active: true, is_archived: false, sort_order: 29, latitude: 33.8935, longitude: -5.5473, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-ifrane', parent_id: 'loc-prov-ifrane', location_type: 'city_commune', name_ar: 'إفران', name_fr: 'Ifrane', name_en: 'Ifrane', slug: 'ifrane', code: 'CITY-IFRANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 30, latitude: 33.5228, longitude: -5.111, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-05 Béni Mellal-Khénifra
  { id: 'loc-city-benimellal', parent_id: 'loc-prov-benimellal', location_type: 'city_commune', name_ar: 'بني ملال', name_fr: 'Béni Mellal', name_en: 'Beni Mellal', slug: 'beni-mellal', code: 'CITY-BENIMELLAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 31, latitude: 32.3373, longitude: -6.3498, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-khouribga', parent_id: 'loc-prov-khouribga', location_type: 'city_commune', name_ar: 'خريبكة', name_fr: 'Khouribga', name_en: 'Khouribga', slug: 'khouribga', code: 'CITY-KHOURIBGA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 32, latitude: 32.8811, longitude: -6.9063, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-07 Marrakech-Safi
  { id: 'loc-city-marrakech', parent_id: 'loc-prov-marrakech', location_type: 'city_commune', name_ar: 'مراكش', name_fr: 'Marrakech', name_en: 'Marrakech', slug: 'marrakech', code: 'CITY-MARRAKECH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 33, latitude: 31.6295, longitude: -7.9811, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-safi', parent_id: 'loc-prov-safi', location_type: 'city_commune', name_ar: 'آسفي', name_fr: 'Safi', name_en: 'Safi', slug: 'safi', code: 'CITY-SAFI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 34, latitude: 32.2994, longitude: -9.2372, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-essaouira', parent_id: 'loc-prov-essaouira', location_type: 'city_commune', name_ar: 'الصويرة', name_fr: 'Essaouira', name_en: 'Essaouira', slug: 'essaouira', code: 'CITY-ESSAOUIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 35, latitude: 31.5085, longitude: -9.7595, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-08 Drâa-Tafilalet
  { id: 'loc-city-errachidia', parent_id: 'loc-prov-errachidia', location_type: 'city_commune', name_ar: 'الرشيدية', name_fr: 'Errachidia', name_en: 'Errachidia', slug: 'errachidia', code: 'CITY-ERRACHIDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 36, latitude: 31.9314, longitude: -4.4266, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-ouarzazate', parent_id: 'loc-prov-ouarzazate', location_type: 'city_commune', name_ar: 'ورزازات', name_fr: 'Ouarzazate', name_en: 'Ouarzazate', slug: 'ouarzazate', code: 'CITY-OUARZAZATE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 37, latitude: 30.9189, longitude: -6.8934, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-09 Souss-Massa
  { id: 'loc-city-agadir', parent_id: 'loc-prov-agadir', location_type: 'city_commune', name_ar: 'أكادير', name_fr: 'Agadir', name_en: 'Agadir', slug: 'agadir', code: 'CITY-AGADIR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 38, latitude: 30.4278, longitude: -9.5981, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-inezgane', parent_id: 'loc-prov-inezgane', location_type: 'city_commune', name_ar: 'إنزكان', name_fr: 'Inezgane', name_en: 'Inezgane', slug: 'inezgane', code: 'CITY-INEZGANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 39, latitude: 30.3558, longitude: -9.5364, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-taroudant', parent_id: 'loc-prov-taroudant', location_type: 'city_commune', name_ar: 'تارودانت', name_fr: 'Taroudant', name_en: 'Taroudant', slug: 'taroudant', code: 'CITY-TAROUDANT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 40, latitude: 30.4703, longitude: -8.877, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-10 Guelmim-Oued Noun
  { id: 'loc-city-guelmim', parent_id: 'loc-prov-guelmim', location_type: 'city_commune', name_ar: 'كلميم', name_fr: 'Guelmim', name_en: 'Guelmim', slug: 'guelmim', code: 'CITY-GUELMIM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 41, latitude: 28.987, longitude: -10.0574, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-tantan', parent_id: 'loc-prov-tantan', location_type: 'city_commune', name_ar: 'طانطان', name_fr: 'Tan-Tan', name_en: 'Tan-Tan', slug: 'tan-tan', code: 'CITY-TANTAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 42, latitude: 28.438, longitude: -11.1032, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-11 Laâyoune-Sakia El Hamra
  { id: 'loc-city-laayoune', parent_id: 'loc-prov-laayoune', location_type: 'city_commune', name_ar: 'العيون', name_fr: 'Laâyoune', name_en: 'Laayoune', slug: 'laayoune', code: 'CITY-LAAYOUNE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 43, latitude: 27.1536, longitude: -13.2033, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-city-boujdour', parent_id: 'loc-prov-boujdour', location_type: 'city_commune', name_ar: 'بوجدور', name_fr: 'Boujdour', name_en: 'Boujdour', slug: 'boujdour', code: 'CITY-BOUJDOUR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 44, latitude: 26.1257, longitude: -14.4847, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-12 Dakhla-Oued Ed-Dahab
  { id: 'loc-city-dakhla', parent_id: 'loc-prov-dakhla', location_type: 'city_commune', name_ar: 'الداخلة', name_fr: 'Dakhla', name_en: 'Dakhla', slug: 'dakhla', code: 'CITY-DAKHLA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 45, latitude: 23.6848, longitude: -15.9579, created_at: SEED_TS, updated_at: SEED_TS },

  // =========================================================================
  // Neighborhoods across all seeded cities
  // =========================================================================
  // Preserve existing 24 seeded neighborhoods verbatim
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
  { id: 'loc-nh-cs-5', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'سيدي معروف', name_fr: 'Sidi Maârouf', name_en: 'Sidi Maarouf', slug: 'casablanca-sidi-maarouf', code: 'NH-CASABLANCA-SIDI-MAAROUF', country_code: 'MA', is_active: true, is_archived: false, sort_order: 5, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-cs-6', parent_id: 'loc-city-casablanca', location_type: 'neighborhood', name_ar: 'كاليفورنيا', name_fr: 'Californie', name_en: 'Californie', slug: 'casablanca-californie', code: 'NH-CASABLANCA-CALIFORNIE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 6, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-mh-1', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'المونيكا', name_fr: 'Monica', name_en: 'Monica', slug: 'mohammedia-monica', code: 'NH-MOHAMMEDIA-MONICA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-2', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'البارك', name_fr: 'Le Parc', name_en: 'Le Parc', slug: 'mohammedia-parc', code: 'NH-MOHAMMEDIA-PARC', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-3', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'العالية', name_fr: 'El Alia', name_en: 'El Alia', slug: 'mohammedia-el-alia', code: 'NH-MOHAMMEDIA-ALIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mh-4', parent_id: 'loc-city-mohammedia', location_type: 'neighborhood', name_ar: 'الشاطئ', name_fr: 'La Plage', name_en: 'La Plage', slug: 'mohammedia-plage', code: 'NH-MOHAMMEDIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  { id: 'loc-nh-rb-1', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'أكدال', name_fr: 'Agdal', name_en: 'Agdal', slug: 'rabat-agdal', code: 'NH-RABAT-AGDAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-2', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حي الرياض', name_fr: 'Hay Riad', name_en: 'Hay Riad', slug: 'rabat-hay-riad', code: 'NH-RABAT-RIAD', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-3', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'السويسي', name_fr: 'Souissi', name_en: 'Souissi', slug: 'rabat-souissi', code: 'NH-RABAT-SOUISSI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-rb-4', parent_id: 'loc-city-rabat', location_type: 'neighborhood', name_ar: 'حسان', name_fr: 'Hassan', name_en: 'Hassan', slug: 'rabat-hassan', code: 'NH-RABAT-HASSAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-06 additional cities neighborhoods
  { id: 'loc-nh-bk-1', parent_id: 'loc-city-bouskoura', location_type: 'neighborhood', name_ar: 'المدينة الخضراء', name_fr: 'Ville Verte', name_en: 'Green City', slug: 'bouskoura-ville-verte', code: 'NH-BOUSKOURA-VILLE-VERTE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bk-2', parent_id: 'loc-city-bouskoura', location_type: 'neighborhood', name_ar: 'فيكتوريا', name_fr: 'Victoria', name_en: 'Victoria', slug: 'bouskoura-victoria', code: 'NH-BOUSKOURA-VICTORIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bk-3', parent_id: 'loc-city-bouskoura', location_type: 'neighborhood', name_ar: 'أولاد صالح', name_fr: 'Ouled Saleh', name_en: 'Ouled Saleh', slug: 'bouskoura-ouled-saleh', code: 'NH-BOUSKOURA-OULED-SALEH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-nw-1', parent_id: 'loc-city-nouaceur', location_type: 'neighborhood', name_ar: 'أيروبول النواصر', name_fr: 'Aéropole Nouaceur', name_en: 'Nouaceur Aeropole', slug: 'nouaceur-aeropole', code: 'NH-NOUACEUR-AEROPOLE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-nw-2', parent_id: 'loc-city-nouaceur', location_type: 'neighborhood', name_ar: 'مركز النواصر', name_fr: 'Centre Nouaceur', name_en: 'Nouaceur Center', slug: 'nouaceur-centre', code: 'NH-NOUACEUR-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-nw-3', parent_id: 'loc-city-nouaceur', location_type: 'neighborhood', name_ar: 'حي النهضة', name_fr: 'Hay Ennahda', name_en: 'Hay Ennahda', slug: 'nouaceur-hay-ennahda', code: 'NH-NOUACEUR-ENNAHDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tm-1', parent_id: 'loc-city-titmellil', location_type: 'neighborhood', name_ar: 'مركز تيط مليل', name_fr: 'Centre Tit Mellil', name_en: 'Tit Mellil Center', slug: 'tit-mellil-centre', code: 'NH-TITMELLIL-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tm-2', parent_id: 'loc-city-titmellil', location_type: 'neighborhood', name_ar: 'حي الفتح', name_fr: 'Hay El Fath', name_en: 'Hay El Fath', slug: 'tit-mellil-el-fath', code: 'NH-TITMELLIL-FATH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-br-1', parent_id: 'loc-city-berrechid', location_type: 'neighborhood', name_ar: 'الحي الحسني', name_fr: 'Hay Hassani', name_en: 'Hay Hassani', slug: 'berrechid-hay-hassani', code: 'NH-BERRECHID-HASSANI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-br-2', parent_id: 'loc-city-berrechid', location_type: 'neighborhood', name_ar: 'حي التيسير', name_fr: 'Hay Tissir', name_en: 'Hay Tissir', slug: 'berrechid-tissir', code: 'NH-BERRECHID-TISSIR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-hs-1', parent_id: 'loc-city-had-soualem', location_type: 'neighborhood', name_ar: 'الساحل', name_fr: 'Sahel', name_en: 'Sahel', slug: 'had-soualem-sahel', code: 'NH-HADSOUALEM-SAHEL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-hs-2', parent_id: 'loc-city-had-soualem', location_type: 'neighborhood', name_ar: 'حي المستقبل', name_fr: 'Hay Al Mostaqbal', name_en: 'Hay Al Mostaqbal', slug: 'had-soualem-mostaqbal', code: 'NH-HADSOUALEM-MOSTAQBAL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-st-1', parent_id: 'loc-city-settat', location_type: 'neighborhood', name_ar: 'حي الفرح', name_fr: 'Hay Al Farah', name_en: 'Hay Al Farah', slug: 'settat-hay-al-farah', code: 'NH-SETTAT-FARAH', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-st-2', parent_id: 'loc-city-settat', location_type: 'neighborhood', name_ar: 'حي الميموزا', name_fr: 'Les Mimosas', name_en: 'Les Mimosas', slug: 'settat-mimosas', code: 'NH-SETTAT-MIMOSAS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-jd-1', parent_id: 'loc-city-eljadida', location_type: 'neighborhood', name_ar: 'سيدي بوزيد', name_fr: 'Sidi Bouzid', name_en: 'Sidi Bouzid', slug: 'el-jadida-sidi-bouzid', code: 'NH-ELJADIDA-SIDIBOUZID', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-jd-2', parent_id: 'loc-city-eljadida', location_type: 'neighborhood', name_ar: 'الحوزية', name_fr: 'Haouzia', name_en: 'Haouzia', slug: 'el-jadida-haouzia', code: 'NH-ELJADIDA-HAOUZIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-jd-3', parent_id: 'loc-city-eljadida', location_type: 'neighborhood', name_ar: 'البلاطو', name_fr: 'Plateau', name_en: 'Plateau', slug: 'el-jadida-plateau', code: 'NH-ELJADIDA-PLATEAU', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-az-1', parent_id: 'loc-city-azemmour', location_type: 'neighborhood', name_ar: 'المدينة العتيقة', name_fr: "Médina d'Azemmour", name_en: 'Azemmour Medina', slug: 'azemmour-medina', code: 'NH-AZEMMOUR-MEDINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-az-2', parent_id: 'loc-city-azemmour', location_type: 'neighborhood', name_ar: 'ضفة أم الربيع', name_fr: 'Rive Oum Er-Rbia', name_en: 'Oum Er-Rbia Bank', slug: 'azemmour-oum-errbia', code: 'NH-AZEMMOUR-RIVE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-04 additional cities neighborhoods
  { id: 'loc-nh-sl-1', parent_id: 'loc-city-sale', location_type: 'neighborhood', name_ar: 'حي السلام', name_fr: 'Hay Salam', name_en: 'Hay Salam', slug: 'sale-hay-salam', code: 'NH-SALE-SALAM', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sl-2', parent_id: 'loc-city-sale', location_type: 'neighborhood', name_ar: 'تابريكت', name_fr: 'Tabriquet', name_en: 'Tabriquet', slug: 'sale-tabriquet', code: 'NH-SALE-TABRIQUET', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sl-3', parent_id: 'loc-city-sale', location_type: 'neighborhood', name_ar: 'سلا الجديدة', name_fr: 'Sala Al Jadida', name_en: 'Sala Al Jadida', slug: 'sale-sala-al-jadida', code: 'NH-SALE-SALA-JADIDA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-te-1', parent_id: 'loc-city-temara', location_type: 'neighborhood', name_ar: 'الهرهورة', name_fr: 'Harhoura', name_en: 'Harhoura', slug: 'temara-harhoura', code: 'NH-TEMARA-HARHOURA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-te-2', parent_id: 'loc-city-temara', location_type: 'neighborhood', name_ar: 'حي الوفاق', name_fr: 'Hay Wifak', name_en: 'Hay Wifak', slug: 'temara-wifak', code: 'NH-TEMARA-WIFAK', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-te-3', parent_id: 'loc-city-temara', location_type: 'neighborhood', name_ar: 'المسيرة', name_fr: 'El Massira', name_en: 'El Massira', slug: 'temara-massira', code: 'NH-TEMARA-MASSIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sk-1', parent_id: 'loc-city-skhirat', location_type: 'neighborhood', name_ar: 'شاطئ الصخيرات', name_fr: 'Skhirat Plage', name_en: 'Skhirat Beach', slug: 'skhirat-plage', code: 'NH-SKHIRAT-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sk-2', parent_id: 'loc-city-skhirat', location_type: 'neighborhood', name_ar: 'فال دور', name_fr: "Val d'Or", name_en: "Val d'Or", slug: 'skhirat-val-dor', code: 'NH-SKHIRAT-VALDOR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-kn-1', parent_id: 'loc-city-kenitra', location_type: 'neighborhood', name_ar: 'ميموزا', name_fr: 'Mimosa', name_en: 'Mimosa', slug: 'kenitra-mimosa', code: 'NH-KENITRA-MIMOSA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-kn-2', parent_id: 'loc-city-kenitra', location_type: 'neighborhood', name_ar: 'فال فلوري', name_fr: 'Val Fleuri', name_en: 'Val Fleuri', slug: 'kenitra-val-fleuri', code: 'NH-KENITRA-VALFLEURI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-kn-3', parent_id: 'loc-city-kenitra', location_type: 'neighborhood', name_ar: 'المهدية', name_fr: 'Mehdia', name_en: 'Mehdia', slug: 'kenitra-mehdia', code: 'NH-KENITRA-MEHDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-01 Tanger-Tétouan-Al Hoceïma neighborhoods
  { id: 'loc-nh-tg-1', parent_id: 'loc-city-tanger', location_type: 'neighborhood', name_ar: 'مالاباطا', name_fr: 'Malabata', name_en: 'Malabata', slug: 'tanger-malabata', code: 'NH-TANGER-MALABATA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tg-2', parent_id: 'loc-city-tanger', location_type: 'neighborhood', name_ar: 'مرشان', name_fr: 'Marshan', name_en: 'Marshan', slug: 'tanger-marshan', code: 'NH-TANGER-MARSHAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tg-3', parent_id: 'loc-city-tanger', location_type: 'neighborhood', name_ar: 'فال فلوري', name_fr: 'Val Fleuri', name_en: 'Val Fleuri', slug: 'tanger-val-fleuri', code: 'NH-TANGER-VALFLEURI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tg-4', parent_id: 'loc-city-tanger', location_type: 'neighborhood', name_ar: 'وسط المدينة', name_fr: 'Centre-ville', name_en: 'City Center', slug: 'tanger-centre-ville', code: 'NH-TANGER-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-as-1', parent_id: 'loc-city-asilah', location_type: 'neighborhood', name_ar: 'مارينا أصيلة', name_fr: 'Marina Asilah', name_en: 'Asilah Marina', slug: 'asilah-marina', code: 'NH-ASILAH-MARINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-as-2', parent_id: 'loc-city-asilah', location_type: 'neighborhood', name_ar: 'المدينة العتيقة', name_fr: "Médina d'Asilah", name_en: 'Asilah Medina', slug: 'asilah-medina', code: 'NH-ASILAH-MEDINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tt-1', parent_id: 'loc-city-tetouan', location_type: 'neighborhood', name_ar: 'تويلع', name_fr: 'Touabel', name_en: 'Touabel', slug: 'tetouan-touabel', code: 'NH-TETOUAN-TOUABEL', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-tt-2', parent_id: 'loc-city-tetouan', location_type: 'neighborhood', name_ar: 'حي الولاية', name_fr: 'Wilaya', name_en: 'Wilaya', slug: 'tetouan-wilaya', code: 'NH-TETOUAN-WILAYA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mr-1', parent_id: 'loc-city-martil', location_type: 'neighborhood', name_ar: 'كابو نيغرو', name_fr: 'Cabo Negro', name_en: 'Cabo Negro', slug: 'martil-cabo-negro', code: 'NH-MARTIL-CABONEGRO', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mr-2', parent_id: 'loc-city-martil', location_type: 'neighborhood', name_ar: 'كورنيش مرتيل', name_fr: 'Corniche Martil', name_en: 'Martil Corniche', slug: 'martil-corniche', code: 'NH-MARTIL-CORNICHE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-md-1', parent_id: 'loc-city-mdiq', location_type: 'neighborhood', name_ar: 'مارينا سمير', name_fr: 'Marina Smir', name_en: 'Marina Smir', slug: 'mdiq-marina-smir', code: 'NH-MDIQ-MARINASMIR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-md-2', parent_id: 'loc-city-mdiq', location_type: 'neighborhood', name_ar: 'ريستينكا', name_fr: 'Restinga', name_en: 'Restinga', slug: 'mdiq-restinga', code: 'NH-MDIQ-RESTINGA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ah-1', parent_id: 'loc-city-alhoceima', location_type: 'neighborhood', name_ar: 'كيمادو', name_fr: 'Quemado', name_en: 'Quemado', slug: 'alhoceima-quemado', code: 'NH-ALHOCEIMA-QUEMADO', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ah-2', parent_id: 'loc-city-alhoceima', location_type: 'neighborhood', name_ar: 'صبادية', name_fr: 'Sabadia', name_en: 'Sabadia', slug: 'alhoceima-sabadia', code: 'NH-ALHOCEIMA-SABADIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-02 Oriental neighborhoods
  { id: 'loc-nh-oj-1', parent_id: 'loc-city-oujda', location_type: 'neighborhood', name_ar: 'حي القدس', name_fr: 'Hay Al Qods', name_en: 'Hay Al Qods', slug: 'oujda-hay-al-qods', code: 'NH-OUJDA-QODS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-oj-2', parent_id: 'loc-city-oujda', location_type: 'neighborhood', name_ar: 'لازاري', name_fr: 'Lazaret', name_en: 'Lazaret', slug: 'oujda-lazaret', code: 'NH-OUJDA-LAZARET', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-nd-1', parent_id: 'loc-city-nador', location_type: 'neighborhood', name_ar: 'كورنيش الناظور', name_fr: 'Corniche Nador', name_en: 'Nador Corniche', slug: 'nador-corniche', code: 'NH-NADOR-CORNICHE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-nd-2', parent_id: 'loc-city-nador', location_type: 'neighborhood', name_ar: 'حي المطار', name_fr: 'Hay Al Matar', name_en: 'Hay Al Matar', slug: 'nador-hay-al-matar', code: 'NH-NADOR-MATAR', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sd-1', parent_id: 'loc-city-saidia', location_type: 'neighborhood', name_ar: 'مارينا السعيدية', name_fr: 'Marina Saïdia', name_en: 'Saidia Marina', slug: 'saidia-marina', code: 'NH-SAIDIA-MARINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sd-2', parent_id: 'loc-city-saidia', location_type: 'neighborhood', name_ar: 'شاطئ السعيدية', name_fr: 'Plage Saïdia', name_en: 'Saidia Beach', slug: 'saidia-plage', code: 'NH-SAIDIA-PLAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-03 Fès-Meknès neighborhoods
  { id: 'loc-nh-fe-1', parent_id: 'loc-city-fes', location_type: 'neighborhood', name_ar: 'المدينة الجديدة', name_fr: 'Ville Nouvelle', name_en: 'New Town', slug: 'fes-ville-nouvelle', code: 'NH-FES-VILLENOUVELLE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-fe-2', parent_id: 'loc-city-fes', location_type: 'neighborhood', name_ar: 'حي النرجس', name_fr: 'Narjiss', name_en: 'Narjiss', slug: 'fes-narjiss', code: 'NH-FES-NARJISS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-fe-3', parent_id: 'loc-city-fes', location_type: 'neighborhood', name_ar: 'طريق إيموزار', name_fr: "Route d'Immouzzer", name_en: 'Immouzzer Road', slug: 'fes-route-immouzzer', code: 'NH-FES-IMMOUZZER', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mk-1', parent_id: 'loc-city-meknes', location_type: 'neighborhood', name_ar: 'حمرية', name_fr: 'Hamria', name_en: 'Hamria', slug: 'meknes-hamria', code: 'NH-MEKNES-HAMRIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-mk-2', parent_id: 'loc-city-meknes', location_type: 'neighborhood', name_ar: 'مرجان', name_fr: 'Marjane', name_en: 'Marjane', slug: 'meknes-marjane', code: 'NH-MEKNES-MARJANE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-if-1', parent_id: 'loc-city-ifrane', location_type: 'neighborhood', name_ar: 'حي الأطلس', name_fr: 'Hay Atlas', name_en: 'Hay Atlas', slug: 'ifrane-hay-atlas', code: 'NH-IFRANE-ATLAS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-if-2', parent_id: 'loc-city-ifrane', location_type: 'neighborhood', name_ar: 'محيط الأخوين', name_fr: 'Al Akhawayn', name_en: 'Al Akhawayn', slug: 'ifrane-al-akhawayn', code: 'NH-IFRANE-AKHAWAYN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-05 Béni Mellal-Khénifra neighborhoods
  { id: 'loc-nh-bm-1', parent_id: 'loc-city-benimellal', location_type: 'neighborhood', name_ar: 'حي الأطلس', name_fr: 'Hay Al Atlas', name_en: 'Hay Al Atlas', slug: 'beni-mellal-atlas', code: 'NH-BENIMELLAL-ATLAS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bm-2', parent_id: 'loc-city-benimellal', location_type: 'neighborhood', name_ar: 'حي الشرف', name_fr: 'Hay Charaf', name_en: 'Hay Charaf', slug: 'beni-mellal-charaf', code: 'NH-BENIMELLAL-CHARAF', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-kh-1', parent_id: 'loc-city-khouribga', location_type: 'neighborhood', name_ar: 'حي الياسمينة', name_fr: 'El Yasmina', name_en: 'El Yasmina', slug: 'khouribga-yasmina', code: 'NH-KHOURIBGA-YASMINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-kh-2', parent_id: 'loc-city-khouribga', location_type: 'neighborhood', name_ar: 'حي القدس', name_fr: 'Hay Al Qods', name_en: 'Hay Al Qods', slug: 'khouribga-qods', code: 'NH-KHOURIBGA-QODS', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-07 Marrakech-Safi neighborhoods
  { id: 'loc-nh-ma-1', parent_id: 'loc-city-marrakech', location_type: 'neighborhood', name_ar: 'جليز', name_fr: 'Guéliz', name_en: 'Gueliz', slug: 'marrakech-gueliz', code: 'NH-MARRAKECH-GUELIZ', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ma-2', parent_id: 'loc-city-marrakech', location_type: 'neighborhood', name_ar: 'النخيل', name_fr: 'Palmeraie', name_en: 'Palmeraie', slug: 'marrakech-palmeraie', code: 'NH-MARRAKECH-PALMERAIE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ma-3', parent_id: 'loc-city-marrakech', location_type: 'neighborhood', name_ar: 'الحي الشتوي', name_fr: 'Hivernage', name_en: 'Hivernage', slug: 'marrakech-hivernage', code: 'NH-MARRAKECH-HIVERNAGE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ma-4', parent_id: 'loc-city-marrakech', location_type: 'neighborhood', name_ar: 'طريق أوريكا', name_fr: "Route de l'Ourika", name_en: 'Ourika Road', slug: 'marrakech-route-ourika', code: 'NH-MARRAKECH-OURIKA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sf-1', parent_id: 'loc-city-safi', location_type: 'neighborhood', name_ar: 'البلاطو', name_fr: 'Plateau', name_en: 'Plateau', slug: 'safi-plateau', code: 'NH-SAFI-PLATEAU', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-sf-2', parent_id: 'loc-city-safi', location_type: 'neighborhood', name_ar: 'سيدي بوزيد', name_fr: 'Sidi Bouzid', name_en: 'Sidi Bouzid', slug: 'safi-sidi-bouzid', code: 'NH-SAFI-SIDIBOUZID', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-es-1', parent_id: 'loc-city-essaouira', location_type: 'neighborhood', name_ar: 'المدينة العتيقة', name_fr: "Médina d'Essaouira", name_en: 'Essaouira Medina', slug: 'essaouira-medina', code: 'NH-ESSAOUIRA-MEDINA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-es-2', parent_id: 'loc-city-essaouira', location_type: 'neighborhood', name_ar: 'غزوة', name_fr: 'Ghazoua', name_en: 'Ghazoua', slug: 'essaouira-ghazoua', code: 'NH-ESSAOUIRA-GHAZOUA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-08 Drâa-Tafilalet neighborhoods
  { id: 'loc-nh-er-1', parent_id: 'loc-city-errachidia', location_type: 'neighborhood', name_ar: 'بوتالامين', name_fr: 'Boutalamine', name_en: 'Boutalamine', slug: 'errachidia-boutalamine', code: 'NH-ERRACHIDIA-BOUTALAMINE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-er-2', parent_id: 'loc-city-errachidia', location_type: 'neighborhood', name_ar: 'تاركة', name_fr: 'Targua', name_en: 'Targua', slug: 'errachidia-targua', code: 'NH-ERRACHIDIA-TARGUA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-oz-1', parent_id: 'loc-city-ouarzazate', location_type: 'neighborhood', name_ar: 'تابونت', name_fr: 'Tabounte', name_en: 'Tabounte', slug: 'ouarzazate-tabounte', code: 'NH-OUARZAZATE-TABOUNTE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-oz-2', parent_id: 'loc-city-ouarzazate', location_type: 'neighborhood', name_ar: 'حي المسيرة', name_fr: 'Hay Al Massira', name_en: 'Hay Al Massira', slug: 'ouarzazate-massira', code: 'NH-OUARZAZATE-MASSIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-09 Souss-Massa neighborhoods
  { id: 'loc-nh-ag-1', parent_id: 'loc-city-agadir', location_type: 'neighborhood', name_ar: 'فونتي', name_fr: 'Founty', name_en: 'Founty', slug: 'agadir-founty', code: 'NH-AGADIR-FOUNTY', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ag-2', parent_id: 'loc-city-agadir', location_type: 'neighborhood', name_ar: 'تالبرجت', name_fr: 'Talborjt', name_en: 'Talborjt', slug: 'agadir-talborjt', code: 'NH-AGADIR-TALBORJT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ag-3', parent_id: 'loc-city-agadir', location_type: 'neighborhood', name_ar: 'الحي المحمدي', name_fr: 'Hay Mohammadi', name_en: 'Hay Mohammadi', slug: 'agadir-hay-mohammadi', code: 'NH-AGADIR-MOHAMMADI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ag-4', parent_id: 'loc-city-agadir', location_type: 'neighborhood', name_ar: 'تاغازوت', name_fr: 'Taghazout', name_en: 'Taghazout', slug: 'agadir-taghazout', code: 'NH-AGADIR-TAGHAZOUT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 4, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-in-1', parent_id: 'loc-city-inezgane', location_type: 'neighborhood', name_ar: 'الدشيرة الجهادية', name_fr: 'Dcheira El Jihadia', name_en: 'Dcheira El Jihadia', slug: 'inezgane-dcheira', code: 'NH-INEZGANE-DCHEIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-in-2', parent_id: 'loc-city-inezgane', location_type: 'neighborhood', name_ar: 'وسط إنزكان', name_fr: 'Centre Inezgane', name_en: 'Inezgane Center', slug: 'inezgane-centre', code: 'NH-INEZGANE-CENTRE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-td-1', parent_id: 'loc-city-taroudant', location_type: 'neighborhood', name_ar: 'باب الزركان', name_fr: 'Bab Zorgan', name_en: 'Bab Zorgan', slug: 'taroudant-bab-zorgan', code: 'NH-TAROUDANT-BABZORGAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-td-2', parent_id: 'loc-city-taroudant', location_type: 'neighborhood', name_ar: 'المحمدية', name_fr: 'El Mohammedia', name_en: 'El Mohammedia', slug: 'taroudant-mohammedia', code: 'NH-TAROUDANT-MOHAMMEDIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-10 Guelmim-Oued Noun neighborhoods
  { id: 'loc-nh-gm-1', parent_id: 'loc-city-guelmim', location_type: 'neighborhood', name_ar: 'باب الصحراء', name_fr: 'Bab Sahara', name_en: 'Bab Sahara', slug: 'guelmim-bab-sahara', code: 'NH-GUELMIM-BABSAHARA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-gm-2', parent_id: 'loc-city-guelmim', location_type: 'neighborhood', name_ar: 'تاييرت', name_fr: 'Tayert', name_en: 'Tayert', slug: 'guelmim-tayert', code: 'NH-GUELMIM-TAYERT', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ttan-1', parent_id: 'loc-city-tantan', location_type: 'neighborhood', name_ar: 'الوطية', name_fr: 'El Ouatia', name_en: 'El Ouatia', slug: 'tantan-el-ouatia', code: 'NH-TANTAN-OUATIA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ttan-2', parent_id: 'loc-city-tantan', location_type: 'neighborhood', name_ar: 'الحي الجديد', name_fr: 'Hay Al Jadid', name_en: 'Hay Al Jadid', slug: 'tantan-hay-al-jadid', code: 'NH-TANTAN-JADID', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-11 Laâyoune-Sakia El Hamra neighborhoods
  { id: 'loc-nh-ly-1', parent_id: 'loc-city-laayoune', location_type: 'neighborhood', name_ar: 'فم الواد', name_fr: 'Foum El Oued', name_en: 'Foum El Oued', slug: 'laayoune-foum-el-oued', code: 'NH-LAAYOUNE-FOUMELOUED', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-ly-2', parent_id: 'loc-city-laayoune', location_type: 'neighborhood', name_ar: 'حي المسيرة', name_fr: 'Hay Al Massira', name_en: 'Hay Al Massira', slug: 'laayoune-hay-al-massira', code: 'NH-LAAYOUNE-MASSIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bj-1', parent_id: 'loc-city-boujdour', location_type: 'neighborhood', name_ar: 'حي الأمان', name_fr: 'Hay Al Aman', name_en: 'Hay Al Aman', slug: 'boujdour-hay-al-aman', code: 'NH-BOUJDOUR-AMAN', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-bj-2', parent_id: 'loc-city-boujdour', location_type: 'neighborhood', name_ar: 'كورنيش بوجدور', name_fr: 'Corniche Boujdour', name_en: 'Boujdour Corniche', slug: 'boujdour-corniche', code: 'NH-BOUJDOUR-CORNICHE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },

  // MA-12 Dakhla-Oued Ed-Dahab neighborhoods
  { id: 'loc-nh-dk-1', parent_id: 'loc-city-dakhla', location_type: 'neighborhood', name_ar: 'بحيرة الداخلة', name_fr: 'Lagune de Dakhla', name_en: 'Dakhla Lagoon', slug: 'dakhla-lagune', code: 'NH-DAKHLA-LAGUNE', country_code: 'MA', is_active: true, is_archived: false, sort_order: 1, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-dk-2', parent_id: 'loc-city-dakhla', location_type: 'neighborhood', name_ar: 'حي المسيرة', name_fr: 'Hay Al Massira', name_en: 'Hay Al Massira', slug: 'dakhla-hay-al-massira', code: 'NH-DAKHLA-MASSIRA', country_code: 'MA', is_active: true, is_archived: false, sort_order: 2, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
  { id: 'loc-nh-dk-3', parent_id: 'loc-city-dakhla', location_type: 'neighborhood', name_ar: 'الحي الحسني', name_fr: 'Hay El Hassani', name_en: 'Hay El Hassani', slug: 'dakhla-hay-hassani', code: 'NH-DAKHLA-HASSANI', country_code: 'MA', is_active: true, is_archived: false, sort_order: 3, latitude: null, longitude: null, created_at: SEED_TS, updated_at: SEED_TS },
]

export const DEFAULT_LOCATION_EN_BY_CODE: Record<string, string> = Object.fromEntries(
  DEFAULT_LOCATIONS.map((loc) => [loc.code, loc.name_en || '']),
)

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

export const DEFAULT_PROPERTY_TYPE_EN_BY_CODE: Record<string, string> = Object.fromEntries(
  DEFAULT_PROPERTY_TYPES.map((item) => [item.code, item.name_en || '']),
)

export const DEFAULT_PROPERTY_USAGE_EN_BY_CODE: Record<string, string> = Object.fromEntries(
  DEFAULT_PROPERTY_USAGES.map((item) => [item.code, item.name_en || '']),
)

export const DEFAULT_TRANSACTION_TYPE_EN_BY_CODE: Record<string, string> = Object.fromEntries(
  DEFAULT_TRANSACTION_TYPES.map((item) => [item.code, item.name_en || '']),
)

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
 *
 * When `requireParent` is true, omitting the parent returns [] instead of falling
 * back to unrelated nationwide items (Avito-style strict cascading UI behavior).
 */
export function getFilteredProvinces(
  locations: LocationNode[],
  regionId?: string | null,
  options: { requireParent?: boolean } = {},
): LocationNode[] {
  if (!regionId) {
    return options.requireParent
      ? []
      : getLocationsByType(locations, 'province_prefecture')
  }
  return getLocationsByType(locations, 'province_prefecture', regionId)
}

export function getFilteredCities(
  locations: LocationNode[],
  filters: {
    regionId?: string | null
    provinceId?: string | null
    requireParent?: boolean
  } = {},
): LocationNode[] {
  const allCities = getLocationsByType(locations, 'city_commune')
  if (filters.provinceId) {
    return allCities.filter((c) => c.parent_id === filters.provinceId)
  }
  if (filters.regionId) {
    if (filters.requireParent) {
      // Strictly require province selection first when provinces exist in region,
      // unless direct region->city legacy links exist and caller asks by region.
      const provincesInRegion = getLocationsByType(
        locations,
        'province_prefecture',
        filters.regionId,
      )
      if (provincesInRegion.length > 0) {
        return allCities.filter((c) => c.parent_id === filters.regionId)
      }
      return allCities.filter((c) => c.parent_id === filters.regionId)
    }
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
  return filters.requireParent ? [] : allCities
}

export function getFilteredNeighborhoods(
  locations: LocationNode[],
  filters: {
    cityId?: string | null
    cityNameAr?: string | null
    regionId?: string | null
    provinceId?: string | null
    requireParent?: boolean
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

  if (filters.requireParent) {
    return []
  }

  if (filters.provinceId || filters.regionId) {
    return allNeighborhoods.filter(
      (n) => n.parent_id !== null && scopedCityIds.has(n.parent_id),
    )
  }

  return allNeighborhoods
}

export interface LocationHierarchyAuditResult {
  valid: boolean
  total: number
  countsByType: Record<LocationType, number>
  duplicateIds: string[]
  duplicateSlugs: string[]
  duplicateCodes: string[]
  missingLocalizedNames: Array<{ id: string; missing: Array<'ar' | 'fr' | 'en'> }>
  orphanParentRefs: Array<{ id: string; parent_id: string; location_type: LocationType }>
  invalidParentTypes: Array<{
    id: string
    location_type: LocationType
    parent_id: string | null
    parent_type: LocationType | null
  }>
  cycles: string[]
  regionsWithoutProvinces: string[]
  provincesWithoutCities: string[]
}

export function auditLocationHierarchy(
  locations: LocationNode[],
): LocationHierarchyAuditResult {
  const byId = new Map<string, LocationNode>()
  const idCounts = new Map<string, number>()
  const slugCounts = new Map<string, number>()
  const codeCounts = new Map<string, number>()
  const countsByType: Record<LocationType, number> = {
    region: 0,
    province_prefecture: 0,
    city_commune: 0,
    neighborhood: 0,
  }

  for (const loc of locations) {
    countsByType[loc.location_type] += 1
    byId.set(loc.id, loc)
    idCounts.set(loc.id, (idCounts.get(loc.id) || 0) + 1)
    if (loc.slug) slugCounts.set(loc.slug, (slugCounts.get(loc.slug) || 0) + 1)
    if (loc.code) codeCounts.set(loc.code, (codeCounts.get(loc.code) || 0) + 1)
  }

  const duplicateIds = Array.from(idCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([id]) => id)
  const duplicateSlugs = Array.from(slugCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([slug]) => slug)
  const duplicateCodes = Array.from(codeCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([code]) => code)

  const missingLocalizedNames: LocationHierarchyAuditResult['missingLocalizedNames'] = []
  const orphanParentRefs: LocationHierarchyAuditResult['orphanParentRefs'] = []
  const invalidParentTypes: LocationHierarchyAuditResult['invalidParentTypes'] = []
  const cycles: string[] = []

  for (const loc of locations) {
    const missing: Array<'ar' | 'fr' | 'en'> = []
    if (!loc.name_ar?.trim()) missing.push('ar')
    if (!loc.name_fr?.trim()) missing.push('fr')
    if (!loc.name_en?.trim()) missing.push('en')
    if (missing.length > 0) {
      missingLocalizedNames.push({ id: loc.id, missing })
    }

    if (loc.location_type === 'region') {
      if (loc.parent_id !== null) {
        invalidParentTypes.push({
          id: loc.id,
          location_type: loc.location_type,
          parent_id: loc.parent_id,
          parent_type: byId.get(loc.parent_id)?.location_type || null,
        })
      }
    } else if (!loc.parent_id) {
      invalidParentTypes.push({
        id: loc.id,
        location_type: loc.location_type,
        parent_id: null,
        parent_type: null,
      })
    } else {
      const parent = byId.get(loc.parent_id)
      if (!parent) {
        orphanParentRefs.push({
          id: loc.id,
          parent_id: loc.parent_id,
          location_type: loc.location_type,
        })
      } else {
        const expectedOk =
          (loc.location_type === 'province_prefecture' &&
            parent.location_type === 'region') ||
          (loc.location_type === 'city_commune' &&
            (parent.location_type === 'province_prefecture' ||
              parent.location_type === 'region')) ||
          (loc.location_type === 'neighborhood' &&
            parent.location_type === 'city_commune')
        if (!expectedOk) {
          invalidParentTypes.push({
            id: loc.id,
            location_type: loc.location_type,
            parent_id: loc.parent_id,
            parent_type: parent.location_type,
          })
        }
      }
    }

    // Cycle check
    const seen = new Set<string>([loc.id])
    let cursor = loc.parent_id ? byId.get(loc.parent_id) : undefined
    while (cursor) {
      if (seen.has(cursor.id)) {
        cycles.push(loc.id)
        break
      }
      seen.add(cursor.id)
      cursor = cursor.parent_id ? byId.get(cursor.parent_id) : undefined
    }
  }

  const regions = locations.filter((l) => l.location_type === 'region')
  const provinces = locations.filter((l) => l.location_type === 'province_prefecture')
  const cities = locations.filter((l) => l.location_type === 'city_commune')

  const regionsWithoutProvinces = regions
    .filter((reg) => !provinces.some((p) => p.parent_id === reg.id))
    .map((reg) => reg.id)

  const provincesWithoutCities = provinces
    .filter((prov) => !cities.some((c) => c.parent_id === prov.id))
    .map((prov) => prov.id)

  const valid =
    duplicateIds.length === 0 &&
    duplicateSlugs.length === 0 &&
    duplicateCodes.length === 0 &&
    missingLocalizedNames.length === 0 &&
    orphanParentRefs.length === 0 &&
    invalidParentTypes.length === 0 &&
    cycles.length === 0

  return {
    valid,
    total: locations.length,
    countsByType,
    duplicateIds,
    duplicateSlugs,
    duplicateCodes,
    missingLocalizedNames,
    orphanParentRefs,
    invalidParentTypes,
    cycles,
    regionsWithoutProvinces,
    provincesWithoutCities,
  }
}

export function inspectAndRepairPropertyLocation(
  locations: LocationNode[],
  stored: {
    region_id?: string | null
    province_id?: string | null
    city_id?: string | null
    neighborhood_id?: string | null
    city?: string
    neighborhood?: string
  },
): {
  region_id: string
  province_id: string
  city_id: string
  neighborhood_id: string
  city: string
  neighborhood: string
  hadConflict: boolean
  unlistedNeighborhood: boolean
} {
  const byId = new Map(locations.map((l) => [l.id, l]))

  // 1. Validate stored IDs individually
  const storedNh =
    stored.neighborhood_id &&
    byId.get(stored.neighborhood_id)?.location_type === 'neighborhood'
      ? byId.get(stored.neighborhood_id)!
      : null
  const storedCity =
    stored.city_id && byId.get(stored.city_id)?.location_type === 'city_commune'
      ? byId.get(stored.city_id)!
      : null
  const storedProv =
    stored.province_id &&
    byId.get(stored.province_id)?.location_type === 'province_prefecture'
      ? byId.get(stored.province_id)!
      : null
  const storedReg =
    stored.region_id && byId.get(stored.region_id)?.location_type === 'region'
      ? byId.get(stored.region_id)!
      : null

  // 2. Resolve canonical city node
  let resolvedCityNode: LocationNode | null = storedCity
  if (!resolvedCityNode && storedNh) {
    const nhAnc = resolveLocationAncestry(locations, storedNh.id)
    if (nhAnc.city_id) resolvedCityNode = byId.get(nhAnc.city_id) || null
  }
  if (!resolvedCityNode && stored.city?.trim()) {
    resolvedCityNode =
      resolveCityHierarchy(locations, {
        cityName: stored.city,
        provinceId: storedProv?.id,
        regionId: storedReg?.id,
      }).cityNode ||
      resolveCityHierarchy(locations, { cityName: stored.city }).cityNode
  }

  // 3. Resolve canonical neighborhood node ONLY inside resolvedCityNode
  let resolvedNhNode: LocationNode | null = null
  if (resolvedCityNode) {
    if (storedNh && storedNh.parent_id === resolvedCityNode.id) {
      resolvedNhNode = storedNh
    } else if (stored.neighborhood?.trim()) {
      const cleanNh = stored.neighborhood.trim().toLowerCase()
      resolvedNhNode =
        getFilteredNeighborhoods(locations, { cityId: resolvedCityNode.id }).find(
          (n) =>
            n.name_ar === stored.neighborhood?.trim() ||
            n.name_fr.toLowerCase() === cleanNh ||
            (n.name_en || '').toLowerCase() === cleanNh,
        ) || null
    }
  }

  // 4. Derive canonical ancestry strictly from the deepest valid node
  let region_id = ''
  let province_id = ''
  let city_id = ''
  let neighborhood_id = ''

  if (resolvedNhNode) {
    const anc = resolveLocationAncestry(locations, resolvedNhNode.id)
    region_id = anc.region_id || ''
    province_id = anc.province_id || ''
    city_id = anc.city_id || ''
    neighborhood_id = anc.neighborhood_id || ''
  } else if (resolvedCityNode) {
    const anc = resolveLocationAncestry(locations, resolvedCityNode.id)
    region_id = anc.region_id || ''
    province_id = anc.province_id || ''
    city_id = anc.city_id || ''
  } else if (storedProv) {
    const anc = resolveLocationAncestry(locations, storedProv.id)
    region_id = anc.region_id || ''
    province_id = anc.province_id || ''
  } else if (storedReg) {
    region_id = storedReg.id
  }

  // 5. Detect whether stored hierarchy had any stale/corrupt mismatch
  const hadConflict = Boolean(
    (stored.region_id && stored.region_id !== region_id) ||
      (stored.province_id && stored.province_id !== province_id) ||
      (stored.city_id && stored.city_id !== city_id) ||
      (stored.neighborhood_id && stored.neighborhood_id !== neighborhood_id),
  )

  const cityName = resolvedCityNode?.name_ar || (stored.city || '').trim()
  const nhName =
    resolvedNhNode?.name_ar ||
    (hadConflict && stored.neighborhood_id && !resolvedNhNode
      ? ''
      : (stored.neighborhood || '').trim())
  const unlistedNeighborhood = Boolean(nhName && !resolvedNhNode)

  return {
    region_id,
    province_id,
    city_id,
    neighborhood_id,
    city: cityName,
    neighborhood: nhName,
    hadConflict,
    unlistedNeighborhood,
  }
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
