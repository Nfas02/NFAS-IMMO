'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { AuthCardLayout } from '@/components/auth/AuthCardLayout'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (password !== confirmPassword) {
      setError('كلمتا المرور غير متطابقتين.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = (await res.json()) as { message?: string; error?: string }
      if (!res.ok) {
        setError(data.error || 'تعذر تحديث كلمة المرور.')
        return
      }
      setSuccess(data.message || 'تم تحديث كلمة المرور بنجاح.')
      setTimeout(() => {
        router.push('/auth/login')
      }, 1500)
    } catch {
      setError('حدث خطأ في الاتصال بالخادم. يرجى المحاولة لاحقاً.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardLayout
      title="تعيين كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية جديدة لحسابك في NFAS IMMO (8 أحرف على الأقل تتضمن أحرفاً وأرقاماً)."
      footerLink={{
        text: 'تحتاج رابطاً جديداً؟',
        linkLabel: 'اطلب استعادة كلمة المرور',
        href: '/auth/forgot-password',
      }}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>كلمة المرور الجديدة *</span>
          <input
            type="password"
            required
            minLength={8}
            dir="ltr"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-right text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>

        <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>تأكيد كلمة المرور الجديدة *</span>
          <input
            type="password"
            required
            minLength={8}
            dir="ltr"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-right text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700 leading-5"
          >
            {error}
          </p>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-medium text-emerald-800 leading-5"
          >
            <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D32] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 transition-colors"
        >
          <KeyRound className="size-4 text-[#C6A052]" />
          <span>{loading ? 'جاري التحديث...' : 'حفظ كلمة المرور الجديدة'}</span>
        </button>
      </form>
    </AuthCardLayout>
  )
}
