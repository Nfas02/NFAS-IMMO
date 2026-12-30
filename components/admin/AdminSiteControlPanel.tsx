'use client'

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  KeyRound,
  Link2,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Type,
  Upload,
} from 'lucide-react'
import { getLocalizedTaxonomyName } from '@/lib/i18n-content'
import {
  DEFAULT_ABOUT_IMAGE,
  DEFAULT_FOOTER_PROPERTY_LINKS,
  DEFAULT_HERO_IMAGE,
  DEFAULT_PROPERTY_IMAGE,
  getSiteConfig,
  isSafeLinkHref,
  isSafeMediaUrl,
} from '@/lib/site-content'
import type {
  DynamicCatalogData,
  FooterPropertyLink,
  Locale,
  SiteConfig,
  SiteMediaAsset,
  SiteSettings,
  SiteTextOverrides,
} from '@/lib/types'

interface AdminSiteControlPanelProps {
  locale: Locale
  settings: SiteSettings
  catalog: DynamicCatalogData
  adminEmail: string
  authMode: string
  onChangeSettings: (next: SiteSettings) => void
  onPersistSettings: (next: SiteSettings, successMessage?: string) => Promise<boolean>
  onAdminEmailChanged: (nextEmail: string) => void
  onNotify: (type: 'success' | 'error', text: string) => void
}

type MediaSlot = 'hero' | 'about' | 'default_property'

const MEDIA_SLOTS: {
  slot: MediaSlot
  defaultUrl: string
  label: Record<Locale, string>
  hint: Record<Locale, string>
}[] = [
  {
    slot: 'hero',
    defaultUrl: DEFAULT_HERO_IMAGE,
    label: {
      ar: 'صورة الواجهة الرئيسية (Hero)',
      fr: 'Image principale (Hero)',
      en: 'Hero Banner Image',
    },
    hint: {
      ar: 'تظهر في أعلى الصفحة الرئيسية مع عنوان الوكالة.',
      fr: 'Affichée en haut de la page d’accueil.',
      en: 'Displayed at the top of the homepage.',
    },
  },
  {
    slot: 'about',
    defaultUrl: DEFAULT_ABOUT_IMAGE,
    label: {
      ar: 'صورة قسم من نحن (About)',
      fr: 'Image section À propos',
      en: 'About Section Image',
    },
    hint: {
      ar: 'تظهر بجانب نبذة عن الوكالة في الصفحة الرئيسية.',
      fr: 'Affichée à côté de la présentation de l’agence.',
      en: 'Displayed beside the agency overview on the homepage.',
    },
  },
  {
    slot: 'default_property',
    defaultUrl: DEFAULT_PROPERTY_IMAGE,
    label: {
      ar: 'الصورة الافتراضية للعقار (عند غياب الصور)',
      fr: 'Image par défaut des biens',
      en: 'Default Property Fallback Image',
    },
    hint: {
      ar: 'تستعمل تلقائياً في البطاقات والخريطة والمعرض عند عدم توفر صورة للعقار.',
      fr: 'Utilisée dans les cartes, la carte et la galerie si un bien n’a pas de photo.',
      en: 'Used across cards, map, and gallery when a listing has no photo.',
    },
  },
]

const TEXT_FIELDS: {
  group: Record<Locale, string>
  fields: {
    key: keyof SiteTextOverrides
    multiline?: boolean
    label: Record<Locale, string>
  }[]
}[] = [
  {
    group: { ar: 'الواجهة الرئيسية (Hero)', fr: 'Section Hero', en: 'Hero Section' },
    fields: [
      {
        key: 'hero_regions_line',
        label: {
          ar: 'سطر المناطق أسفل الشعار',
          fr: 'Ligne des régions',
          en: 'Regions Line',
        },
      },
      {
        key: 'hero_discover_cta',
        label: {
          ar: 'نص زر استكشاف العقارات',
          fr: 'Bouton Découvrir les biens',
          en: 'Discover Listings CTA',
        },
      },
      {
        key: 'hero_contact_cta',
        label: {
          ar: 'نص زر التواصل المباشر',
          fr: 'Bouton Contact',
          en: 'Contact CTA',
        },
      },
    ],
  },
  {
    group: {
      ar: 'العقارات المميزة ومن نحن',
      fr: 'Biens vedettes & À propos',
      en: 'Featured & About',
    },
    fields: [
      {
        key: 'featured_eyebrow',
        label: { ar: 'عنوان صغير (المميزة)', fr: 'Surtitre (Vedettes)', en: 'Featured Eyebrow' },
      },
      {
        key: 'featured_title',
        label: { ar: 'عنوان قسم المميزة', fr: 'Titre (Vedettes)', en: 'Featured Title' },
      },
      {
        key: 'featured_view_all',
        label: { ar: 'رابط عرض الكل', fr: 'Lien Voir tout', en: 'View All Link' },
      },
      {
        key: 'about_eyebrow',
        label: { ar: 'عنوان صغير (من نحن)', fr: 'Surtitre (À propos)', en: 'About Eyebrow' },
      },
      {
        key: 'about_title',
        label: { ar: 'عنوان قسم من نحن', fr: 'Titre (À propos)', en: 'About Title' },
      },
      {
        key: 'about_body',
        multiline: true,
        label: { ar: 'فقرة من نحن', fr: 'Texte À propos', en: 'About Description' },
      },
    ],
  },
  {
    group: {
      ar: 'دعوة الملاك والتواصل والتذييل',
      fr: 'Propriétaires, Contact & Pied de page',
      en: 'Owners, Contact & Footer',
    },
    fields: [
      {
        key: 'owner_eyebrow',
        label: { ar: 'عنوان صغير (الملاك)', fr: 'Surtitre (Propriétaires)', en: 'Owners Eyebrow' },
      },
      {
        key: 'owner_title',
        label: { ar: 'عنوان قسم الملاك', fr: 'Titre (Propriétaires)', en: 'Owners Title' },
      },
      {
        key: 'owner_subtitle',
        multiline: true,
        label: { ar: 'وصف قسم الملاك', fr: 'Sous-titre (Propriétaires)', en: 'Owners Subtitle' },
      },
      {
        key: 'contact_eyebrow',
        label: { ar: 'عنوان صغير (تواصل)', fr: 'Surtitre (Contact)', en: 'Contact Eyebrow' },
      },
      {
        key: 'contact_title',
        label: { ar: 'عنوان قسم التواصل', fr: 'Titre (Contact)', en: 'Contact Title' },
      },
      {
        key: 'contact_subtitle',
        multiline: true,
        label: { ar: 'وصف قسم التواصل', fr: 'Sous-titre (Contact)', en: 'Contact Subtitle' },
      },
      {
        key: 'footer_description',
        multiline: true,
        label: {
          ar: 'وصف الوكالة في التذييل (Footer)',
          fr: 'Description pied de page',
          en: 'Footer Description',
        },
      },
      {
        key: 'footer_property_heading',
        label: {
          ar: 'عنوان عمود العقارات في التذييل',
          fr: 'Titre colonne biens (Footer)',
          en: 'Footer Properties Heading',
        },
      },
    ],
  },
]

