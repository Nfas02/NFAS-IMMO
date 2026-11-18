import type { Locale } from './types'

export const DEFAULT_LOCALE: Locale = 'ar'

export function getLocaleDirection(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}

export const translations = {
  ar: {
    brandName: 'NFAS IMMO',
    nav: {
      home: 'الرئيسية',
      properties: 'العقارات',
      about: 'من نحن',
      sell: 'بع عقارك',
      contact: 'تواصل معنا',
      favorites: 'المفضلة',
      compare: 'المقارنة',
    },
    transactions: {
      sale: 'للبيع',
      rent: 'للكراء',
    },
    statuses: {
      draft: 'قيد المراجعة',
      published: 'منشور',
      sold: 'تم البيع',
      rented: 'تم الكراء',
      unavailable: 'غير متاح',
      archived: 'مؤرشف',
    },
    inquiryTypes: {
      general: 'استفسار عام',
      buy: 'شراء عقار',
      rent: 'كراء عقار',
      sell: 'بيع عقار',
      lease_out: 'عرض عقار للكراء',
    },
    inquiryStatuses: {
      new: 'جديد',
      contacted: 'تم التواصل',
      in_progress: 'قيد المتابعة',
      completed: 'مكتمل',
      archived: 'مؤرشف',
    },
  },
  // Prepared translation stubs for future French and English expansion
  fr: {
    brandName: 'NFAS IMMO',
    nav: {
      home: 'Accueil',
      properties: 'Biens',
      about: 'À propos',
      sell: 'Vendre votre bien',
      contact: 'Contact',
      favorites: 'Favoris',
      compare: 'Comparer',
    },
  },
  en: {
    brandName: 'NFAS IMMO',
    nav: {
      home: 'Home',
      properties: 'Properties',
      about: 'About Us',
      sell: 'List Property',
      contact: 'Contact',
      favorites: 'Favorites',
      compare: 'Compare',
    },
  },
} as const
