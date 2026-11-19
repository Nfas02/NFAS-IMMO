-- NFAS IMMO — Migration 007
-- Complete 4-Level Moroccan Location Hierarchy across all 12 official regions
-- Strictly additive & idempotent. Preserves all existing locations, UUIDs, and property references.

-- 1. Optional structured location FKs on inquiries for owner/agency submissions
alter table public.inquiries
  add column if not exists region_id uuid references public.locations(id) on delete set null,
  add column if not exists province_id uuid references public.locations(id) on delete set null,
  add column if not exists city_id uuid references public.locations(id) on delete set null,
  add column if not exists neighborhood_id uuid references public.locations(id) on delete set null;

create index if not exists idx_inquiries_location_ids
  on public.inquiries(region_id, province_id, city_id, neighborhood_id);

-- 2. Seed Provinces & Prefectures across all 12 official Moroccan regions
with prov_seed(region_code, name_ar, name_fr, name_en, slug, code, sort_order) as (
  values
    -- MA-06 Casablanca-Settat
    ('MA-06', 'إقليم بنسليمان', 'Province de Benslimane', 'Benslimane Province', 'province-benslimane', 'MA-06-BENSLIMANE', 1),
    ('MA-06', 'عمالة الدار البيضاء', 'Préfecture de Casablanca', 'Casablanca Prefecture', 'prefecture-casablanca', 'MA-06-CASABLANCA', 2),
    ('MA-06', 'عمالة المحمدية', 'Préfecture de Mohammedia', 'Mohammedia Prefecture', 'prefecture-mohammedia', 'MA-06-MOHAMMEDIA', 3),
    ('MA-06', 'إقليم النواصر', 'Province de Nouaceur', 'Nouaceur Province', 'province-nouaceur', 'MA-06-NOUACEUR', 4),
    ('MA-06', 'إقليم مديونة', 'Province de Médiouna', 'Mediouna Province', 'province-mediouna', 'MA-06-MEDIOUNA', 5),
    ('MA-06', 'إقليم برشيد', 'Province de Berrechid', 'Berrechid Province', 'province-berrechid', 'MA-06-BERRECHID', 6),
    ('MA-06', 'إقليم سطات', 'Province de Settat', 'Settat Province', 'province-settat', 'MA-06-SETTAT', 7),
    ('MA-06', 'إقليم الجديدة', 'Province d''El Jadida', 'El Jadida Province', 'province-el-jadida', 'MA-06-ELJADIDA', 8),
    -- MA-04 Rabat-Salé-Kénitra
    ('MA-04', 'عمالة الرباط', 'Préfecture de Rabat', 'Rabat Prefecture', 'prefecture-rabat', 'MA-04-RABAT', 1),
    ('MA-04', 'عمالة سلا', 'Préfecture de Salé', 'Sale Prefecture', 'prefecture-sale', 'MA-04-SALE', 2),
    ('MA-04', 'عمالة الصخيرات - تمارة', 'Préfecture de Skhirat-Témara', 'Skhirat-Temara Prefecture', 'prefecture-skhirat-temara', 'MA-04-SKHIRAT-TEMARA', 3),
    ('MA-04', 'إقليم القنيطرة', 'Province de Kénitra', 'Kenitra Province', 'province-kenitra', 'MA-04-KENITRA', 4),
    -- MA-01 Tanger-Tétouan-Al Hoceïma
    ('MA-01', 'عمالة طنجة - أصيلة', 'Préfecture de Tanger-Assilah', 'Tangier-Assilah Prefecture', 'prefecture-tanger-assilah', 'MA-01-TANGER', 1),
    ('MA-01', 'إقليم تطوان', 'Province de Tétouan', 'Tetouan Province', 'province-tetouan', 'MA-01-TETOUAN', 2),
    ('MA-01', 'عمالة المضيق - الفنيدق', 'Préfecture de M''diq-Fnideq', 'M''diq-Fnideq Prefecture', 'prefecture-mdiq-fnideq', 'MA-01-MDIQ', 3),
    ('MA-01', 'إقليم الحسيمة', 'Province d''Al Hoceïma', 'Al Hoceima Province', 'province-al-hoceima', 'MA-01-ALHOCEIMA', 4),
    -- MA-02 Oriental
    ('MA-02', 'عمالة وجدة - أنجاد', 'Préfecture d''Oujda-Angad', 'Oujda-Angad Prefecture', 'prefecture-oujda-angad', 'MA-02-OUJDA', 1),
    ('MA-02', 'إقليم الناظور', 'Province de Nador', 'Nador Province', 'province-nador', 'MA-02-NADOR', 2),
    ('MA-02', 'إقليم بركان', 'Province de Berkane', 'Berkane Province', 'province-berkane', 'MA-02-BERKANE', 3),
    -- MA-03 Fès-Meknès
    ('MA-03', 'عمالة فاس', 'Préfecture de Fès', 'Fes Prefecture', 'prefecture-fes', 'MA-03-FES', 1),
    ('MA-03', 'عمالة مكناس', 'Préfecture de Meknès', 'Meknes Prefecture', 'prefecture-meknes', 'MA-03-MEKNES', 2),
    ('MA-03', 'إقليم إفران', 'Province d''Ifrane', 'Ifrane Province', 'province-ifrane', 'MA-03-IFRANE', 3),
    -- MA-05 Béni Mellal-Khénifra
    ('MA-05', 'إقليم بني ملال', 'Province de Béni Mellal', 'Beni Mellal Province', 'province-beni-mellal', 'MA-05-BENIMELLAL', 1),
    ('MA-05', 'إقليم خريبكة', 'Province de Khouribga', 'Khouribga Province', 'province-khouribga', 'MA-05-KHOURIBGA', 2),
    -- MA-07 Marrakech-Safi
    ('MA-07', 'عمالة مراكش', 'Préfecture de Marrakech', 'Marrakech Prefecture', 'prefecture-marrakech', 'MA-07-MARRAKECH', 1),
    ('MA-07', 'إقليم آسفي', 'Province de Safi', 'Safi Province', 'province-safi', 'MA-07-SAFI', 2),
    ('MA-07', 'إقليم الصويرة', 'Province d''Essaouira', 'Essaouira Province', 'province-essaouira', 'MA-07-ESSAOUIRA', 3),
    -- MA-08 Drâa-Tafilalet
    ('MA-08', 'إقليم الرشيدية', 'Province d''Errachidia', 'Errachidia Province', 'province-errachidia', 'MA-08-ERRACHIDIA', 1),
    ('MA-08', 'إقليم ورزازات', 'Province de Ouarzazate', 'Ouarzazate Province', 'province-ouarzazate', 'MA-08-OUARZAZATE', 2),
    -- MA-09 Souss-Massa
    ('MA-09', 'عمالة أكادير إداوتنان', 'Préfecture d''Agadir Ida-Outanane', 'Agadir Ida-Outanane Prefecture', 'prefecture-agadir-ida-outanane', 'MA-09-AGADIR', 1),
    ('MA-09', 'عمالة إنزكان أيت ملول', 'Préfecture d''Inezgane-Aït Melloul', 'Inezgane-Ait Melloul Prefecture', 'prefecture-inezgane-ait-melloul', 'MA-09-INEZGANE', 2),
    ('MA-09', 'إقليم تارودانت', 'Province de Taroudant', 'Taroudant Province', 'province-taroudant', 'MA-09-TAROUDANT', 3),
    -- MA-10 Guelmim-Oued Noun
    ('MA-10', 'إقليم كلميم', 'Province de Guelmim', 'Guelmim Province', 'province-guelmim', 'MA-10-GUELMIM', 1),
    ('MA-10', 'إقليم طانطان', 'Province de Tan-Tan', 'Tan-Tan Province', 'province-tantan', 'MA-10-TANTAN', 2),
    -- MA-11 Laâyoune-Sakia El Hamra
    ('MA-11', 'إقليم العيون', 'Province de Laâyoune', 'Laayoune Province', 'province-laayoune', 'MA-11-LAAYOUNE', 1),
    ('MA-11', 'إقليم بوجدور', 'Province de Boujdour', 'Boujdour Province', 'province-boujdour', 'MA-11-BOUJDOUR', 2),
    -- MA-12 Dakhla-Oued Ed-Dahab
    ('MA-12', 'إقليم وادي الذهب', 'Province d''Oued Ed-Dahab', 'Oued Ed-Dahab Province', 'province-oued-ed-dahab', 'MA-12-DAKHLA', 1)
)
insert into public.locations (parent_id, location_type, name_ar, name_fr, name_en, slug, code, country_code, sort_order)
select r.id, 'province_prefecture', s.name_ar, s.name_fr, s.name_en, s.slug, s.code, 'MA', s.sort_order
from prov_seed s
join public.locations r on r.code = s.region_code
on conflict (code) do nothing;

