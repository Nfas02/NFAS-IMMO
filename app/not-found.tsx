import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import { Navbar } from '@/components/Navbar'

export const metadata: Metadata = {
  title: 'الصفحة غير موجودة',
  robots: {
    index: false,
    follow: false,
  },
}

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5EF] text-[#202923]">
      <Navbar />
      <main className="flex-1 mx-auto max-w-2xl px-6 py-24 flex flex-col items-center justify-center text-center space-y-5">
        <p className="text-xs font-bold text-[#9B7732]">404</p>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#123D32]">
          الصفحة أو العقار غير موجود
        </h1>
        <p className="text-sm sm:text-base text-[#58655E] leading-7">
          قد يكون هذا العقار غير منشور حالياً أو تم تغيير رابطه. يمكنك العودة لتصفح العقارات المتاحة.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/properties"
            className="rounded-xl bg-[#123D32] px-6 py-3 text-sm font-bold text-white hover:bg-[#0C2D26] transition-colors"
          >
            تصفح العقارات
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[#E2DDD0] bg-white px-6 py-3 text-sm font-bold text-[#123D32] hover:bg-[#ECE8DD] transition-colors"
          >
            العودة إلى الرئيسية
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
