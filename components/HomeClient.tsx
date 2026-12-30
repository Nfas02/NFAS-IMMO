'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import {
  ArrowLeft,
  Compass,
  FileCheck2,
  Handshake,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react'
import {
  getLocalizedSiteSettings,
  getLocalizedTestimonial,
} from '@/lib/i18n-content'
import { localizePath } from '@/lib/i18n'
import { buildWhatsappUrl } from '@/lib/morocco'
import { getResolvedMedia, getTextOverride } from '@/lib/site-content'
import type {
  InquiryType,
  MapPropertiesResponse,
  Property,
  SiteSettings,
  Testimonial,
} from '@/lib/types'
import { Footer } from './Footer'
import { InquiryForm } from './InquiryForm'
import { Navbar } from './Navbar'
import { usePlatform } from './PlatformProvider'
import { PropertyCard } from './PropertyCard'
import { PropertyMapSection } from './PropertyMapSection'
import {
  EMPTY_FILTER_VALUES,
  SearchFilterBar,
  type FilterValues,
} from './SearchFilterBar'

interface HomeClientProps {
  featuredProperties: Property[]
  initialMapData: MapPropertiesResponse
  settings: SiteSettings
  testimonials: Testimonial[]
}

const VALUE_ICONS = [Compass, ShieldCheck, UserCheck, FileCheck2, Handshake]

