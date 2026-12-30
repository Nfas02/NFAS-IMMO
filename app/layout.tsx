import type { Metadata, Viewport } from 'next'
import { Cairo, Tajawal } from 'next/font/google'
import { PlatformOverlays } from '@/components/PlatformOverlays'
import { PlatformProvider } from '@/components/PlatformProvider'
import { buildDefaultCatalog, filterActiveCatalog } from '@/lib/catalog-defaults'
import { getPublicCatalog } from '@/lib/catalog-repository'
import {
  getDictionary,
  getLocaleDirection,
  getOpenGraphLocale,
  localizePath,
} from '@/lib/i18n'
import {
  getLocalizedLocationName,
  getLocalizedSiteSettings,
} from '@/lib/i18n-content'
import { getServerLocale } from '@/lib/i18n-server'
import { getSiteSettings } from '@/lib/repository'
import { getSiteOrigin, serializeJsonLd } from '@/lib/site'
import { getResolvedLogo } from '@/lib/site-content'
import { getSupabaseEnv } from '@/lib/supabase-server'
import './globals.css'

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '700'],
  variable: '--font-tajawal',
  display: 'swap',
})

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)

  const rawSettings = await getSiteSettings().catch(() => ({
    id: 1,
    agency_name: 'NFAS IMMO',
    phone: '',
    whatsapp: '',
    email: '',
    address: 'بنسليمان، المغرب',
    hero_title: '',
    hero_subtitle: '',
    seo_title: t.seo.defaultTitle,
    seo_description: t.seo.defaultDescription,
    updated_at: '',
  }))

  const settings = getLocalizedSiteSettings(rawSettings, locale)
  const resolvedLogo = getResolvedLogo(rawSettings)
  const siteUrl = getSiteOrigin()
  const resolvedTitle = settings.seo_title || t.seo.defaultTitle
  const resolvedDescription = settings.seo_description || t.seo.defaultDescription
  const canonicalPath = localizePath('/', locale)

  const keywordsByLocale = {
    ar: [
      'عقارات بنسليمان',
      'فيلا للبيع بنسليمان',
      'شقق المنصورية',
      'أراضي بوزنيقة',
      'وكالة عقارية المغرب',
      'NFAS IMMO',
    ],
    fr: [
      'immobilier Benslimane',
      'villa à vendre Benslimane',
      'appartements El Mansouria',
      'terrains Bouznika',
      'agence immobilière Maroc',
      'NFAS IMMO',
    ],
    en: [
      'Benslimane real estate',
      'villa for sale Benslimane',
      'El Mansouria apartments',
      'Bouznika land',
      'Morocco real estate agency',
      'NFAS IMMO',
    ],
  }[locale]

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: resolvedTitle,
      template: '%s | NFAS IMMO',
    },
    description: resolvedDescription,
    keywords: keywordsByLocale,
    alternates: {
      canonical: canonicalPath,
      languages: {
        ar: '/',
        fr: '/fr',
        en: '/en',
        'x-default': '/',
      },
    },
    openGraph: {
      type: 'website',
      locale: getOpenGraphLocale(locale),
      siteName: settings.agency_name || 'NFAS IMMO',
      title: resolvedTitle,
      description: resolvedDescription,
      images: [
        {
          url: '/images/hero-villa.jpg',
          width: 1200,
          height: 675,
          alt: t.seo.ogAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDescription,
      images: ['/images/hero-villa.jpg'],
    },
    icons: resolvedLogo.url
      ? {
          icon: [{ url: resolvedLogo.url }],
          shortcut: [resolvedLogo.url],
          apple: [{ url: resolvedLogo.url }],
        }
      : {
          icon: [
            { url: '/icon.svg?v=2', type: 'image/svg+xml' },
            { url: '/icon-light-32x32.png?v=2', sizes: '32x32', media: '(prefers-color-scheme: light)' },
            { url: '/icon-dark-32x32.png?v=2', sizes: '32x32', media: '(prefers-color-scheme: dark)' },
          ],
          shortcut: ['/icon-light-32x32.png?v=2'],
          apple: [{ url: '/apple-icon.png?v=2', sizes: '180x180' }],
        },
  }
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: '#123D32',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const locale = await getServerLocale()
  const dir = getLocaleDirection(locale)
  const t = getDictionary(locale)

  const [rawSettings, initialCatalog] = await Promise.all([
    getSiteSettings().catch(() => ({
      id: 1,
      agency_name: 'NFAS IMMO',
      phone: '+212 6 00 00 00 00',
      whatsapp: '212600000000',
      email: 'contact@nfas-immo.ma',
      address: 'بنسليمان، جهة الدار البيضاء - سطات، المغرب',
      hero_title: 'نجد لك المكان المناسب بثقة ووضوح',
      hero_subtitle: '',
      seo_title: t.seo.defaultTitle,
      seo_description: t.seo.defaultDescription,
      updated_at: '',
    })),
    getPublicCatalog().catch(() =>
      filterActiveCatalog(buildDefaultCatalog('local-demo')),
    ),
  ])

  const localizedSettings = getLocalizedSiteSettings(rawSettings, locale)
  const authConfigured = getSupabaseEnv().configured
  const siteUrl = getSiteOrigin()
  const activeCities = initialCatalog.locations
    .filter((l) => l.location_type === 'city_commune')
    .map((l) => getLocalizedLocationName(l, locale))

  const fallbackCities =
    locale === 'ar'
      ? ['بنسليمان', 'المنصورية', 'بوزنيقة', 'الدار البيضاء', 'المحمدية']
      : ['Benslimane', 'El Mansouria', 'Bouznika', 'Casablanca', 'Mohammedia']

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: localizedSettings.agency_name || 'NFAS IMMO',
    description: localizedSettings.seo_description || t.seo.defaultDescription,
    url: `${siteUrl}${localizePath('/', locale)}`,
    telephone: rawSettings.phone,
    email: rawSettings.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality:
        localizedSettings.address || (locale === 'ar' ? 'بنسليمان' : 'Benslimane'),
      addressCountry: 'MA',
    },
    areaServed: activeCities.length > 0 ? activeCities : fallbackCities,
  }

  const themeBootstrapScript = `(function(){try{if(localStorage.getItem('nfas_theme')==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}})();`

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={`${tajawal.variable} ${cairo.variable} scroll-smooth`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="antialiased bg-[#F7F5EF] text-[#202923]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
        <PlatformProvider
          initialLocale={locale}
          initialSettings={rawSettings}
          initialCatalog={initialCatalog}
          initialAuthConfigured={authConfigured}
        >
          {children}
          <PlatformOverlays />
        </PlatformProvider>
      </body>
    </html>
  )
}
