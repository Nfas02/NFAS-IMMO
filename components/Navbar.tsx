'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Heart, LogIn, LogOut, Menu, MessageCircle, Scale, User, X } from 'lucide-react'
import { buildWhatsappUrl } from '@/lib/morocco'
import { usePlatform } from './PlatformProvider'

const NAV_LINKS = [
  { href: '/#home', label: 'الرئيسية', matchPath: '/' },
  { href: '/properties', label: 'العقارات', matchPath: '/properties' },
  { href: '/#about', label: 'من نحن', matchPath: '' },
  { href: '/#sell', label: 'بع عقارك', matchPath: '' },
  { href: '/#contact', label: 'تواصل معنا', matchPath: '' },
]

export function Navbar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const {
    settings,
    currentUser,
    favoriteIds,
    compareIds,
    setFavoritesOpen,
    setCompareOpen,
    logout,
  } = usePlatform()

  const whatsappHref = buildWhatsappUrl(
    settings.whatsapp || settings.phone,
    'السلام عليكم، أرغب في التواصل مع فريق NFAS IMMO للاستفسار عن العقارات المتاحة.',
  )

  const isAdmin =
    currentUser?.role === 'admin' || currentUser?.role === 'super_admin'

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DDD0] bg-[#123D32]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-2 sm:gap-5 px-3 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="flex items-center gap-2 sm:gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C6A052]"
        >
          <span className="flex size-9 sm:size-10 items-center justify-center rounded-full border border-[#C6A052] text-base sm:text-lg font-bold text-[#C6A052]">
            ن
          </span>
          <span className="text-base sm:text-lg font-bold tracking-wide text-white">
            {settings.agency_name || 'NFAS IMMO'}
          </span>
        </Link>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const isActive =
              link.matchPath &&
              (link.matchPath === '/'
                ? pathname === '/'
                : pathname.startsWith(link.matchPath))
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
          <button
            type="button"
            onClick={() => setFavoritesOpen(true)}
            aria-label={`المفضلة (${favoriteIds.length})`}
            className="relative inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border border-white/15 px-2.5 sm:px-3 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
          >
            <Heart className="size-4" />
            <span className="hidden sm:inline">المفضلة</span>
            {favoriteIds.length > 0 && (
              <span className="font-mono tabular-nums text-[#C6A052]">
                ({favoriteIds.length})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            aria-label={`مقارنة العقارات (${compareIds.length})`}
            className="relative inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border border-white/15 px-2.5 sm:px-3 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
          >
            <Scale className="size-4" />
            <span className="hidden sm:inline">المقارنة</span>
            {compareIds.length > 0 && (
              <span className="font-mono tabular-nums text-[#C6A052]">
                ({compareIds.length})
              </span>
            )}
          </button>

          {currentUser ? (
            <div className="hidden md:inline-flex items-center gap-1.5">
              <Link
                href={isAdmin ? '/admin' : '/properties'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C6A052]/40 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:border-[#C6A052] whitespace-nowrap"
              >
                <User className="size-3.5 text-[#C6A052]" />
                <span className="max-w-24 truncate">
                  {currentUser.fullName}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="تسجيل الخروج"
                className="inline-flex items-center justify-center rounded-lg border border-white/15 p-2 text-white/80 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors"
              >
                <LogOut className="size-3.5" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white/90 hover:border-[#C6A052] hover:text-[#C6A052] transition-colors whitespace-nowrap"
            >
              <LogIn className="size-3.5" />
              <span>دخول</span>
            </Link>
          )}

          <a
            href={whatsappHref}
            target={whatsappHref.startsWith('http') ? '_blank' : undefined}
            rel={whatsappHref.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#C6A052] px-4 py-2 text-xs font-bold text-[#0C2D26] hover:bg-[#d4b064] transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="size-4" />
            <span>واتساب</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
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
            {NAV_LINKS.map((link) => (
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
                        href="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="text-[#C6A052] font-bold"
                      >
                        لوحة الإدارة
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
                    <span>تسجيل الخروج</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/20 px-3 py-2.5 text-xs font-bold text-white hover:border-[#C6A052]"
                  >
                    <LogIn className="size-3.5" />
                    <span>تسجيل الدخول</span>
                  </Link>
                  <Link
                    href="/auth/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center rounded-lg border border-[#C6A052]/60 px-3 py-2.5 text-xs font-bold text-[#C6A052]"
                  >
                    حساب جديد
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
              <span>تواصل عبر واتساب</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  )
}