export function HomeClient({
  featuredProperties,
  initialMapData,
  settings,
  testimonials,
}: HomeClientProps) {
  const router = useRouter()
  const { locale, t, settings: liveSettings } = usePlatform()
  const [filters, setFilters] = useState<FilterValues>(EMPTY_FILTER_VALUES)
  const [contactKey, setContactKey] = useState(0)
  const [contactDefaultType, setContactDefaultType] =
    useState<InquiryType>('general')

  const activeSettings = liveSettings?.updated_at ? liveSettings : settings
  const localizedSettings = getLocalizedSiteSettings(activeSettings, locale)
  const heroMedia = getResolvedMedia(activeSettings, 'hero', locale, t.hero.imageAlt)
  const aboutMedia = getResolvedMedia(activeSettings, 'about', locale, t.about.imageAlt)
  const localizedTestimonials = testimonials.map((item) =>
    getLocalizedTestimonial(item, locale),
  )

  const heroRegionsLine = getTextOverride(activeSettings, locale, 'hero_regions_line', t.hero.regionsLine)
  const heroDiscoverCta = getTextOverride(activeSettings, locale, 'hero_discover_cta', t.hero.discoverCta)
  const heroContactCta = getTextOverride(activeSettings, locale, 'hero_contact_cta', t.hero.contactCta)
  const featuredEyebrow = getTextOverride(activeSettings, locale, 'featured_eyebrow', t.featured.eyebrow)
  const featuredTitle = getTextOverride(activeSettings, locale, 'featured_title', t.featured.title)
  const featuredViewAll = getTextOverride(activeSettings, locale, 'featured_view_all', t.featured.viewAll)
  const aboutEyebrow = getTextOverride(activeSettings, locale, 'about_eyebrow', t.about.eyebrow)
  const aboutTitle = getTextOverride(activeSettings, locale, 'about_title', t.about.title)
  const aboutBody = getTextOverride(
    activeSettings,
    locale,
    'about_body',
    t.about.bodyTemplate.replace('{agency}', localizedSettings.agency_name || 'NFAS IMMO'),
  )
  const ownerEyebrow = getTextOverride(activeSettings, locale, 'owner_eyebrow', t.ownerCta.eyebrow)
  const ownerTitle = getTextOverride(activeSettings, locale, 'owner_title', t.ownerCta.title)
  const ownerSubtitle = getTextOverride(activeSettings, locale, 'owner_subtitle', t.ownerCta.subtitle)
  const contactEyebrow = getTextOverride(activeSettings, locale, 'contact_eyebrow', t.contact.eyebrow)
  const contactTitle = getTextOverride(activeSettings, locale, 'contact_title', t.contact.title)
  const contactSubtitle = getTextOverride(activeSettings, locale, 'contact_subtitle', t.contact.subtitle)

  const whatsappHref = buildWhatsappUrl(
    localizedSettings.whatsapp || localizedSettings.phone,
    t.overlays.whatsappGreeting,
  )

  const propertiesPath = localizePath('/properties', locale)

  function handleSearchSubmit(next: FilterValues) {
    const params = new URLSearchParams()
    Object.entries(next).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        params.set(k, v.trim())
      }
    })
    const qs = params.toString()
    router.push(qs ? `${propertiesPath}?${qs}` : propertiesPath)
  }

  function jumpToOwnerForm(type: InquiryType) {
    setContactDefaultType(type)
    setContactKey((prev) => prev + 1)
    const el = document.getElementById('contact')
    el?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="home"
          className="relative bg-[#0C2D26] text-white overflow-hidden"
        >
          <div className="absolute inset-0">
            <img
              src={heroMedia.url}
              alt={heroMedia.alt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 rtl:bg-gradient-to-l ltr:bg-gradient-to-r from-[#0C2D26]/95 via-[#0C2D26]/75 to-[#0C2D26]/35"
            />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pt-20 pb-16 lg:pt-28 lg:pb-24">
            <div className="max-w-2xl space-y-6">
              <p className="text-sm font-semibold text-[#C6A052]">
                {heroRegionsLine}
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.2] text-balance">
                {localizedSettings.hero_title || t.hero.defaultTitle}
              </h1>
              <p className="text-base sm:text-lg leading-8 text-white/85 max-w-xl">
                {localizedSettings.hero_subtitle || t.hero.defaultSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={propertiesPath}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C6A052] px-6 py-3.5 text-sm font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap"
                >
                  <span>{heroDiscoverCta}</span>
                  <ArrowLeft className="size-4 ltr:rotate-180" />
                </Link>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
                >
                  <span>{heroContactCta}</span>
                </a>
              </div>
              {heroMedia.caption && (
                <p className="text-xs text-white/75 pt-1">{heroMedia.caption}</p>
              )}
            </div>

            <div className="mt-12">
              <SearchFilterBar
                values={filters}
                onChange={setFilters}
                onSubmit={handleSearchSubmit}
                onReset={() => setFilters(EMPTY_FILTER_VALUES)}
                compact
              />
            </div>
          </div>
        </section>

        {/* Featured Properties */}
        <section
          id="featured-properties"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#9B7732]">
                {featuredEyebrow}
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#123D32]">
                {featuredTitle}
              </h2>
            </div>
            <Link
              href={propertiesPath}
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123D32] hover:text-[#C6A052] transition-colors whitespace-nowrap"
            >
              <span>{featuredViewAll}</span>
              <ArrowLeft className="size-4 ltr:rotate-180" />
            </Link>
          </div>

          {featuredProperties.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2DDD0] p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#202923]">
                {t.featured.emptyTitle}
              </p>
              <p className="text-sm text-[#58655E]">
                {t.featured.emptySubtitle}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredProperties.map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          )}
        </section>

        {/* Interactive Property Map Section */}
        <PropertyMapSection initialData={initialMapData} />

        {/* About Us & Why Choose Us */}
        <section id="about" className="bg-white border-y border-[#E2DDD0] py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
            <div className="grid gap-12 lg:grid-cols-12 items-center">
              <figure className="lg:col-span-5 space-y-2">
                <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2DDD0] bg-[#ECE8DD]">
                  <img
                    src={aboutMedia.url}
                    alt={aboutMedia.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                {aboutMedia.caption && (
                  <figcaption className="text-xs text-[#58655E] px-1">
                    {aboutMedia.caption}
                  </figcaption>
                )}
              </figure>

              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#9B7732]">
                    {aboutEyebrow}
                  </p>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#123D32] text-balance">
                    {aboutTitle}
                  </h2>
                  <p className="text-base leading-8 text-[#58655E]">
                    {aboutBody}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#ECE8DD] grid gap-5 sm:grid-cols-2">
                  {t.about.valueProps.map((item, idx) => {
                    const Icon = VALUE_ICONS[idx % VALUE_ICONS.length]
                    return (
                      <div key={item.number} className="flex items-start gap-3.5">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] text-[#123D32]">
                          <Icon className="size-5" />
                        </span>
                        <div>
                          <h3 className="text-sm font-bold text-[#123D32]">
                            {item.number}. {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-6 text-[#58655E]">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Property Owner CTA */}
        <section id="sell" className="bg-[#123D32] text-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-bold text-[#C6A052]">
                {ownerEyebrow}
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-balance">
                {ownerTitle}
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-7">
                {ownerSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => jumpToOwnerForm('sell')}
                className="rounded-xl bg-[#C6A052] px-6 py-3.5 text-sm font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap"
              >
                {t.ownerCta.sellBtn}
              </button>
              <button
                type="button"
                onClick={() => jumpToOwnerForm('lease_out')}
                className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                {t.ownerCta.leaseBtn}
              </button>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        {localizedTestimonials.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#9B7732]">
                  {t.testimonials.eyebrow}
                </p>
                <h2 className="text-3xl font-bold text-[#123D32]">
                  {t.testimonials.title}
                </h2>
              </div>
              {localizedTestimonials.some((item) => item.is_placeholder) && (
                <p className="text-xs text-[#58655E]">
                  {t.testimonials.placeholderNote}
                </p>
              )}
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {localizedTestimonials.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#E2DDD0] p-6 flex flex-col justify-between gap-5"
                >
                  <p className="text-sm leading-7 text-[#202923]">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                  <div className="pt-4 border-t border-[#ECE8DD] flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#123D32]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#58655E]">{item.role}</p>
                    </div>
                    {item.is_placeholder && (
                      <span className="text-[11px] text-[#58655E]">
                        {t.testimonials.demoBadge}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Contact Section */}
        <section
          id="contact"
          className="bg-white border-t border-[#E2DDD0] py-20"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 grid gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#9B7732]">
                  {contactEyebrow}
                </p>
                <h2 className="text-3xl font-bold text-[#123D32]">
                  {contactTitle}
                </h2>
                <p className="text-sm leading-7 text-[#58655E]">
                  {contactSubtitle}
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7F5EF] border border-[#E2DDD0] p-6 space-y-4 text-sm">
                {localizedSettings.phone && (
                  <a
                    href={`tel:${localizedSettings.phone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-3 text-[#202923] hover:text-[#123D32]"
                  >
                    <Phone className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr" className="font-medium">
                      {localizedSettings.phone}
                    </span>
                  </a>
                )}

                <a
                  href={whatsappHref}
                  target={whatsappHref.startsWith('http') ? '_blank' : undefined}
                  rel={
                    whatsappHref.startsWith('http')
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  className="flex items-center gap-3 text-[#202923] hover:text-[#123D32]"
                >
                  <MessageCircle className="size-4 text-[#C6A052] shrink-0" />
                  <span className="font-medium">{t.contact.whatsappDirect}</span>
                </a>

                {localizedSettings.email && (
                  <a
                    href={`mailto:${localizedSettings.email}`}
                    className="flex items-center gap-3 text-[#202923] hover:text-[#123D32]"
                  >
                    <Mail className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr" className="font-medium">
                      {localizedSettings.email}
                    </span>
                  </a>
                )}

                {localizedSettings.address && (
                  <div className="flex items-start gap-3 text-[#202923]">
                    <MapPin className="size-4 text-[#C6A052] shrink-0 mt-1" />
                    <span>{localizedSettings.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <InquiryForm
                key={`${contactDefaultType}-${contactKey}`}
                defaultType={contactDefaultType}
                heading={t.contact.formHeading}
                subtitle={t.contact.formSubtitle}
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
