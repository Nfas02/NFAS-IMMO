'use client'

import Image from 'next/image'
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
import { buildWhatsappUrl } from '@/lib/morocco'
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

const VALUE_PROPS = [
  {
    number: '01',
    title: 'الخبرة المحلية',
    description:
      'معرفة دقيقة بأحياء بنسليمان، المنصورية، بوزنيقة، والمناطق الساحلية المحيطة لتقييم العقارات بواقعية.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'المصداقية والشفافية',
    description:
      'نعرض المعطيات الأساسية لكل عقار بوضوح تام دون مبالغة أو التزامات غامضة.',
    icon: ShieldCheck,
  },
  {
    number: '03',
    title: 'مواكبة شخصية',
    description:
      'متابعة فردية تراعي ميزانيتك، أولوياتك السكنية أو الاستثمارية، وجدول زياراتك.',
    icon: UserCheck,
  },
  {
    number: '04',
    title: 'معلومات واضحة',
    description:
      'تفاصيل منظمة حول المساحة، الوضعية، المرافق القريبة، وشروط البيع أو الكراء.',
    icon: FileCheck2,
  },
  {
    number: '05',
    title: 'مساعدة في كل مراحل الشراء والكراء',
    description:
      'مرافقة عملية من البحث والمعاينة الأولية إلى التنسيق مع الموثقين وإتمام التعاقد.',
    icon: Handshake,
  },
]

