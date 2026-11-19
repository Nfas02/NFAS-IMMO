'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { AuthCardLayout } from '@/components/auth/AuthCardLayout'
import { usePlatform } from '@/components/PlatformProvider'
import { LOCALE_HEADER_NAME, localizePath } from '@/lib/i18n'

function LoginFormInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { locale, refreshAuth, showToast, t } = usePlatform()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get('error')
    if (code === 'verification_failed') {
      return t.auth.verificationFailedError
    }
    if (code === 'auth_not_configured') {
      return t.auth.authNotConfiguredError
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
        headers: {
          'Content-Type': 'application/json',
          [LOCALE_HEADER_NAME]: locale,
        },
        body: JSON.stringify({ email, password }),
      })
      const data = (await res.json()) as {
        authenticated?: boolean
        user?: { role?: string }
        error?: string
        message?: string
      }

      if (!res.ok) {
        setError(data.error || t.auth.loginErrorDefault)
        return
      }

      await refreshAuth()
      showToast(data.message || t.auth.loginSuccessDefault)

      const rawNext = searchParams.get('next') || ''
      const safeNext =
        rawNext.startsWith('/') && !rawNext.startsWith('//')
          ? localizePath(rawNext, locale)
          : data.user?.role === 'admin' || data.user?.role === 'super_admin'
            ? localizePath('/admin', locale)
            : localizePath('/', locale)

      router.push(safeNext)
      router.refresh()
    } catch {
      setError(t.common.connectionError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardLayout
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footerLink={{
        text: t.auth.noAccountText,
        linkLabel: t.auth.createAccountLink,
        href: '/auth/register',
      }}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <label className="block space-y-1.5 text-xs font-medium text-[#58655E]">
          <span>{t.auth.emailLabel}</span>
          <input
            type="email"
            required
            dir="ltr"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.auth.emailPlaceholder}
            className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="login-password"
              className="font-medium text-[#58655E]"
            >
              {t.auth.passwordLabel}
            </label>
            <Link
              href={localizePath('/auth/forgot-password', locale)}
              className="font-semibold text-[#123D32] hover:text-[#C6A052] transition-colors"
            >
              {t.auth.forgotPasswordLink}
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
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 pe-11 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={
                showPassword ? t.auth.hidePassword : t.auth.showPassword
              }
              className="absolute end-3 top-1/2 -translate-y-1/2 text-[#58655E] hover:text-[#123D32]"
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
          <span>{loading ? t.auth.loggingIn : t.auth.loginBtn}</span>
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
