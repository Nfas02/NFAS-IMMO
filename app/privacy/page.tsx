import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'
import { getDictionary, localizePath } from '@/lib/i18n'
import { getServerLocale } from '@/lib/i18n-server'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)
  return {
    title: t.seo.privacyTitle,
    description: t.seo.privacyDescription,
    alternates: {
      canonical: localizePath('/privacy', locale),
      languages: {
        ar: '/privacy',
        fr: '/fr/privacy',
        en: '/en/privacy',
        'x-default': '/privacy',
      },
    },
  }
}

export default async function PrivacyPage() {
  const locale = await getServerLocale()
  const t = getDictionary(locale)

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-10 py-14">
        <article className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-10 space-y-6">
          <h1 className="text-3xl font-bold text-[#123D32]">
            {t.legal.privacyTitle}
          </h1>
          <p className="text-sm leading-8 text-[#58655E]">
            {t.legal.privacyIntro}
          </p>
          {t.legal.privacySections.map((sec) => (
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