export function HomeClient({
  featuredProperties,
  initialMapData,
  settings,
  testimonials,
}: HomeClientProps) {
  const router = useRouter()
  const [filters, setFilters] = useState<FilterValues>(EMPTY_FILTER_VALUES)
  const [contactKey, setContactKey] = useState(0)
  const [contactDefaultType, setContactDefaultType] =
    useState<InquiryType>('general')

  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    'السلام عليكم، أرغب في التواصل مع NFAS IMMO للاستفسار عن العقارات.',
  )

  function handleSearchSubmit(next: FilterValues) {
    const params = new URLSearchParams()
    Object.entries(next).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) {
        params.set(k, v.trim())
      }
    })
    const qs = params.toString()
    router.push(qs ? `/properties?${qs}` : '/properties')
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
            <Image
              src="/images/hero-villa.jpg"
              alt="فيلا معاصرة في المغرب"
              fill
              priority
              sizes="100vw"
              referrerPolicy="no-referrer"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-l from-[#0C2D26]/95 via-[#0C2D26]/75 to-[#0C2D26]/35"
            />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pt-20 pb-16 lg:pt-28 lg:pb-24">
            <div className="max-w-2xl space-y-6">
              <p className="text-sm font-semibold text-[#C6A052]">
                بنسليمان · المنصورية · بوزنيقة · الدار البيضاء
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.2] text-balance">
                {settings.hero_title || 'نجد لك المكان المناسب بثقة ووضوح'}
              </h1>
              <p className="text-base sm:text-lg leading-8 text-white/85 max-w-xl">
                {settings.hero_subtitle ||
                  'نواكب الباحثين عن السكن والاستثمار وملاك العقارات في المغرب لاختيار عقارات مختارة للبيع والكراء.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/properties"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#C6A052] px-6 py-3.5 text-sm font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap"
                >
                  <span>اكتشف عقارك</span>
                  <ArrowLeft className="size-4" />
                </Link>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap"
                >
                  <span>تواصل معنا</span>
                </a>
              </div>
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
              <p className="text-xs font-bold text-[#9B7732]">اختيارات مختارة</p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#123D32]">
                عقارات مميزة في المغرب
              </h2>
            </div>
            <Link
              href="/properties"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#123D32] hover:text-[#C6A052] transition-colors whitespace-nowrap"
            >
              <span>عرض جميع العقارات</span>
              <ArrowLeft className="size-4" />
            </Link>
          </div>

          {featuredProperties.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[#E2DDD0] p-12 text-center space-y-3">
              <p className="text-base font-semibold text-[#202923]">
                لا توجد عقارات منشورة حالياً.
              </p>
              <p className="text-sm text-[#58655E]">
                يمكن للمسؤول إضافة ونشر العقارات من لوحة الإدارة.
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
              <div className="lg:col-span-5 relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#E2DDD0] bg-[#ECE8DD]">
                <Image
                  src="/images/about-interior.jpg"
                  alt="تصميم داخلي معماري في المغرب"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-bold text-[#9B7732]">عن الوكالة</p>
                  <h2 className="text-3xl sm:text-4xl font-bold text-[#123D32] text-balance">
                    رؤية عقارية واضحة تضع مصلحة العميل أولاً
                  </h2>
                  <p className="text-base leading-8 text-[#58655E]">
                    في {settings.agency_name || 'NFAS IMMO'} نركز على تقديم وساطة عقارية مهنية تعتمد على دقة المعطيات، احترام وقت العملاء، وتسهيل التواصل المباشر بين المشترين والمكتريين وملاك العقارات في بنسليمان والمناطق الساحلية.
                  </p>
                </div>

                <div className="pt-4 border-t border-[#ECE8DD] grid gap-5 sm:grid-cols-2">
                  {VALUE_PROPS.map((item) => {
                    const Icon = item.icon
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
              <p className="text-xs font-bold text-[#C6A052]">لأصحاب العقارات</p>
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-balance">
                هل تملك عقاراً؟ دعنا نساعدك على بيعه أو كرائه
              </h2>
              <p className="text-sm sm:text-base text-white/80 leading-7">
                أرسل لنا مواصفات عقارك وصوره الأولية وسنتولى معاينته، عرضه بصورة احترافية، والتنسيق مع المهتمين الجادين.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => jumpToOwnerForm('sell')}
                className="rounded-xl bg-[#C6A052] px-6 py-3.5 text-sm font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap"
              >
                عرض عقار للبيع
              </button>
              <button
                type="button"
                onClick={() => jumpToOwnerForm('lease_out')}
                className="rounded-xl border border-white/25 px-6 py-3.5 text-sm font-bold text-white hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                عرض عقار للكراء
              </button>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        {testimonials.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-20">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#9B7732]">آراء العملاء</p>
                <h2 className="text-3xl font-bold text-[#123D32]">
                  تجارب التعامل مع المنصة
                </h2>
              </div>
              {testimonials.some((t) => t.is_placeholder) && (
                <p className="text-xs text-[#58655E]">
                  نماذج توضيحية قابلة للاستبدال بتقييمات العملاء الفعلية
                </p>
              )}
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <article
                  key={t.id}
                  className="rounded-2xl bg-white border border-[#E2DDD0] p-6 flex flex-col justify-between gap-5"
                >
                  <p className="text-sm leading-7 text-[#202923]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                  <div className="pt-4 border-t border-[#ECE8DD] flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#123D32]">{t.name}</p>
                      <p className="text-xs text-[#58655E]">{t.role}</p>
                    </div>
                    {t.is_placeholder && (
                      <span className="text-[11px] text-[#58655E]">
                        نموذج عرض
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
                <p className="text-xs font-bold text-[#9B7732]">تواصل مباشر</p>
                <h2 className="text-3xl font-bold text-[#123D32]">
                  تحدث مع مستشارك العقاري
                </h2>
                <p className="text-sm leading-7 text-[#58655E]">
                  سواء كنت تبحث عن عقار للشراء أو الكراء، أو ترغب في عرض عقارك عبر المنصة، أرسل رسالتك وسنرد عليك في أقرب وقت.
                </p>
              </div>

              <div className="rounded-2xl bg-[#F7F5EF] border border-[#E2DDD0] p-6 space-y-4 text-sm">
                {settings.phone && (
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-3 text-[#202923] hover:text-[#123D32]"
                  >
                    <Phone className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr" className="font-medium">
                      {settings.phone}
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
                  <span className="font-medium">مراسلة مباشرة عبر واتساب</span>
                </a>

                {settings.email && (
                  <a
                    href={`mailto:${settings.email}`}
                    className="flex items-center gap-3 text-[#202923] hover:text-[#123D32]"
                  >
                    <Mail className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr" className="font-medium">
                      {settings.email}
                    </span>
                  </a>
                )}

                {settings.address && (
                  <div className="flex items-start gap-3 text-[#202923]">
                    <MapPin className="size-4 text-[#C6A052] shrink-0 mt-1" />
                    <span>{settings.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <InquiryForm
                key={`${contactDefaultType}-${contactKey}`}
                defaultType={contactDefaultType}
                heading="أرسل طلبك أو استفسارك"
                subtitle="جميع الحقول محمية ومربوطة مباشرة بلوحة متابعة الطلبات."
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
