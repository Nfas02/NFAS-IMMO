import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { getDictionary, localizePath } from '@/lib/i18n'
import { getServerLocale } from '@/lib/i18n-server'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)
  return {
    title: t.seo.notFoundTitle,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function NotFound() {
  const locale = await getServerLocale()
  const t = getDictionary(locale)

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-2xl px-6 py-24 flex flex-col items-center justify-center text-center space-y-5">
        <p className="text-xs font-bold text-[#9B7732]">{t.legal.notFoundCode}</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#123D32]">
          {t.legal.notFoundTitle}
        </h1>
        <p className="text-sm sm:text-base text-[#58655E] leading-7">
          {t.legal.notFoundBody}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href={localizePath('/properties', locale)}
            className="rounded-xl bg-[#123D32] px-6 py-3 text-sm font-bold text-white hover:bg-[#0C2D26] transition-colors"
          >
            {t.legal.notFoundBrowse}
          </Link>
          <Link
            href={localizePath('/', locale)}
            className="rounded-xl border border-[#E2DDD0] bg-white px-6 py-3 text-sm font-bold text-[#123D32] hover:bg-[#ECE8DD] transition-colors"
          >
            {t.legal.notFoundHome}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
