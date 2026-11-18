import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'سياسة حماية المعطيات الشخصية واستخدام البيانات في منصة NFAS IMMO العقارية.',
  alternates: { canonical: '/privacy' },
}

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-10 py-14">
        <article className="rounded-2xl bg-white border border-[#E2DDD0] p-6 sm:p-10 space-y-6">
          <h1 className="text-3xl font-bold text-[#123D32]">سياسة الخصوصية</h1>
          <p className="text-sm leading-8 text-[#58655E]">
            تلتزم منصة NFAS IMMO باحترام خصوصية زوارها وعملائها وحماية المعطيات الشخصية التي يتم إرسالها عبر نماذج الاستفسار أو عرض العقارات.
          </p>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">1. المعطيات التي نجمعها</h2>
            <p className="text-sm leading-8 text-[#202923]">
              عند إرسال طلب استفسار أو معاينة أو عرض عقار، نجمع الاسم الكامل، رقم الهاتف، البريد الإلكتروني (إن وُجد)، وتفاصيل الرسالة بهدف التواصل معك ومتابعة طلبك العقاري.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">2. حفظ المفضلة والمقارنة</h2>
            <p className="text-sm leading-8 text-[#202923]">
              نستخدم ملفات تعريف ارتباط تقنية (Cookies) وتخزين المتصفح لحفظ قائمة العقارات المفضلة والمقارنة الخاصة بك دون تتبع إعلاني.
            </p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#123D32]">3. حماية المعطيات وعدم مشاركتها</h2>
            <p className="text-sm leading-8 text-[#202923]">
              لا نقوم ببيع أو تأجير معطيات العملاء لأي أطراف ثالثة. تُستخدم بيانات التواصل حصرياً من قبل فريق NFAS IMMO لتنسيق المعاينات والإجابة عن استفساراتك.
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  )
}