-- 3. Seed Cities / Communes across all 12 regions
with city_seed(prov_code, name_ar, name_fr, name_en, slug, code, sort_order, lat, lng) as (
  values
    ('MA-06-BENSLIMANE', 'بنسليمان', 'Benslimane', 'Benslimane', 'benslimane', 'CITY-BENSLIMANE', 1, 33.6167, -7.1167),
    ('MA-06-BENSLIMANE', 'المنصورية', 'El Mansouria', 'El Mansouria', 'el-mansouria', 'CITY-MANSOURIA', 2, 33.7436, -7.3025),
    ('MA-06-BENSLIMANE', 'بوزنيقة', 'Bouznika', 'Bouznika', 'bouznika', 'CITY-BOUZNIKA', 3, 33.7894, -7.1597),
    ('MA-06-CASABLANCA', 'الدار البيضاء', 'Casablanca', 'Casablanca', 'casablanca', 'CITY-CASABLANCA', 4, 33.5731, -7.5898),
    ('MA-06-MOHAMMEDIA', 'المحمدية', 'Mohammedia', 'Mohammedia', 'mohammedia', 'CITY-MOHAMMEDIA', 5, 33.6866, -7.3829),
    ('MA-06-NOUACEUR', 'بوسكورة', 'Bouskoura', 'Bouskoura', 'bouskoura', 'CITY-BOUSKOURA', 6, 33.4489, -7.6486),
    ('MA-06-NOUACEUR', 'النواصر', 'Nouaceur', 'Nouaceur', 'nouaceur', 'CITY-NOUACEUR', 7, 33.3688, -7.6119),
    ('MA-06-MEDIOUNA', 'تيط مليل', 'Tit Mellil', 'Tit Mellil', 'tit-mellil', 'CITY-TITMELLIL', 8, 33.5533, -7.4825),
    ('MA-06-BERRECHID', 'برشيد', 'Berrechid', 'Berrechid', 'berrechid', 'CITY-BERRECHID', 9, 33.2655, -7.5875),
    ('MA-06-BERRECHID', 'حد السوالم', 'Had Soualem', 'Had Soualem', 'had-soualem', 'CITY-HADSOUALEM', 10, 33.4189, -7.8422),
    ('MA-06-SETTAT', 'سطات', 'Settat', 'Settat', 'settat', 'CITY-SETTAT', 11, 33.001, -7.6166),
    ('MA-06-ELJADIDA', 'الجديدة', 'El Jadida', 'El Jadida', 'el-jadida', 'CITY-ELJADIDA', 12, 33.2316, -8.5007),
    ('MA-06-ELJADIDA', 'أزمور', 'Azemmour', 'Azemmour', 'azemmour', 'CITY-AZEMMOUR', 13, 33.2878, -8.3422),
    ('MA-04-RABAT', 'الرباط', 'Rabat', 'Rabat', 'rabat', 'CITY-RABAT', 14, 34.0209, -6.8416),
    ('MA-04-SALE', 'سلا', 'Salé', 'Sale', 'sale', 'CITY-SALE', 15, 34.0531, -6.7985),
    ('MA-04-SKHIRAT-TEMARA', 'تمارة', 'Témara', 'Temara', 'temara', 'CITY-TEMARA', 16, 33.9287, -6.9066),
    ('MA-04-SKHIRAT-TEMARA', 'الصخيرات', 'Skhirat', 'Skhirat', 'skhirat', 'CITY-SKHIRAT', 17, 33.8528, -7.0319),
    ('MA-04-KENITRA', 'القنيطرة', 'Kénitra', 'Kenitra', 'kenitra', 'CITY-KENITRA', 18, 34.261, -6.5802),
    ('MA-01-TANGER', 'طنجة', 'Tanger', 'Tangier', 'tanger', 'CITY-TANGER', 19, 35.7595, -5.834),
    ('MA-01-TANGER', 'أصيلة', 'Asilah', 'Asilah', 'asilah', 'CITY-ASILAH', 20, 35.4652, -6.0348),
    ('MA-01-TETOUAN', 'تطوان', 'Tétouan', 'Tetouan', 'tetouan', 'CITY-TETOUAN', 21, 35.5889, -5.3626),
    ('MA-01-TETOUAN', 'مرتيل', 'Martil', 'Martil', 'martil', 'CITY-MARTIL', 22, 35.6166, -5.2752),
    ('MA-01-MDIQ', 'المضيق', 'M''diq', 'M''diq', 'mdiq', 'CITY-MDIQ', 23, 35.6858, -5.3253),
    ('MA-01-ALHOCEIMA', 'الحسيمة', 'Al Hoceïma', 'Al Hoceima', 'al-hoceima', 'CITY-ALHOCEIMA', 24, 35.2517, -3.9372),
    ('MA-02-OUJDA', 'وجدة', 'Oujda', 'Oujda', 'oujda', 'CITY-OUJDA', 25, 34.6814, -1.9086),
    ('MA-02-NADOR', 'الناظور', 'Nador', 'Nador', 'nador', 'CITY-NADOR', 26, 35.1681, -2.9335),
    ('MA-02-BERKANE', 'السعيدية', 'Saïdia', 'Saidia', 'saidia', 'CITY-SAIDIA', 27, 35.0869, -2.2303),
    ('MA-03-FES', 'فاس', 'Fès', 'Fes', 'fes', 'CITY-FES', 28, 34.0181, -5.0078),
    ('MA-03-MEKNES', 'مكناس', 'Meknès', 'Meknes', 'meknes', 'CITY-MEKNES', 29, 33.8935, -5.5473),
    ('MA-03-IFRANE', 'إفران', 'Ifrane', 'Ifrane', 'ifrane', 'CITY-IFRANE', 30, 33.5228, -5.111),
    ('MA-05-BENIMELLAL', 'بني ملال', 'Béni Mellal', 'Beni Mellal', 'beni-mellal', 'CITY-BENIMELLAL', 31, 32.3373, -6.3498),
    ('MA-05-KHOURIBGA', 'خريبكة', 'Khouribga', 'Khouribga', 'khouribga', 'CITY-KHOURIBGA', 32, 32.8811, -6.9063),
    ('MA-07-MARRAKECH', 'مراكش', 'Marrakech', 'Marrakech', 'marrakech', 'CITY-MARRAKECH', 33, 31.6295, -7.9811),
    ('MA-07-SAFI', 'آسفي', 'Safi', 'Safi', 'safi', 'CITY-SAFI', 34, 32.2994, -9.2372),
    ('MA-07-ESSAOUIRA', 'الصويرة', 'Essaouira', 'Essaouira', 'essaouira', 'CITY-ESSAOUIRA', 35, 31.5085, -9.7595),
    ('MA-08-ERRACHIDIA', 'الرشيدية', 'Errachidia', 'Errachidia', 'errachidia', 'CITY-ERRACHIDIA', 36, 31.9314, -4.4266),
    ('MA-08-OUARZAZATE', 'ورزازات', 'Ouarzazate', 'Ouarzazate', 'ouarzazate', 'CITY-OUARZAZATE', 37, 30.9189, -6.8934),
    ('MA-09-AGADIR', 'أكادير', 'Agadir', 'Agadir', 'agadir', 'CITY-AGADIR', 38, 30.4278, -9.5981),
    ('MA-09-INEZGANE', 'إنزكان', 'Inezgane', 'Inezgane', 'inezgane', 'CITY-INEZGANE', 39, 30.3558, -9.5364),
    ('MA-09-TAROUDANT', 'تارودانت', 'Taroudant', 'Taroudant', 'taroudant', 'CITY-TAROUDANT', 40, 30.4703, -8.877),
    ('MA-10-GUELMIM', 'كلميم', 'Guelmim', 'Guelmim', 'guelmim', 'CITY-GUELMIM', 41, 28.987, -10.0574),
    ('MA-10-TANTAN', 'طانطان', 'Tan-Tan', 'Tan-Tan', 'tan-tan', 'CITY-TANTAN', 42, 28.438, -11.1032),
    ('MA-11-LAAYOUNE', 'العيون', 'Laâyoune', 'Laayoune', 'laayoune', 'CITY-LAAYOUNE', 43, 27.1536, -13.2033),
    ('MA-11-BOUJDOUR', 'بوجدور', 'Boujdour', 'Boujdour', 'boujdour', 'CITY-BOUJDOUR', 44, 26.1257, -14.4847),
    ('MA-12-DAKHLA', 'الداخلة', 'Dakhla', 'Dakhla', 'dakhla', 'CITY-DAKHLA', 45, 23.6848, -15.9579)
)
insert into public.locations (parent_id, location_type, name_ar, name_fr, name_en, slug, code, country_code, sort_order, latitude, longitude)
select p.id, 'city_commune', s.name_ar, s.name_fr, s.name_en, s.slug, s.code, 'MA', s.sort_order, s.lat, s.lng
from city_seed s
join public.locations p on p.code = s.prov_code
on conflict (code) do nothing;

