import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Cairo, Tajawal } from 'next/font/google'
import { PlatformOverlays } from '@/components/PlatformOverlays'
import { PlatformProvider } from '@/components/PlatformProvider'
import { buildDefaultCatalog, filterActiveCatalog } from '@/lib/catalog-defaults'
import { getPublicCatalog } from '@/lib/catalog-repository'
import { getSiteSettings } from '@/lib/repository'
import { getSiteOrigin, serializeJsonLd } from '@/lib/site'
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

const DEFAULT_SEO_TITLE = 'NFAS IMMO | عقارات بنسليمان والمغرب'
const DEFAULT_SEO_DESCRIPTION =
  'منصة NFAS IMMO العقارية في المغرب: فلل، شقق، وأراضٍ للبيع والكراء في بنسليمان والمنصورية وبوزنيقة.'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings().catch(() => ({
    id: 1,
    agency_name: 'NFAS IMMO',
    phone: '',
    whatsapp: '',
    email: '',
    address: 'بنسليمان، المغرب',
    hero_title: '',
    hero_subtitle: '',
    seo_title: DEFAULT_SEO_TITLE,
    seo_description: DEFAULT_SEO_DESCRIPTION,
    updated_at: '',
  }))
  const siteUrl = getSiteOrigin()
  const resolvedTitle = settings.seo_title || DEFAULT_SEO_TITLE
  const resolvedDescription = settings.seo_description || DEFAULT_SEO_DESCRIPTION

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: resolvedTitle,
      template: '%s | NFAS IMMO',
    },
    description: resolvedDescription,
    keywords: [
      'عقارات بنسليمان',
      'فيلا للبيع بنسليمان',
      'شقق المنصورية',
      'أراضي بوزنيقة',
      'وكالة عقارية المغرب',
      'NFAS IMMO',
    ],
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      locale: 'ar_MA',
      siteName: settings.agency_name || 'NFAS IMMO',
      title: resolvedTitle,
      description: resolvedDescription,
      images: [
        {
          url: '/images/hero-villa.jpg',
          width: 1200,
          height: 675,
          alt: 'NFAS IMMO - عقارات مختارة في المغرب',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDescription,
      images: ['/images/hero-villa.jpg'],
    },
    icons: {
      icon: [
        { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
        { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
        { url: '/icon.svg', type: 'image/svg+xml' },
      ],
      apple: '/apple-icon.png',
    },
  }
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#123D32',
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const [settings, initialCatalog] = await Promise.all([
    getSiteSettings().catch(() => ({
      id: 1,
      agency_name: 'NFAS IMMO',
      phone: '+212 6 00 00 00 00',
      whatsapp: '212600000000',
      email: 'contact@nfas-immo.ma',
      address: 'بنسليمان، جهة الدار البيضاء - سطات، المغرب',
      hero_title: 'نجد لك المكان المناسب بثقة ووضوح',
      hero_subtitle: '',
      seo_title: DEFAULT_SEO_TITLE,
      seo_description: DEFAULT_SEO_DESCRIPTION,
      updated_at: '',
    })),
    getPublicCatalog().catch(() =>
      filterActiveCatalog(buildDefaultCatalog('local-demo')),
    ),
  ])

  const authConfigured = getSupabaseEnv().configured
  const siteUrl = getSiteOrigin()
  const activeCities = initialCatalog.locations
    .filter((l) => l.location_type === 'city_commune')
    .map((l) => l.name_ar)

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: settings.agency_name || 'NFAS IMMO',
    description: settings.seo_description || DEFAULT_SEO_DESCRIPTION,
    url: siteUrl,
    telephone: settings.phone,
    email: settings.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: settings.address || 'بنسليمان',
      addressCountry: 'MA',
    },
    areaServed:
      activeCities.length > 0
        ? activeCities
        : ['بنسليمان', 'المنصورية', 'بوزنيقة', 'الدار البيضاء', 'المحمدية'],
  }

  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${tajawal.variable} ${cairo.variable} scroll-smooth`}
    >
      <body className="antialiased bg-[#F7F5EF] text-[#202923]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
        />
        <PlatformProvider
          initialSettings={settings}
          initialCatalog={initialCatalog}
          initialAuthConfigured={authConfigured}
        >
          {children}
          <PlatformOverlays />
        </PlatformProvider>
        {process.env.NODE_ENV === 'production' &&
          Boolean(process.env.VERCEL || process.env.NEXT_PUBLIC_VERCEL_ENV) && (
            <Analytics />
          )}
      </body>
    </html>
  )
}
