'use client'

import { useState, type FormEvent } from 'react'
import { CheckCircle2, Mail } from 'lucide-react'
import { AuthCardLayout } from '@/components/auth/AuthCardLayout'
import { usePlatform } from '@/components/PlatformProvider'
import { LOCALE_HEADER_NAME } from '@/lib/i18n'

export default function ForgotPasswordPage() {
  const { locale, t } = usePlatform()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [LOCALE_HEADER_NAME]: locale,
        },
        body: JSON.stringify({ email }),
      })
      const data = (await res.json()) as { message?: string; error?: string }
      if (!res.ok) {
        setError(data.error || t.auth.forgotErrorDefault)
      } else {
        setSuccess(data.message || t.auth.forgotSuccessDefault)
      }
    } catch {
      setError(t.common.connectionError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardLayout
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      footerLink={{
        text: t.auth.forgotRememberedText,
        linkLabel: t.auth.backToLoginLink,
        href: '/auth/login',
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
          <Mail className="size-4 text-[#C6A052]" />
          <span>{loading ? t.auth.sendingReset : t.auth.sendResetBtn}</span>
        </button>
      </form>
    </AuthCardLayout>
  )
}
