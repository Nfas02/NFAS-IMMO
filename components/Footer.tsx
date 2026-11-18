'use client'

import Link from 'next/link'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { buildWhatsappUrl } from '@/lib/morocco'
import { usePlatform } from './PlatformProvider'

export function Footer() {
  const { settings, catalog } = usePlatform()
  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    'السلام عليكم، أرغب في الاستفسار حول خدمات NFAS IMMO العقارية.',
  )
  const footerPropertyTypes = catalog.propertyTypes.slice(0, 6)

  return (
    <footer className="bg-[#0C2D26] text-white border-t border-[#C6A052]/25">
      <div className="mx-auto max-w-7xl px-5 py-16 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full border border-[#C6A052] text-lg font-bold text-[#C6A052]">
                ن
              </span>
              <span className="text-xl font-bold tracking-wide text-white">
                {settings.agency_name || 'NFAS IMMO'}
              </span>
            </Link>
            <p className="text-sm leading-7 text-white/75">
              منصة عقارية مغربية متخصصة في مواكبة المشترين، المكتريين، وملاك العقارات في بنسليمان والمناطق الساحلية المجاورة بوضوح ومصداقية.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#C6A052] mb-4">روابط سريعة</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link href="/#home" className="hover:text-[#C6A052] transition-colors">
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link href="/properties" className="hover:text-[#C6A052] transition-colors">
                  تصفح العقارات
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-[#C6A052] transition-colors">
                  من نحن
                </Link>
              </li>
              <li>
                <Link href="/#sell" className="hover:text-[#C6A052] transition-colors">
                  بع أو أكرِ عقارك
                </Link>
              </li>
              <li>
                <Link href="/auth/login" className="hover:text-[#C6A052] transition-colors">
                  بوابة الحسابات
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#C6A052] mb-4">فئات العقارات</h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              {footerPropertyTypes.map((type) => (
                <li key={type.id}>
                  <Link
                    href={`/properties?type=${encodeURIComponent(type.code)}`}
                    className="hover:text-[#C6A052] transition-colors"
                  >
                    {type.name_ar}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#C6A052] mb-4">معلومات التواصل</h3>
            <ul className="space-y-3 text-sm text-white/80">
              {settings.phone && (
                <li>
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-2 hover:text-[#C6A052] transition-colors"
                  >
                    <Phone className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr">{settings.phone}</span>
                  </a>
                </li>
              )}
              <li>
                <a
                  href={whatsappHref}
                  target={whatsappHref.startsWith('http') ? '_blank' : undefined}
                  rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-2 hover:text-[#C6A052] transition-colors"
                >
                  <MessageCircle className="size-4 text-[#C6A052] shrink-0" />
                  <span>التواصل المباشر عبر واتساب</span>
                </a>
              </li>
              {settings.email && (
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    className="inline-flex items-center gap-2 hover:text-[#C6A052] transition-colors"
                  >
                    <Mail className="size-4 text-[#C6A052] shrink-0" />
                    <span dir="ltr">{settings.email}</span>
                  </a>
                </li>
              )}
              {settings.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="size-4 text-[#C6A052] shrink-0 mt-1" />
                  <span>{settings.address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()} {settings.agency_name || 'NFAS IMMO'}. جميع الحقوق محفوظة.
          </p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-[#C6A052] transition-colors">
              سياسة الخصوصية
            </Link>
            <Link href="/terms" className="hover:text-[#C6A052] transition-colors">
              الشروط والأحكام
            </Link>
            <Link href="/admin" className="hover:text-[#C6A052] transition-colors">
              بوابة الإدارة
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
