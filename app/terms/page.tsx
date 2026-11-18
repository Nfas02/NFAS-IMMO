import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'الشروط والأحكام',
  description: 'الشروط المنظمة لاستخدام منصة NFAS IMMO العقارية والاطلاع على العروض والخدمات.',
  alternates: { canonical: '/terms' },
}

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-10 py-14">
        <article className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-10 space-y-6">
          <h1 className="text-3xl font-bold text-[#123D32]">الشروط والأحكام</h1>
          <p className="text-sm leading-8 text-[#58655E]">
            ينظم هذا المستند شروط استخدام منصة NFAS IMMO والخدمات العقارية المعروضة عليها داخل المملكة المغربية.
          </p>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">1. دقة المعلومات العقارية</h2>
            <p className="text-sm leading-8 text-[#202923]">
              نحرص على مراجعة وتحديث بيانات العقارات المنشورة (المساحة، السعر، والموقع)، كما تُميَّز العروض التجريبية بوضوح عند استخدامها لأغراض العرض التقني فقط.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">2. المعاينة والتعاقد</h2>
            <p className="text-sm leading-8 text-[#202923]">
              لا يُعد عرض العقار على الموقع التزاماً تعاقدياً نهائياً، وتخضع جميع عمليات البيع أو الكراء للمعاينة الفعلية والتحقق القانوني وفق القوانين المغربية الجاري بها العمل.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">3. حقوق الملكية الفكرية</h2>
            <p className="text-sm leading-8 text-[#202923]">
              جميع النصوص والصور والتصاميم الخاصة بعلامة NFAS IMMO محمية ولا يجوز إعادة نشرها تجارياً دون إذن مسبق.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  )
}