-- 4. Seed Neighborhoods across all newly seeded cities
with nh_seed(city_code, name_ar, name_fr, name_en, slug, code, sort_order) as (
  values
    ('CITY-CASABLANCA', 'سيدي معروف', 'Sidi Maârouf', 'Sidi Maarouf', 'casablanca-sidi-maarouf', 'NH-CASABLANCA-SIDI-MAAROUF', 5),
    ('CITY-CASABLANCA', 'كاليفورنيا', 'Californie', 'Californie', 'casablanca-californie', 'NH-CASABLANCA-CALIFORNIE', 6),
    ('CITY-BOUSKOURA', 'المدينة الخضراء', 'Ville Verte', 'Green City', 'bouskoura-ville-verte', 'NH-BOUSKOURA-VILLE-VERTE', 1),
    ('CITY-BOUSKOURA', 'فيكتوريا', 'Victoria', 'Victoria', 'bouskoura-victoria', 'NH-BOUSKOURA-VICTORIA', 2),
    ('CITY-BOUSKOURA', 'أولاد صالح', 'Ouled Saleh', 'Ouled Saleh', 'bouskoura-ouled-saleh', 'NH-BOUSKOURA-OULED-SALEH', 3),
    ('CITY-NOUACEUR', 'أيروبول النواصر', 'Aéropole Nouaceur', 'Nouaceur Aeropole', 'nouaceur-aeropole', 'NH-NOUACEUR-AEROPOLE', 1),
    ('CITY-NOUACEUR', 'مركز النواصر', 'Centre Nouaceur', 'Nouaceur Center', 'nouaceur-centre', 'NH-NOUACEUR-CENTRE', 2),
    ('CITY-NOUACEUR', 'حي النهضة', 'Hay Ennahda', 'Hay Ennahda', 'nouaceur-hay-ennahda', 'NH-NOUACEUR-ENNAHDA', 3),
    ('CITY-TITMELLIL', 'مركز تيط مليل', 'Centre Tit Mellil', 'Tit Mellil Center', 'tit-mellil-centre', 'NH-TITMELLIL-CENTRE', 1),
    ('CITY-TITMELLIL', 'حي الفتح', 'Hay El Fath', 'Hay El Fath', 'tit-mellil-el-fath', 'NH-TITMELLIL-FATH', 2),
    ('CITY-BERRECHID', 'الحي الحسني', 'Hay Hassani', 'Hay Hassani', 'berrechid-hay-hassani', 'NH-BERRECHID-HASSANI', 1),
    ('CITY-BERRECHID', 'حي التيسير', 'Hay Tissir', 'Hay Tissir', 'berrechid-tissir', 'NH-BERRECHID-TISSIR', 2),
    ('CITY-HADSOUALEM', 'الساحل', 'Sahel', 'Sahel', 'had-soualem-sahel', 'NH-HADSOUALEM-SAHEL', 1),
    ('CITY-HADSOUALEM', 'حي المستقبل', 'Hay Al Mostaqbal', 'Hay Al Mostaqbal', 'had-soualem-mostaqbal', 'NH-HADSOUALEM-MOSTAQBAL', 2),
    ('CITY-SETTAT', 'حي الفرح', 'Hay Al Farah', 'Hay Al Farah', 'settat-hay-al-farah', 'NH-SETTAT-FARAH', 1),
    ('CITY-SETTAT', 'حي الميموزا', 'Les Mimosas', 'Les Mimosas', 'settat-mimosas', 'NH-SETTAT-MIMOSAS', 2),
    ('CITY-ELJADIDA', 'سيدي بوزيد', 'Sidi Bouzid', 'Sidi Bouzid', 'el-jadida-sidi-bouzid', 'NH-ELJADIDA-SIDIBOUZID', 1),
    ('CITY-ELJADIDA', 'الحوزية', 'Haouzia', 'Haouzia', 'el-jadida-haouzia', 'NH-ELJADIDA-HAOUZIA', 2),
    ('CITY-ELJADIDA', 'البلاطو', 'Plateau', 'Plateau', 'el-jadida-plateau', 'NH-ELJADIDA-PLATEAU', 3),
    ('CITY-AZEMMOUR', 'المدينة العتيقة', 'Médina d''Azemmour', 'Azemmour Medina', 'azemmour-medina', 'NH-AZEMMOUR-MEDINA', 1),
    ('CITY-AZEMMOUR', 'ضفة أم الربيع', 'Rive Oum Er-Rbia', 'Oum Er-Rbia Bank', 'azemmour-oum-errbia', 'NH-AZEMMOUR-RIVE', 2),
    ('CITY-SALE', 'حي السلام', 'Hay Salam', 'Hay Salam', 'sale-hay-salam', 'NH-SALE-SALAM', 1),
    ('CITY-SALE', 'تابريكت', 'Tabriquet', 'Tabriquet', 'sale-tabriquet', 'NH-SALE-TABRIQUET', 2),
    ('CITY-SALE', 'سلا الجديدة', 'Sala Al Jadida', 'Sala Al Jadida', 'sale-sala-al-jadida', 'NH-SALE-SALA-JADIDA', 3),
    ('CITY-TEMARA', 'الهرهورة', 'Harhoura', 'Harhoura', 'temara-harhoura', 'NH-TEMARA-HARHOURA', 1),
    ('CITY-TEMARA', 'حي الوفاق', 'Hay Wifak', 'Hay Wifak', 'temara-wifak', 'NH-TEMARA-WIFAK', 2),
    ('CITY-TEMARA', 'المسيرة', 'El Massira', 'El Massira', 'temara-massira', 'NH-TEMARA-MASSIRA', 3),
    ('CITY-SKHIRAT', 'شاطئ الصخيرات', 'Skhirat Plage', 'Skhirat Beach', 'skhirat-plage', 'NH-SKHIRAT-PLAGE', 1),
    ('CITY-SKHIRAT', 'فال دور', 'Val d''Or', 'Val d''Or', 'skhirat-val-dor', 'NH-SKHIRAT-VALDOR', 2),
    ('CITY-KENITRA', 'ميموزا', 'Mimosa', 'Mimosa', 'kenitra-mimosa', 'NH-KENITRA-MIMOSA', 1),
    ('CITY-KENITRA', 'فال فلوري', 'Val Fleuri', 'Val Fleuri', 'kenitra-val-fleuri', 'NH-KENITRA-VALFLEURI', 2),
    ('CITY-KENITRA', 'المهدية', 'Mehdia', 'Mehdia', 'kenitra-mehdia', 'NH-KENITRA-MEHDIA', 3),
    ('CITY-TANGER', 'مالاباطا', 'Malabata', 'Malabata', 'tanger-malabata', 'NH-TANGER-MALABATA', 1),
    ('CITY-TANGER', 'مرشان', 'Marshan', 'Marshan', 'tanger-marshan', 'NH-TANGER-MARSHAN', 2),
    ('CITY-TANGER', 'فال فلوري', 'Val Fleuri', 'Val Fleuri', 'tanger-val-fleuri', 'NH-TANGER-VALFLEURI', 3),
    ('CITY-TANGER', 'وسط المدينة', 'Centre-ville', 'City Center', 'tanger-centre-ville', 'NH-TANGER-CENTRE', 4),
    ('CITY-ASILAH', 'مارينا أصيلة', 'Marina Asilah', 'Asilah Marina', 'asilah-marina', 'NH-ASILAH-MARINA', 1),
    ('CITY-ASILAH', 'المدينة العتيقة', 'Médina d''Asilah', 'Asilah Medina', 'asilah-medina', 'NH-ASILAH-MEDINA', 2),
    ('CITY-TETOUAN', 'تويلع', 'Touabel', 'Touabel', 'tetouan-touabel', 'NH-TETOUAN-TOUABEL', 1),
    ('CITY-TETOUAN', 'حي الولاية', 'Wilaya', 'Wilaya', 'tetouan-wilaya', 'NH-TETOUAN-WILAYA', 2),
    ('CITY-MARTIL', 'كابو نيغرو', 'Cabo Negro', 'Cabo Negro', 'martil-cabo-negro', 'NH-MARTIL-CABONEGRO', 1),
    ('CITY-MARTIL', 'كورنيش مرتيل', 'Corniche Martil', 'Martil Corniche', 'martil-corniche', 'NH-MARTIL-CORNICHE', 2),
    ('CITY-MDIQ', 'مارينا سمير', 'Marina Smir', 'Marina Smir', 'mdiq-marina-smir', 'NH-MDIQ-MARINASMIR', 1),
    ('CITY-MDIQ', 'ريستينكا', 'Restinga', 'Restinga', 'mdiq-restinga', 'NH-MDIQ-RESTINGA', 2),
    ('CITY-ALHOCEIMA', 'كيمادو', 'Quemado', 'Quemado', 'alhoceima-quemado', 'NH-ALHOCEIMA-QUEMADO', 1),
    ('CITY-ALHOCEIMA', 'صبادية', 'Sabadia', 'Sabadia', 'alhoceima-sabadia', 'NH-ALHOCEIMA-SABADIA', 2),
    ('CITY-OUJDA', 'حي القدس', 'Hay Al Qods', 'Hay Al Qods', 'oujda-hay-al-qods', 'NH-OUJDA-QODS', 1),
    ('CITY-OUJDA', 'لازاري', 'Lazaret', 'Lazaret', 'oujda-lazaret', 'NH-OUJDA-LAZARET', 2),
    ('CITY-NADOR', 'كورنيش الناظور', 'Corniche Nador', 'Nador Corniche', 'nador-corniche', 'NH-NADOR-CORNICHE', 1),
    ('CITY-NADOR', 'حي المطار', 'Hay Al Matar', 'Hay Al Matar', 'nador-hay-al-matar', 'NH-NADOR-MATAR', 2),
    ('CITY-SAIDIA', 'مارينا السعيدية', 'Marina Saïdia', 'Saidia Marina', 'saidia-marina', 'NH-SAIDIA-MARINA', 1),
    ('CITY-SAIDIA', 'شاطئ السعيدية', 'Plage Saïdia', 'Saidia Beach', 'saidia-plage', 'NH-SAIDIA-PLAGE', 2),
    ('CITY-FES', 'المدينة الجديدة', 'Ville Nouvelle', 'New Town', 'fes-ville-nouvelle', 'NH-FES-VILLENOUVELLE', 1),
    ('CITY-FES', 'حي النرجس', 'Narjiss', 'Narjiss', 'fes-narjiss', 'NH-FES-NARJISS', 2),
    ('CITY-FES', 'طريق إيموزار', 'Route d''Immouzzer', 'Immouzzer Road', 'fes-route-immouzzer', 'NH-FES-IMMOUZZER', 3),
    ('CITY-MEKNES', 'حمرية', 'Hamria', 'Hamria', 'meknes-hamria', 'NH-MEKNES-HAMRIA', 1),
    ('CITY-MEKNES', 'مرجان', 'Marjane', 'Marjane', 'meknes-marjane', 'NH-MEKNES-MARJANE', 2),
    ('CITY-IFRANE', 'حي الأطلس', 'Hay Atlas', 'Hay Atlas', 'ifrane-hay-atlas', 'NH-IFRANE-ATLAS', 1),
    ('CITY-IFRANE', 'محيط الأخوين', 'Al Akhawayn', 'Al Akhawayn', 'ifrane-al-akhawayn', 'NH-IFRANE-AKHAWAYN', 2),
    ('CITY-BENIMELLAL', 'حي الأطلس', 'Hay Al Atlas', 'Hay Al Atlas', 'beni-mellal-atlas', 'NH-BENIMELLAL-ATLAS', 1),
    ('CITY-BENIMELLAL', 'حي الشرف', 'Hay Charaf', 'Hay Charaf', 'beni-mellal-charaf', 'NH-BENIMELLAL-CHARAF', 2),
    ('CITY-KHOURIBGA', 'حي الياسمينة', 'El Yasmina', 'El Yasmina', 'khouribga-yasmina', 'NH-KHOURIBGA-YASMINA', 1),
    ('CITY-KHOURIBGA', 'حي القدس', 'Hay Al Qods', 'Hay Al Qods', 'khouribga-qods', 'NH-KHOURIBGA-QODS', 2),
    ('CITY-MARRAKECH', 'جليز', 'Guéliz', 'Gueliz', 'marrakech-gueliz', 'NH-MARRAKECH-GUELIZ', 1),
    ('CITY-MARRAKECH', 'النخيل', 'Palmeraie', 'Palmeraie', 'marrakech-palmeraie', 'NH-MARRAKECH-PALMERAIE', 2),
    ('CITY-MARRAKECH', 'الحي الشتوي', 'Hivernage', 'Hivernage', 'marrakech-hivernage', 'NH-MARRAKECH-HIVERNAGE', 3),
    ('CITY-MARRAKECH', 'طريق أوريكا', 'Route de l''Ourika', 'Ourika Road', 'marrakech-route-ourika', 'NH-MARRAKECH-OURIKA', 4),
    ('CITY-SAFI', 'البلاطو', 'Plateau', 'Plateau', 'safi-plateau', 'NH-SAFI-PLATEAU', 1),
    ('CITY-SAFI', 'سيدي بوزيد', 'Sidi Bouzid', 'Sidi Bouzid', 'safi-sidi-bouzid', 'NH-SAFI-SIDIBOUZID', 2),
    ('CITY-ESSAOUIRA', 'المدينة العتيقة', 'Médina d''Essaouira', 'Essaouira Medina', 'essaouira-medina', 'NH-ESSAOUIRA-MEDINA', 1),
    ('CITY-ESSAOUIRA', 'غزوة', 'Ghazoua', 'Ghazoua', 'essaouira-ghazoua', 'NH-ESSAOUIRA-GHAZOUA', 2),
    ('CITY-ERRACHIDIA', 'بوتالامين', 'Boutalamine', 'Boutalamine', 'errachidia-boutalamine', 'NH-ERRACHIDIA-BOUTALAMINE', 1),
    ('CITY-ERRACHIDIA', 'تاركة', 'Targua', 'Targua', 'errachidia-targua', 'NH-ERRACHIDIA-TARGUA', 2),
    ('CITY-OUARZAZATE', 'تابونت', 'Tabounte', 'Tabounte', 'ouarzazate-tabounte', 'NH-OUARZAZATE-TABOUNTE', 1),
    ('CITY-OUARZAZATE', 'حي المسيرة', 'Hay Al Massira', 'Hay Al Massira', 'ouarzazate-massira', 'NH-OUARZAZATE-MASSIRA', 2),
    ('CITY-AGADIR', 'فونتي', 'Founty', 'Founty', 'agadir-founty', 'NH-AGADIR-FOUNTY', 1),
    ('CITY-AGADIR', 'تالبرجت', 'Talborjt', 'Talborjt', 'agadir-talborjt', 'NH-AGADIR-TALBORJT', 2),
    ('CITY-AGADIR', 'الحي المحمدي', 'Hay Mohammadi', 'Hay Mohammadi', 'agadir-hay-mohammadi', 'NH-AGADIR-MOHAMMADI', 3),
    ('CITY-AGADIR', 'تاغازوت', 'Taghazout', 'Taghazout', 'agadir-taghazout', 'NH-AGADIR-TAGHAZOUT', 4),
    ('CITY-INEZGANE', 'الدشيرة الجهادية', 'Dcheira El Jihadia', 'Dcheira El Jihadia', 'inezgane-dcheira', 'NH-INEZGANE-DCHEIRA', 1),
    ('CITY-INEZGANE', 'وسط إنزكان', 'Centre Inezgane', 'Inezgane Center', 'inezgane-centre', 'NH-INEZGANE-CENTRE', 2),
    ('CITY-TAROUDANT', 'باب الزركان', 'Bab Zorgan', 'Bab Zorgan', 'taroudant-bab-zorgan', 'NH-TAROUDANT-BABZORGAN', 1),
    ('CITY-TAROUDANT', 'المحمدية', 'El Mohammedia', 'El Mohammedia', 'taroudant-mohammedia', 'NH-TAROUDANT-MOHAMMEDIA', 2),
    ('CITY-GUELMIM', 'باب الصحراء', 'Bab Sahara', 'Bab Sahara', 'guelmim-bab-sahara', 'NH-GUELMIM-BABSAHARA', 1),
    ('CITY-GUELMIM', 'تاييرت', 'Tayert', 'Tayert', 'guelmim-tayert', 'NH-GUELMIM-TAYERT', 2),
    ('CITY-TANTAN', 'الوطية', 'El Ouatia', 'El Ouatia', 'tantan-el-ouatia', 'NH-TANTAN-OUATIA', 1),
    ('CITY-TANTAN', 'الحي الجديد', 'Hay Al Jadid', 'Hay Al Jadid', 'tantan-hay-al-jadid', 'NH-TANTAN-JADID', 2),
    ('CITY-LAAYOUNE', 'فم الواد', 'Foum El Oued', 'Foum El Oued', 'laayoune-foum-el-oued', 'NH-LAAYOUNE-FOUMELOUED', 1),
    ('CITY-LAAYOUNE', 'حي المسيرة', 'Hay Al Massira', 'Hay Al Massira', 'laayoune-hay-al-massira', 'NH-LAAYOUNE-MASSIRA', 2),
    ('CITY-BOUJDOUR', 'حي الأمان', 'Hay Al Aman', 'Hay Al Aman', 'boujdour-hay-al-aman', 'NH-BOUJDOUR-AMAN', 1),
    ('CITY-BOUJDOUR', 'كورنيش بوجدور', 'Corniche Boujdour', 'Boujdour Corniche', 'boujdour-corniche', 'NH-BOUJDOUR-CORNICHE', 2),
    ('CITY-DAKHLA', 'بحيرة الداخلة', 'Lagune de Dakhla', 'Dakhla Lagoon', 'dakhla-lagune', 'NH-DAKHLA-LAGUNE', 1),
    ('CITY-DAKHLA', 'حي المسيرة', 'Hay Al Massira', 'Hay Al Massira', 'dakhla-hay-al-massira', 'NH-DAKHLA-MASSIRA', 2),
    ('CITY-DAKHLA', 'الحي الحسني', 'Hay El Hassani', 'Hay El Hassani', 'dakhla-hay-hassani', 'NH-DAKHLA-HASSANI', 3)
)
insert into public.locations (parent_id, location_type, name_ar, name_fr, name_en, slug, code, country_code, sort_order)
select c.id, 'neighborhood', s.name_ar, s.name_fr, s.name_en, s.slug, s.code, 'MA', s.sort_order
from nh_seed s
join public.locations c on c.code = s.city_code
on conflict (code) do nothing;