const COPY = {
  ar: {
    logoTitle: 'شعار الموقع (Logo)',
    logoHint: 'قم برفع شعار الوكالة أو إدخال رابط مباشر، أو حذفه للرجوع للأيقونة الافتراضية.',
    uploadBtn: 'رفع صورة',
    replaceBtn: 'تغيير الصورة',
    uploading: 'جاري الرفع...',
    deleteResetLogo: 'حذف الشعار',
    resetDefault: 'استعادة الافتراضي',
    darkPreview: 'معاينة الوضع الداكن / الشريط العلوي',
    lightPreview: 'معاينة الوضع الفاتح',
    urlLabel: 'رابط الصورة (URL)',
    altLabel: 'النص البديل (Alt)',
    captionLabel: 'تعليق / Caption',
    customBadge: 'مخصص',
    defaultBadge: 'افتراضي',
    mediaTitle: 'صور الموقع والتعليقات (Media & Captions)',
    mediaHint: 'غيّر أي صورة رئيسية في الموقع مع التعليق والنص البديل بكل اللغات.',
    footerTitle: 'روابط العقارات في التذييل (Footer)',
    footerHint: 'افتراضياً تظهر "أراضي" و"منازل" فقط. يمكنك الإضافة أو التعديل أو إعادة الترتيب أو الحذف.',
    addLink: 'إضافة رابط',
    resetFooterDefaults: 'الافتراضي (أراضي ومنازل)',
    labelAr: 'الاسم بالعربية',
    labelFr: 'الاسم بالفرنسية',
    labelEn: 'الاسم بالإنجليزية',
    typeOptional: 'نوع العقار (اختياري)',
    customUrlOption: 'رابط مخصص',
    hrefLabel: 'الرابط (Href)',
    active: 'ظاهر',
    hidden: 'مخفي',
    noFooterLinks: 'لا توجد روابط مفعلة في التذييل حالياً.',
    visibilityTitle: 'أنواع العقارات الظاهرة في الموقع',
    visibilityHint: 'تحكم في الأنواع التي تظهر للزوار في البحث والفلاتر واستمارات التواصل. لوحة الإدارة تحتفظ دائماً بكل الأنواع.',
    showAllTypes: 'إظهار جميع الأنواع النشطة',
    customTypes: 'تحديد أنواع معينة فقط',
    atLeastOneType: 'اختر نوعاً واحداً على الأقل، وإلا ستظهر جميع الأنواع تلقائياً.',
    textsTitle: 'نصوص الصفحة الرئيسية والتذييل',
    textsHint: 'اترك أي حقل فارغاً لاستعمال النص الافتراضي للنظام.',
    accountTitle: 'حساب الإدارة (البريد الإلكتروني وكلمة المرور)',
    accountHint: 'يمكنك تحديث بريد تسجيل الدخول أو كلمة المرور الخاصة بحسابك.',
    currentEmail: 'البريد الحالي',
    newEmail: 'البريد الإلكتروني الجديد (اختياري)',
    currentPassword: 'كلمة المرور الحالية (مطلوبة للتأكيد)',
    newPassword: 'كلمة المرور الجديدة (8 أحرف على الأقل)',
    confirmPassword: 'تأكيد كلمة المرور الجديدة',
    updateAccountBtn: 'تحديث بيانات الدخول',
    updatingAccount: 'جاري التحديث...',
    envModeNote:
      'أنت حالياً في وضع الحساب المحلي عبر متغيرات البيئة (ADMIN_EMAIL / ADMIN_PASSWORD). لتغيير البريد أو كلمة المرور من داخل اللوحة مباشرة، يجب تفعيل حساب Supabase.',
    passwordMismatch: 'كلمتا المرور غير متطابقتين.',
    needOneChange: 'أدخل بريداً إلكترونياً جديداً أو كلمة مرور جديدة.',
    needCurrentPass: 'أدخل كلمة المرور الحالية لتأكيد التغيير.',
    uploadInvalidType: 'يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.',
    uploadTooBig: 'حجم الصورة يجب أن لا يتجاوز 5 ميغابايت.',
    uploadOk: 'تم رفع الصورة وحفظ الإعدادات.',
    resetOk: 'تم الحذف والرجوع للوضع الافتراضي.',
    linkRequired: 'أدخل الاسم بالعربية ورابطاً صحيحاً.',
    saveReminder: 'بعد تعديل النصوص أو الروابط أو أنواع العقارات، اضغط على زر الحفظ أدناه لتطبيق التغييرات على الموقع.',
    saveSiteChanges: 'حفظ تغييرات الموقع',
    savingSiteChanges: 'جاري الحفظ...',
    moveUp: 'تحريك للأعلى',
    moveDown: 'تحريك للأسفل',
    deleteItem: 'حذف',
    showPass: 'إظهار كلمة المرور',
    hidePass: 'إخفاء كلمة المرور',
    savedFooterReset: 'تمت استعادة روابط التذييل الافتراضية (أراضي ومنازل).',
  },
  fr: {
    logoTitle: 'Logo du site',
    logoHint: 'Téléversez le logo de l’agence, saisissez une URL ou supprimez-le pour revenir au monogramme.',
    uploadBtn: 'Téléverser',
    replaceBtn: 'Remplacer',
    uploading: 'Envoi...',
    deleteResetLogo: 'Supprimer le logo',
    resetDefault: 'Réinitialiser',
    darkPreview: 'Aperçu mode sombre / en-tête',
    lightPreview: 'Aperçu mode clair',
    urlLabel: 'URL de l’image',
    altLabel: 'Texte alternatif (Alt)',
    captionLabel: 'Légende (Caption)',
    customBadge: 'Personnalisé',
    defaultBadge: 'Par défaut',
    mediaTitle: 'Médias du site & Légendes',
    mediaHint: 'Modifiez les images principales du site, leurs textes alternatifs et leurs légendes.',
    footerTitle: 'Liens biens dans le pied de page',
    footerHint: 'Par défaut seuls "Terrains" et "Maisons" sont affichés. Ajoutez, modifiez, réordonnez ou supprimez librement.',
    addLink: 'Ajouter un lien',
    resetFooterDefaults: 'Défaut (Terrains & Maisons)',
    labelAr: 'Libellé AR',
    labelFr: 'Libellé FR',
    labelEn: 'Libellé EN',
    typeOptional: 'Type de bien (optionnel)',
    customUrlOption: 'Lien personnalisé',
    hrefLabel: 'Lien (Href)',
    active: 'Visible',
    hidden: 'Masqué',
    noFooterLinks: 'Aucun lien actif dans le pied de page.',
    visibilityTitle: 'Types de biens visibles sur le site',
    visibilityHint: 'Choisissez quels types apparaissent dans les filtres et formulaires publics. L’admin garde toujours accès à tous les types.',
    showAllTypes: 'Afficher tous les types actifs',
    customTypes: 'Sélection personnalisée',
    atLeastOneType: 'Sélectionnez au moins un type (sinon tous seront affichés).',
    textsTitle: 'Textes de l’accueil & pied de page',
    textsHint: 'Laissez un champ vide pour conserver le texte par défaut.',
    accountTitle: 'Compte administrateur (Email & Mot de passe)',
    accountHint: 'Modifiez votre email de connexion ou votre mot de passe.',
    currentEmail: 'Email actuel',
    newEmail: 'Nouvel email (optionnel)',
    currentPassword: 'Mot de passe actuel (requis)',
    newPassword: 'Nouveau mot de passe (8 caractères min.)',
    confirmPassword: 'Confirmer le nouveau mot de passe',
    updateAccountBtn: 'Mettre à jour les identifiants',
    updatingAccount: 'Mise à jour...',
    envModeNote:
      'Vous utilisez actuellement le mode local via variables d’environnement (ADMIN_EMAIL / ADMIN_PASSWORD). Pour modifier vos identifiants ici, activez l’authentification Supabase.',
    passwordMismatch: 'Les mots de passe ne correspondent pas.',
    needOneChange: 'Renseignez un nouvel email ou un nouveau mot de passe.',
    needCurrentPass: 'Saisissez votre mot de passe actuel pour confirmer.',
    uploadInvalidType: 'Format accepté : JPG, PNG ou WebP.',
    uploadTooBig: 'La taille maximale est de 5 Mo.',
    uploadOk: 'Image téléversée et enregistrée.',
    resetOk: 'Image supprimée et réinitialisée.',
    linkRequired: 'Saisissez au moins le libellé arabe et un lien valide.',
    saveReminder: 'Après avoir modifié les textes, liens ou filtres, cliquez ci-dessous pour appliquer les changements.',
    saveSiteChanges: 'Enregistrer les modifications',
    savingSiteChanges: 'Enregistrement...',
    moveUp: 'Monter',
    moveDown: 'Descendre',
    deleteItem: 'Supprimer',
    showPass: 'Afficher',
    hidePass: 'Masquer',
    savedFooterReset: 'Liens par défaut restaurés (Terrains & Maisons).',
  },
  en: {
    logoTitle: 'Site Logo',
    logoHint: 'Upload the agency logo, enter an image URL, or delete it to restore the default monogram.',
    uploadBtn: 'Upload Image',
    replaceBtn: 'Replace Image',
    uploading: 'Uploading...',
    deleteResetLogo: 'Delete Logo',
    resetDefault: 'Reset to Default',
    darkPreview: 'Dark Mode / Header Preview',
    lightPreview: 'Light Mode Preview',
    urlLabel: 'Image URL',
    altLabel: 'Alt Text',
    captionLabel: 'Caption',
    customBadge: 'Custom',
    defaultBadge: 'Default',
    mediaTitle: 'Site Media & Captions',
    mediaHint: 'Replace key website images and edit their alt text and captions across languages.',
    footerTitle: 'Footer Property Links',
    footerHint: 'Defaults strictly to "Land" and "Houses". Add, edit, reorder, toggle, or delete links freely.',
    addLink: 'Add Link',
    resetFooterDefaults: 'Defaults (Land & Houses)',
    labelAr: 'Arabic Label',
    labelFr: 'French Label',
    labelEn: 'English Label',
    typeOptional: 'Property Type (optional)',
    customUrlOption: 'Custom URL',
    hrefLabel: 'Link (Href)',
    active: 'Visible',
    hidden: 'Hidden',
    noFooterLinks: 'No footer links are currently configured.',
    visibilityTitle: 'Visible Property Types on Site',
    visibilityHint: 'Control which property types appear in public search filters and inquiry forms. Admin creation keeps the full taxonomy.',
    showAllTypes: 'Show all active types',
    customTypes: 'Custom selection only',
    atLeastOneType: 'Select at least one type, otherwise all active types remain visible.',
    textsTitle: 'Homepage & Footer Text Overrides',
    textsHint: 'Leave any field blank to keep the built-in default copy.',
    accountTitle: 'Admin Account (Email & Password)',
    accountHint: 'Update your login email or password directly from the dashboard.',
    currentEmail: 'Current email',
    newEmail: 'New email (optional)',
    currentPassword: 'Current password (required)',
    newPassword: 'New password (min 8 characters)',
    confirmPassword: 'Confirm new password',
    updateAccountBtn: 'Update Credentials',
    updatingAccount: 'Updating...',
    envModeNote:
      'You are currently signed in via environment variables (ADMIN_EMAIL / ADMIN_PASSWORD). To update login credentials here, enable Supabase Auth.',
    passwordMismatch: 'New passwords do not match.',
    needOneChange: 'Enter a new email or a new password.',
    needCurrentPass: 'Enter your current password to confirm.',
    uploadInvalidType: 'Please select a JPG, PNG, or WebP image.',
    uploadTooBig: 'Maximum image size is 5 MB.',
    uploadOk: 'Image uploaded and saved.',
    resetOk: 'Image removed and reset to default.',
    linkRequired: 'Enter an Arabic label and a valid link.',
    saveReminder: 'After editing texts, links, or visible types, click below to apply your changes across the site.',
    saveSiteChanges: 'Save Site Changes',
    savingSiteChanges: 'Saving...',
    moveUp: 'Move up',
    moveDown: 'Move down',
    deleteItem: 'Delete',
    showPass: 'Show password',
    hidePass: 'Hide password',
    savedFooterReset: 'Footer links reset to defaults (Land & Houses).',
  },
} as const

