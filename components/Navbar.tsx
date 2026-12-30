'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Heart, LogIn, LogOut, Menu, MessageCircle, Moon, Scale, Sun, User, X } from 'lucide-react'
import {
  LOCALE_SWITCHER_LABELS,
  SUPPORTED_LOCALES,
  localizePath,
  stripLocalePrefix,
} from '@/lib/i18n'
import { getLocalizedSiteSettings } from '@/lib/i18n-content'
import { buildWhatsappUrl } from '@/lib/morocco'
import { getResolvedLogo } from '@/lib/site-content'
import { usePlatform } from './PlatformProvider'

export function Navbar() {
  const pathname = usePathname() || '/'
  const [mobileOpen, setMobileOpen] = useState(false)
  const {
    locale,
    t,
    setLocale,
    theme,
    toggleTheme,
    settings,
    currentUser,
    favoriteIds,
    compareIds,
    setFavoritesOpen,
    setCompareOpen,
    logout,
  } = usePlatform()

  const themeToggleLabel =
    theme === 'dark'
      ? locale === 'fr'
        ? 'Activer le mode clair'
        : locale === 'en'
          ? 'Switch to light mode'
          : 'تفعيل الوضع الفاتح'
      : locale === 'fr'
        ? 'Activer le mode sombre'
        : locale === 'en'
          ? 'Switch to dark mode'
          : 'تفعيل الوضع الداكن'

  const localizedSettings = getLocalizedSiteSettings(settings, locale)
  const logo = getResolvedLogo(settings)
  const { pathname: normalizedPathname } = stripLocalePrefix(pathname)

  const navLinks = [
    { href: localizePath('/#home', locale), label: t.nav.home, matchPath: '/' },
    {
      href: localizePath('/properties', locale),
      label: t.nav.properties,
      matchPath: '/properties',
    },
    { href: localizePath('/#about', locale), label: t.nav.about, matchPath: '' },
    { href: localizePath('/#sell', locale), label: t.nav.sell, matchPath: '' },
    {
      href: localizePath('/#contact', locale),
      label: t.nav.contact,
      matchPath: '',
    },
  ]

  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    t.overlays.whatsappGreeting,
  )

  const isAdmin =
    currentUser?.role === 'admin' || currentUser?.role === 'super_admin'

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DDD0] bg-[#123D32]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
        <Link
          href={localizePath('/', locale)}
          className="flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C6A052]"
        >
          {logo.url ? (
            <img
              src={logo.url}
              alt={logo.alt}
              referrerPolicy="no-referrer"
              className="h-9 sm:h-10 w-auto max-w-[120px] rounded-md object-contain"
            />
          ) : (
            <span className="flex size-9 sm:size-10 items-center justify-center rounded-full border border-[#C6A052] text-base sm:text-lg font-bold text-[#C6A052]">
              {locale === 'ar' ? 'ن' : 'N'}
            </span>
          )}
          <span className="text-base sm:text-lg font-bold tracking-wide text-white">
            {localizedSettings.agency_name || t.brandName}
          </span>
        </Link>

        <nav
          aria-label={t.nav.languageLabel}
          className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium"
        >
          {navLinks.map((link) => {
            const isActive =
              link.matchPath &&
              (link.matchPath === '/'
                ? normalizedPathname === '/'
                : normalizedPathname.startsWith(link.matchPath))
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap shrink-0 transition-colors underline-offset-8 hover:text-[#C6A052] ${
                  isActive
                    ? 'text-[#C6A052] underline decoration-[#C6A052]'
                    : 'text-white/90'
                }`}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            data-testid="language-switcher"
            role="group"
            aria-label={t.nav.languageLabel}
            className="hidden md:inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 text-[11px] font-semibold"
          >
            {SUPPORTED_LOCALES.map((loc) => {
              const active = locale === loc
              return (
                <button
                  key={loc}
                  type="button"
                  data-testid={`lang-btn-${loc}`}
                  onClick={() => setLocale(loc)}
                  aria-pressed={active}
                  className={`rounded-md px-2 py-1 transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#C6A052] text-[#0C2D26] font-bold'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  {LOCALE_SWITCHER_LABELS[loc]}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            data-testid="theme-toggle"
            onClick={toggleTheme}
            aria-label={themeToggleLabel}
            aria-pressed={theme === 'dark'}
            title={themeToggleLabel}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-white/15 text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="size-4 text-[#C6A052]" />
            ) : (
              <Moon className="size-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            aria-label={`${t.nav.favorites} (${favoriteIds.length})`}
            className="relative inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border border-white/15 px-2.5 sm:px-3 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
          >
            <Heart className="size-4" />
            <span className="hidden xl:inline">{t.nav.favorites}</span>
            {favoriteIds.length > 0 && (
              <span className="font-mono tabular-nums text-[#C6A052]">
                ({favoriteIds.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            aria-label={`${t.nav.compareAria} (${compareIds.length})`}
            className="relative inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border border-white/15 px-2.5 sm:px-3 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
          >
            <Scale className="size-4" />
            <span className="hidden xl:inline">{t.nav.compare}</span>
            {compareIds.length > 0 && (
              <span className="font-mono tabular-nums text-[#C6A052]">
                ({compareIds.length})
              </span>
            )}
          </button>

          {currentUser ? (
            <div className="hidden md:inline-flex items-center gap-1.5">
              <Link
                href={localizePath(isAdmin ? '/admin' : '/properties', locale)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C6A052]/40 bg-white/5 px-2.5 py-2 text-xs font-medium text-white hover:border-[#C6A052] whitespace-nowrap"
              >
                <User className="size-3.5 text-[#C6A052]" />
                <span className="max-w-20 truncate">
                  {currentUser.fullName}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label={t.nav.logout}
                className="inline-flex items-center justify-center rounded-lg border border-white/15 p-2 text-white/80 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href={localizePath('/auth/login', locale)}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-2.5 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
            >
              <LogIn className="size-3.5" />
              <span>{t.nav.login}</span>
            </Link>
          )}

          <a
            href={whatsappHref}
            target={whatsappHref.startsWith('http') ? '_blank' : undefined}
            rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#C6A052] px-3.5 py-2 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="size-4" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.menuClose : t.nav.menuOpen}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex size-9 sm:size-10 items-center justify-center rounded-lg border border-white/15 text-white hover:border-[#C6A052]"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/15 bg-[#0C2D26] px-5 py-5 lg:hidden">
          <nav className="flex flex-col gap-3 text-sm font-medium">
            <div
              data-testid="language-switcher-mobile"
              role="group"
              aria-label={t.nav.languageLabel}
              className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/15 bg-white/5 p-1"
            >
              {SUPPORTED_LOCALES.map((loc) => {
                const active = locale === loc
                return (
                  <button
                    key={loc}
                    type="button"
                    data-testid={`mobile-lang-btn-${loc}`}
                    onClick={() => {
                      setMobileOpen(false)
                      setLocale(loc)
                    }}
                    aria-pressed={active}
                    className={`rounded-lg py-2 text-xs font-bold transition-colors ${
                      active
                        ? 'bg-[#C6A052] text-[#0C2D26]'
                        : 'text-white/85 hover:bg-white/10'
                    }`}
                  >
                    {LOCALE_SWITCHER_LABELS[loc]}
                  </button>
                )
              })}
            </div>

            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-white/90 hover:bg-white/5 hover:text-[#C6A052] transition-colors"
              >
                {link.label}
              </Link>
            ))}

            <div className="pt-2 mt-1 border-t border-white/10 flex flex-col gap-2">
              {currentUser ? (
                <>
                  <div className="flex items-center justify-between px-3 py-2 text-xs text-white/80">
                    <span className="inline-flex items-center gap-2">
                      <User className="size-4 text-[#C6A052]" />
                      <span>{currentUser.fullName}</span>
                    </span>
                    {isAdmin && (
                      <Link
                        href={localizePath('/admin', locale)}
                        onClick={() => setMobileOpen(false)}
                        className="text-[#C6A052] font-bold"
                      >
                        {t.footer.adminPanel}
                      </Link>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      void logout()
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/20 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    <LogOut className="size-4" />
                    <span>{t.nav.logout}</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={localizePath('/auth/login', locale)}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 px-3 py-2.5 text-xs font-bold text-white hover:border-[#C6A052]"
                  >
                    <LogIn className="size-3.5" />
                    <span>{t.nav.login}</span>
                  </Link>
                  <Link
                    href={localizePath('/auth/register', locale)}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#C6A052]/60 px-3 py-2.5 text-xs font-bold text-[#C6A052]"
                  >
                    {t.nav.register}
                  </Link>
                </div>
              )}
            </div>

            <a
              href={whatsappHref}
              target={whatsappHref.startsWith('http') ? '_blank' : undefined}
              rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#C6A052] px-4 py-3 text-sm font-bold text-[#0C2D26]"
            >
              <MessageCircle className="size-4" />
              <span>{t.contact.whatsappDirect}</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  )
}
