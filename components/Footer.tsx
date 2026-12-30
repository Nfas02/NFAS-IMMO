'use client'

import Link from 'next/link'
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import { localizePath } from '@/lib/i18n'
import {
  getLocalizedSiteSettings,
} from '@/lib/i18n-content'
import { buildWhatsappUrl } from '@/lib/morocco'
import {
  getFooterLinkHref,
  getFooterLinkLabel,
  getResolvedFooterPropertyLinks,
  getResolvedLogo,
  getTextOverride,
} from '@/lib/site-content'
import { usePlatform } from './PlatformProvider'

export function Footer() {
  const { locale, t, settings } = usePlatform()
  const localizedSettings = getLocalizedSiteSettings(settings, locale)
  const logo = getResolvedLogo(settings)
  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    t.overlays.whatsappGreeting,
  )
  const footerPropertyLinks = getResolvedFooterPropertyLinks(settings)
  const footerDescription = getTextOverride(
    settings,
    locale,
    'footer_description',
    t.footer.defaultDescription,
  )
  const footerPropertyHeading = getTextOverride(
    settings,
    locale,
    'footer_property_heading',
    t.search.typeLabel,
  )

  return (
    <footer className="bg-[#0C2D26] text-white border-t border-[#C6A052]/25">
      <div className="mx-auto max-w-7xl px-5 py-16 lg:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link
              href={localizePath('/', locale)}
              className="inline-flex items-center gap-3"
            >
              {logo.url ? (
                <img
                  src={logo.url}
                  alt={logo.alt}
                  referrerPolicy="no-referrer"
                  className="h-10 w-auto max-w-[140px] rounded-md object-contain"
                />
              ) : (
                <span className="flex size-10 items-center justify-center rounded-full border border-[#C6A052] text-lg font-bold text-[#C6A052]">
                  {locale === 'ar' ? 'ن' : 'N'}
                </span>
              )}
              <span className="text-xl font-bold tracking-wide text-white">
                {localizedSettings.agency_name || t.brandName}
              </span>
            </Link>
            <p className="text-sm leading-7 text-white/75">
              {footerDescription}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-[#C6A052] mb-4">
              {t.footer.linksHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link
                  href={localizePath('/#home', locale)}
                  className="hover:text-[#C6A052] transition-colors"
                >
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link
                  href={localizePath('/properties', locale)}
                  className="hover:text-[#C6A052] transition-colors"
                >
                  {t.nav.properties}
                </Link>
              </li>
              <li>
                <Link
                  href={localizePath('/#about', locale)}
                  className="hover:text-[#C6A052] transition-colors"
                >
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link
                  href={localizePath('/#sell', locale)}
                  className="hover:text-[#C6A052] transition-colors"
                >
                  {t.nav.sell}
                </Link>
              </li>
              <li>
                <Link
                  href={localizePath('/auth/login', locale)}
                  className="hover:text-[#C6A052] transition-colors"
                >
                  {t.nav.accountPortal}
                </Link>
              </li>
            </ul>
          </div>

          {footerPropertyLinks.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-[#C6A052] mb-4">
                {footerPropertyHeading}
              </h3>
              <ul className="space-y-2.5 text-sm text-white/80">
                {footerPropertyLinks.map((link) => {
                  const href = getFooterLinkHref(link)
                  const isExternal = /^https?:\/\//i.test(href)
                  const label = getFooterLinkLabel(link, locale)
                  return (
                    <li key={link.id}>
                      {isExternal ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#C6A052] transition-colors"
                        >
                          {label}
                        </a>
                      ) : (
                        <Link
                          href={localizePath(href, locale)}
                          className="hover:text-[#C6A052] transition-colors"
                        >
                          {label}
                        </Link>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-[#C6A052] mb-4">
              {t.footer.contactHeading}
            </h3>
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
                  rel={
                    whatsappHref.startsWith('http')
                      ? 'noopener noreferrer'
                      : undefined
                  }
                  className="inline-flex items-center gap-2 hover:text-[#C6A052] transition-colors"
                >
                  <MessageCircle className="size-4 text-[#C6A052] shrink-0" />
                  <span>{t.contact.whatsappDirect}</span>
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
              {localizedSettings.address && (
                <li className="flex items-start gap-2">
                  <MapPin className="size-4 text-[#C6A052] shrink-0 mt-1" />
                  <span>{localizedSettings.address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>
            © {new Date().getFullYear()}{' '}
            {localizedSettings.agency_name || t.brandName}.{' '}
            {t.footer.copyrightPrefix}.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href={localizePath('/privacy', locale)}
              className="hover:text-[#C6A052] transition-colors"
            >
              {t.footer.privacy}
            </Link>
            <Link
              href={localizePath('/terms', locale)}
              className="hover:text-[#C6A052] transition-colors"
            >
              {t.footer.terms}
            </Link>
            <Link
              href={localizePath('/admin', locale)}
              className="hover:text-[#C6A052] transition-colors"
            >
              {t.footer.adminPanel}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