function makeLinkId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `link-${crypto.randomUUID().slice(0, 8)}`
  }
  return `link-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function isManagedUploadUrl(url: string | undefined): boolean {
  if (!url) return false
  return (
    url.startsWith('/uploads/') ||
    url.includes('/storage/v1/object/public/property-images/')
  )
}

export function AdminSiteControlPanel({
  locale,
  settings,
  catalog,
  adminEmail,
  authMode,
  onChangeSettings,
  onPersistSettings,
  onAdminEmailChanged,
  onNotify,
}: AdminSiteControlPanelProps) {
  const copy = COPY[locale]
  const cfg = getSiteConfig(settings)
  const latestSettingsRef = useRef<SiteSettings>(settings)
  useEffect(() => {
    latestSettingsRef.current = settings
  }, [settings])

  const [uploadingSlot, setUploadingSlot] = useState<'logo' | MediaSlot | null>(null)
  const [savingSite, setSavingSite] = useState(false)
  const [textLang, setTextLang] = useState<Locale>(locale)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const mediaInputRefs = useRef<Partial<Record<MediaSlot, HTMLInputElement | null>>>({})

  // Add new footer link state
  const [newLinkAr, setNewLinkAr] = useState('')
  const [newLinkFr, setNewLinkFr] = useState('')
  const [newLinkEn, setNewLinkEn] = useState('')
  const [newLinkType, setNewLinkType] = useState('')
  const [newLinkHref, setNewLinkHref] = useState('/properties')

  // Admin account security state
  const [newEmail, setNewEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [savingAccount, setSavingAccount] = useState(false)
  const [accountMessage, setAccountMessage] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)

  const activePropertyTypes = catalog.propertyTypes.filter((pt) => pt.is_active)

  const currentFooterLinks: FooterPropertyLink[] = cfg.footer_links_customized
    ? cfg.footer_property_links || []
    : cfg.footer_property_links && cfg.footer_property_links.length > 0
      ? cfg.footer_property_links
      : DEFAULT_FOOTER_PROPERTY_LINKS

  function withSiteConfig(
    patch: Partial<SiteConfig>,
    baseSettings: SiteSettings = latestSettingsRef.current,
  ): SiteSettings {
    const nextCfg: SiteConfig = {
      ...getSiteConfig(baseSettings),
      ...patch,
    }
    return {
      ...baseSettings,
      translations: {
        ...(baseSettings.translations || {}),
        site_config: nextCfg,
      },
    }
  }

  async function deleteUploadedAsset(url: string | undefined) {
    if (!isManagedUploadUrl(url)) return
    await fetch('/api/upload', {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        'x-nfas-locale': locale,
      },
      body: JSON.stringify({ url }),
    }).catch(() => undefined)
  }

  async function handleFileUpload(
    slot: 'logo' | MediaSlot,
    e: ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onNotify('error', copy.uploadInvalidType)
      return
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      onNotify('error', copy.uploadTooBig)
      return
    }

    setUploadingSlot(slot)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'x-nfas-locale': locale },
        body: formData,
      })
      const data = (await res.json()) as { url?: string; error?: string }
      if (!res.ok || !data.url) {
        onNotify('error', data.error || copy.uploadInvalidType)
        return
      }

      const currentSettings = latestSettingsRef.current
      const currentCfg = getSiteConfig(currentSettings)

      if (slot === 'logo') {
        const previousUrl = currentCfg.logo_url
        const next = withSiteConfig({ logo_url: data.url }, currentSettings)
        const saved = await onPersistSettings(next, copy.uploadOk)
        if (saved) {
          onChangeSettings(next)
          if (previousUrl && previousUrl !== data.url) {
            await deleteUploadedAsset(previousUrl)
          }
        } else {
          await deleteUploadedAsset(data.url)
        }
      } else {
        const currentAsset: SiteMediaAsset = currentCfg.media?.[slot] || { url: '' }
        const previousUrl = currentAsset.url
        const next = withSiteConfig(
          {
            media: {
              ...(currentCfg.media || {}),
              [slot]: {
                ...currentAsset,
                url: data.url,
              },
            },
          },
          currentSettings,
        )
        const saved = await onPersistSettings(next, copy.uploadOk)
        if (saved) {
          onChangeSettings(next)
          if (previousUrl && previousUrl !== data.url) {
            await deleteUploadedAsset(previousUrl)
          }
        } else {
          await deleteUploadedAsset(data.url)
        }
      }
    } catch {
      onNotify('error', copy.uploadInvalidType)
    } finally {
      setUploadingSlot(null)
    }
  }

  async function handleResetLogo() {
    const currentSettings = latestSettingsRef.current
    const previousUrl = getSiteConfig(currentSettings).logo_url
    const next = withSiteConfig({ logo_url: '', logo_alt: '' }, currentSettings)
    const saved = await onPersistSettings(next, copy.resetOk)
    if (saved) {
      onChangeSettings(next)
      await deleteUploadedAsset(previousUrl)
    }
  }

  function updateMediaField(
    slot: MediaSlot,
    field: keyof SiteMediaAsset,
    value: string,
  ) {
    const currentMedia = cfg.media || {}
    const currentAsset: SiteMediaAsset = currentMedia[slot] || { url: '' }
    onChangeSettings(
      withSiteConfig({
        media: {
          ...currentMedia,
          [slot]: {
            ...currentAsset,
            [field]: value,
          },
        },
      }),
    )
  }

  async function handleResetMediaSlot(slot: MediaSlot) {
    const currentSettings = latestSettingsRef.current
    const currentMedia = { ...(getSiteConfig(currentSettings).media || {}) }
    const previousUrl = currentMedia[slot]?.url
    delete currentMedia[slot]
    const next = withSiteConfig({ media: currentMedia }, currentSettings)
    const saved = await onPersistSettings(next, copy.resetOk)
    if (saved) {
      onChangeSettings(next)
      await deleteUploadedAsset(previousUrl)
    }
  }

  function updateFooterLinks(nextLinks: FooterPropertyLink[]) {
    const normalized = nextLinks.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }))
    onChangeSettings(
      withSiteConfig({
        footer_property_links: normalized,
        footer_links_customized: true,
      }),
    )
  }

  function handleSelectNewLinkType(code: string) {
    setNewLinkType(code)
    if (!code) return
    const match = activePropertyTypes.find((pt) => pt.code === code)
    if (match) {
      setNewLinkAr(match.name_ar)
      setNewLinkFr(match.name_fr)
      setNewLinkEn(match.name_en || match.name_fr || match.name_ar)
      setNewLinkHref(`/properties?type=${encodeURIComponent(match.code)}`)
    }
  }

  function handleAddFooterLink() {
    const labelAr = newLinkAr.trim()
    const href = newLinkHref.trim() || (newLinkType ? `/properties?type=${encodeURIComponent(newLinkType)}` : '')
    if (!labelAr || !isSafeLinkHref(href)) {
      onNotify('error', copy.linkRequired)
      return
    }
    const created: FooterPropertyLink = {
      id: makeLinkId(),
      label_ar: labelAr,
      label_fr: newLinkFr.trim() || labelAr,
      label_en: newLinkEn.trim() || newLinkFr.trim() || labelAr,
      type_code: newLinkType || undefined,
      href,
      is_active: true,
      sort_order: currentFooterLinks.length + 1,
    }
    updateFooterLinks([...currentFooterLinks, created])
    setNewLinkAr('')
    setNewLinkFr('')
    setNewLinkEn('')
    setNewLinkType('')
    setNewLinkHref('/properties')
  }

  function handleUpdateFooterLink(
    id: string,
    patch: Partial<FooterPropertyLink>,
  ) {
    updateFooterLinks(
      currentFooterLinks.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    )
  }

  function handleMoveFooterLink(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= currentFooterLinks.length) return
    const next = [...currentFooterLinks]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    updateFooterLinks(next)
  }

  function handleDeleteFooterLink(id: string) {
    updateFooterLinks(currentFooterLinks.filter((item) => item.id !== id))
  }

  function handleResetFooterLinks() {
    const next = withSiteConfig({
      footer_property_links: DEFAULT_FOOTER_PROPERTY_LINKS.map((item) => ({ ...item })),
      footer_links_customized: false,
    })
    onChangeSettings(next)
    void onPersistSettings(next, copy.savedFooterReset)
  }

  const isCustomVisibility =
    Array.isArray(cfg.visible_property_type_codes) &&
    cfg.visible_property_type_codes.length > 0
  const selectedTypeCodes = new Set(cfg.visible_property_type_codes || [])

  function handleToggleVisibilityMode(custom: boolean) {
    if (!custom) {
      onChangeSettings(withSiteConfig({ visible_property_type_codes: null }))
    } else {
      const defaults = activePropertyTypes
        .filter((pt) => pt.code === 'buildable_land' || pt.code === 'house')
        .map((pt) => pt.code)
      onChangeSettings(
        withSiteConfig({
          visible_property_type_codes:
            defaults.length > 0 ? defaults : activePropertyTypes.map((pt) => pt.code),
        }),
      )
    }
  }

  function handleToggleTypeCode(code: string) {
    const nextSet = new Set(selectedTypeCodes)
    if (nextSet.has(code)) {
      nextSet.delete(code)
    } else {
      nextSet.add(code)
    }
    const nextArr = Array.from(nextSet)
    onChangeSettings(
      withSiteConfig({
        visible_property_type_codes: nextArr.length > 0 ? nextArr : [],
      }),
    )
  }

  function updateTextOverride(
    lang: Locale,
    key: keyof SiteTextOverrides,
    value: string,
  ) {
    const content = { ...(cfg.content || {}) }
    content[lang] = {
      ...(content[lang] || {}),
      [key]: value,
    }
    onChangeSettings(withSiteConfig({ content }))
  }

  async function handleAccountSubmit(e: FormEvent) {
    e.preventDefault()
    setAccountMessage(null)

    const trimmedEmail = newEmail.trim().toLowerCase()
    if (!trimmedEmail && !newPassword) {
      setAccountMessage({ type: 'error', text: copy.needOneChange })
      return
    }
    if (!currentPassword) {
      setAccountMessage({ type: 'error', text: copy.needCurrentPass })
      return
    }
    if (newPassword && newPassword !== confirmPassword) {
      setAccountMessage({ type: 'error', text: copy.passwordMismatch })
      return
    }

    setSavingAccount(true)
    try {
      const res = await fetch('/api/admin/account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-nfas-locale': locale,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_email: trimmedEmail || undefined,
          new_password: newPassword || undefined,
          confirm_password: newPassword ? confirmPassword : undefined,
        }),
      })
      const data = (await res.json()) as {
        error?: string
        message?: string
        email?: string
      }
      if (!res.ok) {
        setAccountMessage({
          type: 'error',
          text: data.error || copy.needCurrentPass,
        })
        return
      }
      if (data.email) {
        onAdminEmailChanged(data.email)
      }
      setNewEmail('')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setAccountMessage({
        type: 'success',
        text: data.message || copy.updateAccountBtn,
      })
      onNotify('success', data.message || copy.updateAccountBtn)
    } catch {
      setAccountMessage({ type: 'error', text: copy.needCurrentPass })
    } finally {
      setSavingAccount(false)
    }
  }

  const safeLogoPreview = isSafeMediaUrl(cfg.logo_url) ? cfg.logo_url!.trim() : ''
  const isSupabaseAuth = authMode === 'supabase'

  return (
    <div className="space-y-6 max-w-5xl">
      {/* 1. Brand Logo CRUD */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
              <ImageIcon className="size-4 text-[#C6A052]" />
              <span>{copy.logoTitle}</span>
            </h3>
            <p className="text-xs text-[#58655E]">{copy.logoHint}</p>
          </div>
          <span
            className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
              safeLogoPreview
                ? 'bg-[#123D32]/10 text-[#123D32]'
                : 'bg-[#F7F5EF] text-[#58655E] border border-[#E2DDD0]'
            }`}
          >
            {safeLogoPreview ? copy.customBadge : copy.defaultBadge}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-[#0C2D26] p-4 flex flex-col items-center justify-center gap-2.5 min-h-24">
            <div className="flex items-center gap-3">
              {safeLogoPreview ? (
                <img
                  src={safeLogoPreview}
                  alt={cfg.logo_alt || settings.agency_name}
                  referrerPolicy="no-referrer"
                  className="h-11 w-auto max-w-[180px] object-contain"
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-full border border-[#C6A052] text-lg font-bold text-[#C6A052]">
                  {locale === 'ar' ? 'ن' : 'N'}
                </span>
              )}
              <span className="text-sm font-bold text-white">{settings.agency_name}</span>
            </div>
            <span className="text-[10px] text-white/60">{copy.darkPreview}</span>
          </div>

          <div
            data-theme-preview="light"
            className="rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-4 flex flex-col items-center justify-center gap-2.5 min-h-24"
          >
            <div className="flex items-center gap-3">
              {safeLogoPreview ? (
                <img
                  src={safeLogoPreview}
                  alt={cfg.logo_alt || settings.agency_name}
                  referrerPolicy="no-referrer"
                  className="h-11 w-auto max-w-[180px] object-contain"
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-full border border-[#123D32] text-lg font-bold text-[#123D32]">
                  {locale === 'ar' ? 'ن' : 'N'}
                </span>
              )}
              <span className="text-sm font-bold text-[#123D32]">{settings.agency_name}</span>
            </div>
            <span className="text-[10px] text-[#58655E]">{copy.lightPreview}</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-medium text-[#58655E]">
            <span>{copy.urlLabel}</span>
            <input
              type="text"
              dir="ltr"
              placeholder="https://... or /uploads/..."
              value={cfg.logo_url || ''}
              onChange={(e) => onChangeSettings(withSiteConfig({ logo_url: e.target.value }))}
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-start text-[#202923]"
            />
          </label>
          <label className="space-y-1 text-xs font-medium text-[#58655E]">
            <span>{copy.altLabel}</span>
            <input
              type="text"
              placeholder={settings.agency_name}
              value={cfg.logo_alt || ''}
              onChange={(e) => onChangeSettings(withSiteConfig({ logo_alt: e.target.value }))}
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-[#202923]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => void handleFileUpload('logo', e)}
          />
          <button
            type="button"
            disabled={uploadingSlot === 'logo'}
            onClick={() => logoInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
          >
            {uploadingSlot === 'logo' ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            <span>
              {uploadingSlot === 'logo'
                ? copy.uploading
                : safeLogoPreview
                  ? copy.replaceBtn
                  : copy.uploadBtn}
            </span>
          </button>

          {cfg.logo_url && (
            <button
              type="button"
              onClick={() => void handleResetLogo()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="size-3.5" />
              <span>{copy.deleteResetLogo}</span>
            </button>
          )}
        </div>
      </section>

      {/* 2. Site Media & Captions CMS */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
            <Upload className="size-4 text-[#C6A052]" />
            <span>{copy.mediaTitle}</span>
          </h3>
          <p className="text-xs text-[#58655E]">{copy.mediaHint}</p>
        </div>

        <div className="space-y-5">
          {MEDIA_SLOTS.map(({ slot, defaultUrl, label, hint }) => {
            const asset: SiteMediaAsset = cfg.media?.[slot] || { url: '' }
            const hasCustom = Boolean(asset.url && isSafeMediaUrl(asset.url))
            const previewUrl = hasCustom ? asset.url!.trim() : defaultUrl

            return (
              <div
                key={slot}
                className="rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 p-4 space-y-4"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative h-32 w-full sm:w-48 shrink-0 overflow-hidden rounded-xl border border-[#E2DDD0] bg-[#ECE8DD]">
                    <img
                      src={previewUrl}
                      alt={asset.alt_ar || label[locale]}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="flex-1 space-y-3 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-[#123D32]">{label[locale]}</h4>
                        <p className="text-[11px] text-[#58655E]">{hint[locale]}</p>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          hasCustom
                            ? 'bg-[#123D32]/10 text-[#123D32]'
                            : 'bg-white text-[#58655E] border border-[#E2DDD0]'
                        }`}
                      >
                        {hasCustom ? copy.customBadge : copy.defaultBadge}
                      </span>
                    </div>

                    <label className="block space-y-1 text-[11px] font-medium text-[#58655E]">
                      <span>{copy.urlLabel}</span>
                      <input
                        type="text"
                        dir="ltr"
                        placeholder={defaultUrl}
                        value={asset.url || ''}
                        onChange={(e) => updateMediaField(slot, 'url', e.target.value)}
                        className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-start text-[#202923]"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={(el) => {
                          mediaInputRefs.current[slot] = el
                        }}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handleFileUpload(slot, e)}
                      />
                      <button
                        type="button"
                        disabled={uploadingSlot === slot}
                        onClick={() => mediaInputRefs.current[slot]?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D32] px-3.5 py-2 text-[11px] font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60"
                      >
                        {uploadingSlot === slot ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <Upload className="size-3" />
                        )}
                        <span>
                          {uploadingSlot === slot ? copy.uploading : copy.replaceBtn}
                        </span>
                      </button>

                      {(asset.url || asset.caption_ar || asset.alt_ar) && (
                        <button
                          type="button"
                          onClick={() => void handleResetMediaSlot(slot)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-bold text-red-700 hover:bg-red-100"
                        >
                          <RotateCcw className="size-3" />
                          <span>{copy.resetDefault}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3 pt-3 border-t border-[#E2DDD0]">
                  <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                    <span>{copy.altLabel} (AR)</span>
                    <input
                      type="text"
                      value={asset.alt_ar || ''}
                      onChange={(e) => updateMediaField(slot, 'alt_ar', e.target.value)}
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-[#202923]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                    <span>{copy.altLabel} (FR)</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={asset.alt_fr || ''}
                      onChange={(e) => updateMediaField(slot, 'alt_fr', e.target.value)}
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-start text-[#202923]"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                    <span>{copy.altLabel} (EN)</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={asset.alt_en || ''}
                      onChange={(e) => updateMediaField(slot, 'alt_en', e.target.value)}
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-start text-[#202923]"
                    />
                  </label>

                  {slot !== 'default_property' && (
                    <>
                      <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{copy.captionLabel} (AR)</span>
                        <input
                          type="text"
                          value={asset.caption_ar || ''}
                          onChange={(e) =>
                            updateMediaField(slot, 'caption_ar', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-[#202923]"
                        />
                      </label>
                      <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{copy.captionLabel} (FR)</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={asset.caption_fr || ''}
                          onChange={(e) =>
                            updateMediaField(slot, 'caption_fr', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-start text-[#202923]"
                        />
                      </label>
                      <label className="space-y-1 text-[11px] font-medium text-[#58655E]">
                        <span>{copy.captionLabel} (EN)</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={asset.caption_en || ''}
                          onChange={(e) =>
                            updateMediaField(slot, 'caption_en', e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-1.5 text-xs text-start text-[#202923]"
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* 3. Footer Property Links CRUD */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
              <Link2 className="size-4 text-[#C6A052]" />
              <span>{copy.footerTitle}</span>
            </h3>
            <p className="text-xs text-[#58655E]">{copy.footerHint}</p>
          </div>
          <button
            type="button"
            onClick={handleResetFooterLinks}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] px-3 py-1.5 text-[11px] font-bold text-[#123D32] hover:bg-[#ECE8DD]"
          >
            <RotateCcw className="size-3" />
            <span>{copy.resetFooterDefaults}</span>
          </button>
        </div>

        <div className="space-y-3">
          {currentFooterLinks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#E2DDD0] bg-[#F7F5EF] px-4 py-6 text-center text-xs text-[#58655E]">
              {copy.noFooterLinks}
            </p>
          ) : (
            currentFooterLinks.map((link, idx) => (
              <div
                key={link.id}
                className="rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/70 p-3.5 space-y-3"
              >
                <div className="grid gap-2.5 sm:grid-cols-4">
                  <label className="space-y-1 text-[10px] font-medium text-[#58655E]">
                    <span>{copy.labelAr}</span>
                    <input
                      type="text"
                      value={link.label_ar}
                      onChange={(e) =>
                        handleUpdateFooterLink(link.id, { label_ar: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-xs text-[#202923]"
                    />
                  </label>
                  <label className="space-y-1 text-[10px] font-medium text-[#58655E]">
                    <span>{copy.labelFr}</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={link.label_fr}
                      onChange={(e) =>
                        handleUpdateFooterLink(link.id, { label_fr: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-xs text-start text-[#202923]"
                    />
                  </label>
                  <label className="space-y-1 text-[10px] font-medium text-[#58655E]">
                    <span>{copy.labelEn}</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={link.label_en}
                      onChange={(e) =>
                        handleUpdateFooterLink(link.id, { label_en: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-xs text-start text-[#202923]"
                    />
                  </label>
                  <label className="space-y-1 text-[10px] font-medium text-[#58655E]">
                    <span>{copy.hrefLabel}</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={link.href || ''}
                      onChange={(e) =>
                        handleUpdateFooterLink(link.id, { href: e.target.value })
                      }
                      className="w-full rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-xs text-start text-[#202923]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2DDD0]">
                  <select
                    value={link.type_code || ''}
                    onChange={(e) => {
                      const code = e.target.value
                      const match = activePropertyTypes.find((pt) => pt.code === code)
                      handleUpdateFooterLink(link.id, {
                        type_code: code || undefined,
                        ...(match
                          ? {
                              label_ar: match.name_ar,
                              label_fr: match.name_fr,
                              label_en: match.name_en,
                              href: `/properties?type=${encodeURIComponent(match.code)}`,
                            }
                          : {}),
                      })
                    }}
                    className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-1.5 text-[11px] text-[#202923]"
                  >
                    <option value="">{copy.customUrlOption}</option>
                    {activePropertyTypes.map((pt) => (
                      <option key={pt.code} value={pt.code}>
                        {getLocalizedTaxonomyName(pt, 'property_types', locale)}
                      </option>
                    ))}
                  </select>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdateFooterLink(link.id, { is_active: !link.is_active })
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold border ${
                        link.is_active
                          ? 'bg-[#123D32]/10 border-[#123D32]/20 text-[#123D32]'
                          : 'bg-white border-[#E2DDD0] text-[#58655E]'
                      }`}
                    >
                      {link.is_active ? copy.active : copy.hidden}
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveFooterLink(idx, -1)}
                      aria-label={copy.moveUp}
                      className="rounded-lg border border-[#E2DDD0] bg-white p-1.5 text-[#58655E] hover:text-[#123D32] disabled:opacity-35"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === currentFooterLinks.length - 1}
                      onClick={() => handleMoveFooterLink(idx, 1)}
                      aria-label={copy.moveDown}
                      className="rounded-lg border border-[#E2DDD0] bg-white p-1.5 text-[#58655E] hover:text-[#123D32] disabled:opacity-35"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFooterLink(link.id)}
                      aria-label={copy.deleteItem}
                      className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Add new footer link */}
        <div className="rounded-xl border border-[#C6A052]/40 bg-[#C6A052]/5 p-4 space-y-3">
          <p className="text-xs font-bold text-[#123D32]">{copy.addLink}</p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <select
              value={newLinkType}
              onChange={(e) => handleSelectNewLinkType(e.target.value)}
              className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-2 text-xs text-[#202923]"
            >
              <option value="">{copy.typeOptional}</option>
              {activePropertyTypes.map((pt) => (
                <option key={pt.code} value={pt.code}>
                  {getLocalizedTaxonomyName(pt, 'property_types', locale)}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder={copy.labelAr}
              value={newLinkAr}
              onChange={(e) => setNewLinkAr(e.target.value)}
              className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-2 text-xs text-[#202923]"
            />
            <input
              type="text"
              dir="ltr"
              placeholder={copy.labelFr}
              value={newLinkFr}
              onChange={(e) => setNewLinkFr(e.target.value)}
              className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-2 text-xs text-start text-[#202923]"
            />
            <input
              type="text"
              dir="ltr"
              placeholder={copy.labelEn}
              value={newLinkEn}
              onChange={(e) => setNewLinkEn(e.target.value)}
              className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-2 text-xs text-start text-[#202923]"
            />
            <input
              type="text"
              dir="ltr"
              placeholder="/properties?type=..."
              value={newLinkHref}
              onChange={(e) => setNewLinkHref(e.target.value)}
              className="rounded-lg border border-[#E2DDD0] bg-white px-2.5 py-2 text-xs text-start text-[#202923]"
            />
          </div>
          <button
            type="button"
            onClick={handleAddFooterLink}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#123D32] px-4 py-2 text-xs font-bold text-white hover:bg-[#0C2D26]"
          >
            <Plus className="size-3.5" />
            <span>{copy.addLink}</span>
          </button>
        </div>
      </section>

      {/* 4. Site-Wide Property Type Visibility */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
            <SlidersHorizontal className="size-4 text-[#C6A052]" />
            <span>{copy.visibilityTitle}</span>
          </h3>
          <p className="text-xs text-[#58655E]">{copy.visibilityHint}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleToggleVisibilityMode(false)}
            className={`rounded-xl px-4 py-2 text-xs font-bold border transition-colors ${
              !isCustomVisibility
                ? 'bg-[#123D32] border-[#123D32] text-white'
                : 'bg-[#F7F5EF] border-[#E2DDD0] text-[#58655E] hover:text-[#123D32]'
            }`}
          >
            {copy.showAllTypes}
          </button>
          <button
            type="button"
            onClick={() => handleToggleVisibilityMode(true)}
            className={`rounded-xl px-4 py-2 text-xs font-bold border transition-colors ${
              isCustomVisibility
                ? 'bg-[#123D32] border-[#123D32] text-white'
                : 'bg-[#F7F5EF] border-[#E2DDD0] text-[#58655E] hover:text-[#123D32]'
            }`}
          >
            {copy.customTypes}
          </button>
        </div>

        {isCustomVisibility && (
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {activePropertyTypes.map((pt) => {
                const checked = selectedTypeCodes.has(pt.code)
                return (
                  <label
                    key={pt.code}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#123D32] bg-[#123D32]/5 text-[#123D32]'
                        : 'border-[#E2DDD0] bg-[#F7F5EF] text-[#58655E]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleTypeCode(pt.code)}
                      className="size-4 accent-[#123D32]"
                    />
                    <span className="truncate">{getLocalizedTaxonomyName(pt, 'property_types', locale)}</span>
                  </label>
                )
              })}
            </div>
            {selectedTypeCodes.size === 0 && (
              <p className="text-[11px] font-medium text-amber-700">
                {copy.atLeastOneType}
              </p>
            )}
          </div>
        )}
      </section>

      {/* 5. Homepage & Footer Editable Text Overrides */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
              <Type className="size-4 text-[#C6A052]" />
              <span>{copy.textsTitle}</span>
            </h3>
            <p className="text-xs text-[#58655E]">{copy.textsHint}</p>
          </div>
          <div className="inline-flex rounded-lg border border-[#E2DDD0] bg-[#F7F5EF] p-0.5 text-[11px] font-bold">
            {(['ar', 'fr', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setTextLang(lang)}
                className={`rounded-md px-3 py-1 transition-colors ${
                  textLang === lang
                    ? 'bg-[#123D32] text-white'
                    : 'text-[#58655E] hover:text-[#123D32]'
                }`}
              >
                {lang === 'ar' ? 'العربية' : lang === 'fr' ? 'Français' : 'English'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {TEXT_FIELDS.map((section) => (
            <details
              key={section.group.en}
              className="rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 p-4"
            >
              <summary className="cursor-pointer text-xs font-bold text-[#123D32]">
                {section.group[locale]}
              </summary>
              <div
                dir={textLang === 'ar' ? 'rtl' : 'ltr'}
                className="grid gap-3 sm:grid-cols-2 pt-3 mt-3 border-t border-[#E2DDD0]"
              >
                {section.fields.map((field) => {
                  const val = cfg.content?.[textLang]?.[field.key] || ''
                  return (
                    <label
                      key={field.key}
                      className={`space-y-1 text-[11px] font-medium text-[#58655E] ${
                        field.multiline ? 'sm:col-span-2' : ''
                      }`}
                    >
                      <span>{field.label[locale]}</span>
                      {field.multiline ? (
                        <textarea
                          rows={2}
                          value={val}
                          onChange={(e) =>
                            updateTextOverride(textLang, field.key, e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      ) : (
                        <input
                          type="text"
                          value={val}
                          onChange={(e) =>
                            updateTextOverride(textLang, field.key, e.target.value)
                          }
                          className="w-full rounded-lg border border-[#E2DDD0] bg-white px-3 py-2 text-xs text-[#202923]"
                        />
                      )}
                    </label>
                  )
                })}
              </div>
            </details>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] px-4 py-3">
          <p className="text-[11px] text-[#58655E]">{copy.saveReminder}</p>
          <button
            type="button"
            disabled={savingSite}
            onClick={async () => {
              setSavingSite(true)
              try {
                await onPersistSettings(settings)
              } finally {
                setSavingSite(false)
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 shrink-0"
          >
            {savingSite ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>{savingSite ? copy.savingSiteChanges : copy.saveSiteChanges}</span>
          </button>
        </div>
      </section>

      {/* 6. Admin Account Security (Separate Form) */}
      <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#123D32]">
              <ShieldCheck className="size-4 text-[#C6A052]" />
              <span>{copy.accountTitle}</span>
            </h3>
            <p className="text-xs text-[#58655E]">{copy.accountHint}</p>
          </div>
          <span className="rounded-md bg-[#F7F5EF] border border-[#E2DDD0] px-2.5 py-1 text-[11px] font-medium text-[#202923]">
            {copy.currentEmail}: <strong dir="ltr">{adminEmail || '—'}</strong>
          </span>
        </div>

        {!isSupabaseAuth && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900">
            {copy.envModeNote}
          </div>
        )}

        {accountMessage && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
              accountMessage.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {accountMessage.type === 'success' && (
              <CheckCircle2 className="size-4 shrink-0" />
            )}
            <span>{accountMessage.text}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleAccountSubmit(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{copy.newEmail}</span>
              <input
                type="email"
                dir="ltr"
                disabled={!isSupabaseAuth || savingAccount}
                autoComplete="email"
                placeholder={adminEmail || 'admin@example.com'}
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-start text-[#202923] disabled:opacity-50"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{copy.currentPassword}</span>
              <div className="relative">
                <input
                  type={showPasswords ? 'text' : 'password'}
                  dir="ltr"
                  disabled={!isSupabaseAuth || savingAccount}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 pe-10 text-xs text-start text-[#202923] disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={showPasswords ? copy.hidePass : copy.showPass}
                  className="absolute inset-y-0 end-2 flex items-center text-[#58655E] hover:text-[#123D32]"
                >
                  {showPasswords ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </label>
            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{copy.newPassword}</span>
              <input
                type={showPasswords ? 'text' : 'password'}
                dir="ltr"
                disabled={!isSupabaseAuth || savingAccount}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-start text-[#202923] disabled:opacity-50"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#58655E]">
              <span>{copy.confirmPassword}</span>
              <input
                type={showPasswords ? 'text' : 'password'}
                dir="ltr"
                disabled={!isSupabaseAuth || savingAccount}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF] px-3.5 py-2.5 text-xs text-start text-[#202923] disabled:opacity-50"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={!isSupabaseAuth || savingAccount}
            className="inline-flex items-center gap-2 rounded-xl bg-[#123D32] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0C2D26] disabled:opacity-50"
          >
            {savingAccount ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <KeyRound className="size-3.5" />
            )}
            <span>{savingAccount ? copy.updatingAccount : copy.updateAccountBtn}</span>
          </button>
        </form>
      </section>
    </div>
  )
}
