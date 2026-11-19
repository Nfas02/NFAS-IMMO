import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { getDictionary, localizePath } from '@/lib/i18n'
import { getServerLocale } from '@/lib/i18n-server'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)
  return {
    title: t.seo.termsTitle,
    description: t.seo.termsDescription,
    alternates: {
      canonical: localizePath('/terms', locale),
      languages: {
        ar: '/terms',
        fr: '/fr/terms',
        en: '/en/terms',
        'x-default': '/terms',
      },
    },
  }
}

export default async function TermsPage() {
  const locale = await getServerLocale()
  const t = getDictionary(locale)

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-10 py-14">
        <article className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-10 space-y-6">
          <h1 className="text-3xl font-bold text-[#123D32]">
            {t.legal.termsTitle}
          </h1>
          <p className="text-sm leading-8 text-[#58655E]">
            {t.legal.termsIntro}
          </p>
          {t.legal.termsSections.map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="text-lg font-bold text-[#123D32]">
                {sec.heading}
              </h2>
              <p className="text-sm leading-8 text-[#202923]">{sec.body}</p>
            </section>
          ))}
        </article>
      </main>
      <Footer />
    </div>
  )
}
