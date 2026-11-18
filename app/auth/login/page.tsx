'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { AuthCardLayout } from '@/components/auth/AuthCardLayout'
import { usePlatform } from '@/components/PlatformProvider'

function LoginFormInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshAuth, showToast } = usePlatform()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get('error')
    if (code === 'verification_failed') {
      return 'انتهت صلاحية رابط التحقق أو أنه غير صالح. يرجى طلب رابط جديد أو تسجيل الدخول.'
    }
    if (code === 'auth_not_configured') {
      return 'خدمة المصادقة السحابية غير مهيأة بعد في هذه البيئة.'
    }
    return null
  })

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = (await res.json()) as {
        authenticated?: boolean
        user?: { role?: string }
        error?: string
        message?: string
      }

      if (!res.ok) {
        setError(data.error || 'تعذر تسجيل الدخول. يرجى التحقق من البيانات.')
        return
      }

      await refreshAuth()
      showToast(data.message || 'تم تسجيل الدخول بنجاح.')

      const rawNext = searchParams.get('next') || ''
      const safeNext =
        rawNext.startsWith('/') && !rawNext.startsWith('//')
          ? rawNext
          : data.user?.role === 'admin' || data.user?.role === 'super_admin'
            ? '/admin'
            : '/'

      router.push(safeNext)
      router.refresh()
    } catch {
      setError('حدث خطأ في الاتصال بالخادم. يرجى المحاولة لاحقاً.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardLayout
      title="تسجيل الدخول"
      subtitle="ادخل إلى حسابك في NFAS IMMO لإدارة مفضلاتك ومتابعة طلباتك وإعلاناتك العقارية."
      footerLink={{
        text: 'ليس لديك حساب بعد؟',
        linkLabel: 'إنشاء حساب جديد',
        href: '/auth/register',
      }}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>البريد الإلكتروني *</span>
          <input
            type="email"
            required
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-right text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="login-password"
              className="font-medium text-[#58655E]"
            >
              كلمة المرور *
            </label>
            <Link
              href="/auth/forgot-password"
              className="font-semibold text-[#123D32] hover:text-[#C6A052] transition-colors"
            >
              نسيت كلمة المرور؟
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              dir="ltr"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 pl-11 text-sm text-right text-[#202923] outline-none focus:border-[#123D32]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#58655E] hover:text-[#123D32]"
            >
              {showPassword ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700 leading-5"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D32] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#0C2D26] disabled:opacity-60 transition-colors"
        >
          <LogIn className="size-4 text-[#C6A052]" />
          <span>{loading ? 'جاري التحقق...' : 'تسجيل الدخول'}</span>
        </button>
      </form>
    </AuthCardLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F5EF]" />}>
      <LoginFormInner />
    </Suspense>
  )
}
