import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  Bath,
  BedDouble,
  Check,
  ChevronLeft,
  MapPin,
  Maximize2,
  Phone,
} from 'lucide-react'
import { Footer } from '@/components/Footer'
import { InquiryForm } from '@/components/InquiryForm'
import { Navbar } from '@/components/Navbar'
import { PropertyCard } from '@/components/PropertyCard'
import {
  PropertyDetailActions,
  PropertyGalleryClient,
} from '@/components/PropertyGalleryClient'
import { buildOsmEmbedUrl } from '@/lib/geo'
import { formatMadPrice, formatPropertyPrice } from '@/lib/morocco'
import { getPublicPropertyBySlug, getSiteSettings } from '@/lib/repository'
import { getSiteOrigin, resolveSiteAssetUrl, serializeJsonLd } from '@/lib/site'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const { property } = await getPublicPropertyBySlug(slug)

  if (!property) {
    return {
      title: 'عقار غير موجود',
      robots: {
        index: false,
        follow: false,
      },
    }
  }

  const txLabel = property.transaction_type === 'rent' ? 'للكراء' : 'للبيع'
  const title = `${property.title} — ${txLabel} في ${property.city}`
  const description =
    property.description.slice(0, 155) ||
    `${property.property_type} ${txLabel} في ${property.city} بمساحة ${property.surface_area} م² وسعر ${formatPropertyPrice(property.price, property.transaction_type)}.`

  return {
    title,
    description,
    alternates: {
      canonical: `/properties/${property.slug}`,
    },
    openGraph: {
      title,
      description,
      type: 'article',
      locale: 'ar_MA',
      siteName: 'NFAS IMMO',
      url: `/properties/${property.slug}`,
      images: property.images[0]
        ? [{ url: property.images[0], alt: property.title }]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: property.images[0] ? [property.images[0]] : undefined,
    },
  }
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [{ property, similar }, settings] = await Promise.all([
    getPublicPropertyBySlug(slug),
    getSiteSettings(),
  ])

  if (!property) {
    notFound()
  }

  const txLabel = property.transaction_type === 'rent' ? 'للكراء' : 'للبيع'
  const locationText = property.neighborhood
    ? `${property.city} — ${property.neighborhood}`
    : property.city

  const osmUrl = buildOsmEmbedUrl(property.latitude, property.longitude)

  const isUnavailable = property.status !== 'published'
  const unavailableLabel =
    property.status === 'sold'
      ? 'تم بيع هذا العقار'
      : property.status === 'rented'
        ? 'تم كراء هذا العقار'
        : 'هذا العقار غير متاح حالياً'

  const baseUrl = getSiteOrigin()

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: property.title,
      description: property.description,
      url: `${baseUrl}/properties/${property.slug}`,
      ...(property.images[0]
        ? { image: resolveSiteAssetUrl(property.images[0]) }
        : {}),
      offers: {
        '@type': 'Offer',
        price: property.price,
        priceCurrency: 'MAD',
        availability: isUnavailable
          ? 'https://schema.org/SoldOut'
          : 'https://schema.org/InStock',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'الرئيسية',
          item: `${baseUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'العقارات',
          item: `${baseUrl}/properties`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: property.title,
          item: `${baseUrl}/properties/${property.slug}`,
        },
      ],
    },
  ]

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10 py-8 space-y-12">
        <nav
          aria-label="مسار التنقل"
          className="flex flex-wrap items-center gap-2 text-xs text-[#58655E]"
        >
          <Link href="/" className="hover:text-[#123D32]">
            الرئيسية
          </Link>
          <ChevronLeft className="size-3.5" />
          <Link href="/properties" className="hover:text-[#123D32]">
            العقارات
          </Link>
          <ChevronLeft className="size-3.5" />
          <span className="font-semibold text-[#123D32]">{property.title}</span>
        </nav>

        {isUnavailable && (
          <div
            role="status"
            className="rounded-xl bg-amber-50 border border-amber-200 px-5 py-3.5 text-sm font-semibold text-amber-900"
          >
            {unavailableLabel} — يمكنك تصفح العقارات المشابهة أدناه أو التواصل معنا لخيارات بديلة.
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-8 space-y-8">
            <PropertyGalleryClient
              images={property.images}
              title={property.title}
            />

            <section className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-8 space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#58655E]">
                  <span className="rounded-md bg-[#123D32] px-2.5 py-1 font-semibold text-white">
                    {txLabel}
                  </span>
                  <span>{property.property_type}</span>
                  {property.is_demo && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#9B7732]">
                        عقار تجريبي للعرض
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold text-[#123D32]">
                  {property.title}
                </h1>

                <p className="flex items-center gap-2 text-sm text-[#58655E]">
                  <MapPin className="size-4 text-[#C6A052] shrink-0" />
                  <span>{property.address || locationText}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-[#ECE8DD]">
                <div>
                  <p className="text-xs text-[#58655E]">المساحة</p>
                  <p className="mt-1 flex items-center gap-1.5 text-base font-bold tabular-nums text-[#123D32]">
                    <Maximize2 className="size-4 text-[#C6A052]" />
                    <span>{property.surface_area} م²</span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#58655E]">الغرف</p>
                  <p className="mt-1 flex items-center gap-1.5 text-base font-bold tabular-nums text-[#123D32]">
                    <BedDouble className="size-4 text-[#C6A052]" />
                    <span>
                      {property.bedrooms > 0 ? property.bedrooms : '—'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#58655E]">الحمامات</p>
                  <p className="mt-1 flex items-center gap-1.5 text-base font-bold tabular-nums text-[#123D32]">
                    <Bath className="size-4 text-[#C6A052]" />
                    <span>
                      {property.bathrooms > 0 ? property.bathrooms : '—'}
                    </span>
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#58655E]">النوع</p>
                  <p className="mt-1 text-base font-bold text-[#123D32]">
                    {property.property_type}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold text-[#123D32]">وصف العقار</h2>
                <p className="text-sm sm:text-base leading-8 text-[#202923] whitespace-pre-line">
                  {property.description || 'لا يوجد وصف مفصل مضاف لهذا العقار.'}
                </p>
              </div>

              {(property.features.length > 0 || property.amenities.length > 0) && (
                <div className="grid gap-6 sm:grid-cols-2 pt-4 border-t border-[#ECE8DD]">
                  {property.features.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-[#123D32]">
                        مميزات العقار
                      </h3>
                      <ul className="space-y-2 text-sm text-[#202923]">
                        {property.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-2">
                            <Check className="size-4 text-[#C6A052] shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {property.amenities.length > 0 && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-[#123D32]">
                        المرافق والخدمات القريبة
                      </h3>
                      <ul className="space-y-2 text-sm text-[#202923]">
                        {property.amenities.map((item) => (
                          <li key={item} className="flex items-center gap-2">
                            <Check className="size-4 text-[#123D32] shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {osmUrl && (
                <div className="pt-4 border-t border-[#ECE8DD] space-y-3">
                  <h3 className="text-sm font-bold text-[#123D32]">
                    الموقع التقريبي على الخريطة
                  </h3>
                  <div className="h-72 w-full overflow-hidden rounded-xl border border-[#E2DDD0]">
                    <iframe
                      title={`خريطة ${property.title}`}
                      src={osmUrl}
                      className="size-full border-0"
                      loading="lazy"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-white border border-[#E2DDD0] p-6 space-y-5">
              <div className="pb-4 border-b border-[#ECE8DD]">
                <p className="text-xs text-[#58655E]">السعر المطلوب</p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-[#123D32]">
                  {formatMadPrice(property.price)}
                </p>
                {property.transaction_type === 'rent' && (
                  <p className="mt-1 text-xs text-[#58655E]">شهرياً</p>
                )}
              </div>

              <PropertyDetailActions property={property} />

              {settings.phone && (
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2DDD0] px-4 py-3 text-xs font-bold text-[#123D32] hover:bg-[#F7F5EF] transition-colors"
                >
                  <Phone className="size-4 text-[#C6A052]" />
                  <span dir="ltr">{settings.phone}</span>
                </a>
              )}
            </div>

            <InquiryForm
              defaultType={property.transaction_type === 'rent' ? 'rent' : 'buy'}
              propertyId={property.id}
              propertyTitle={property.title}
              heading="اطلب معاينة أو استفسر عن العقار"
              showTypeSelector={false}
            />
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="pt-8 border-t border-[#E2DDD0] space-y-6">
            <h2 className="text-2xl font-bold text-[#123D32]">عقارات مشابهة</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  )
}
