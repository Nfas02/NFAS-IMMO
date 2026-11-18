'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { usePlatform } from '@/components/PlatformProvider'

interface AuthCardLayoutProps {
  badge?: string
  title: string
  subtitle: string
  children: ReactNode
  footerLink?: {
    text: string
    linkLabel: string
    href: string
  }
}

export function AuthCardLayout({
  badge = 'بوابة الحسابات — NFAS IMMO',
  title,
  subtitle,
  children,
  footerLink,
}: AuthCardLayoutProps) {
  const { authConfigured } = usePlatform()

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-xl px-4 sm:px-6 py-12 sm:py-16">
        <div className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-9 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#123D32] text-[#C6A052] border border-[#C6A052]/40">
              <ShieldCheck className="size-6" />
            </div>
            <p className="text-xs font-bold text-[#9B7732]">{badge}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#123D32]">
              {title}
            </h1>
            <p className="text-sm text-[#58655E] leading-6">{subtitle}</p>
          </div>

          {!authConfigured && (
            <div
              role="note"
              className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs leading-6 text-amber-900"
            >
              <Info className="size-4 shrink-0 mt-0.5 text-amber-700" />
              <p>
                <strong>الوضع المحلي التجريبي (local-demo):</strong> لم يتم ربط
                مشروع Supabase بعد في إعدادات البيئة. عند إضافة مفاتيح Supabase
                في ملف البيئة، ستعمل جميع عمليات التسجيل وتسجيل الدخول واستعادة
                كلمة المرور وتأكيد البريد الإلكتروني تلقائياً.
              </p>
            </div>
          )}

          {children}

          {footerLink && (
            <p className="pt-4 border-t border-[#ECE8DD] text-center text-xs text-[#58655E]">
              {footerLink.text}{' '}
              <Link
                href={footerLink.href}
                className="font-bold text-[#123D32] hover:text-[#C6A052] underline underline-offset-4 transition-colors"
              >
                {footerLink.linkLabel}
              </Link>
            </p>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
