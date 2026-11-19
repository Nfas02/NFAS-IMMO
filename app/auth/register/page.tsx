'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  User,
  UserPlus,
} from 'lucide-react'
import { AuthCardLayout } from '@/components/auth/AuthCardLayout'
import { usePlatform } from '@/components/PlatformProvider'
import { LOCALE_HEADER_NAME, localizePath } from '@/lib/i18n'
import type { PublicRegistrableRole } from '@/lib/types'

export default function RegisterPage() {
  const router = useRouter()
  const { locale, refreshAuth, t } = usePlatform()

  const roleOptions: Array<{
    value: PublicRegistrableRole
    title: string
    description: string
    icon: typeof User
  }> = [
    {
      value: 'client',
      title: t.auth.roles.client.title,
      description: t.auth.roles.client.description,
      icon: User,
    },
    {
      value: 'owner',
      title: t.auth.roles.owner.title,
      description: t.auth.roles.owner.description,
      icon: Building2,
    },
    {
      value: 'agent',
      title: t.auth.roles.agent.title,
      description: t.auth.roles.agent.description,
      icon: Briefcase,
    },
  ]

  const [role, setRole] = useState<PublicRegistrableRole>('client')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [agencyName, setAgencyName] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (password !== confirmPassword) {
      setError(t.auth.passwordMismatch)
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          [LOCALE_HEADER_NAME]: locale,
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone,
          password,
          role,
          ...(role === 'agent'
            ? {
                agency_name: agencyName,
                license_or_rc_number: licenseNumber,
              }
            : {}),
        }),
      })
      const data = (await res.json()) as {
        registered?: boolean
        requiresEmailConfirmation?: boolean
        message?: string
        error?: string
      }

      if (!res.ok) {
        setError(data.error || t.auth.registerErrorDefault)
        return
      }

      setSuccess(data.message || t.auth.registerSuccessDefault)
      if (!data.requiresEmailConfirmation) {
        await refreshAuth()
        router.push(localizePath('/', locale))
        router.refresh()
      }
    } catch {
      setError(t.common.connectionError)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthCardLayout
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      footerLink={{
        text: t.auth.haveAccountText,
        linkLabel: t.auth.loginBtn,
        href: '/auth/login',
      }}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <div className="space-y-2">
          <span className="block text-xs font-bold text-[#123D32]">
            {t.auth.accountTypeLabel}
          </span>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {roleOptions.map((opt) => {
              const Icon = opt.icon
              const selected = role === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRole(opt.value)}
                  className={`rounded-xl border p-3 text-start transition-colors space-y-1 ${
                    selected
                      ? 'border-[#123D32] bg-[#123D32]/5 ring-1 ring-[#123D32]'
                      : 'border-[#E2DDD0] bg-[#F7F5EF]/50 hover:border-[#C6A052]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#123D32]">
                    <Icon className="size-3.5 text-[#C6A052] shrink-0" />
                    <span>{opt.title}</span>
                  </div>
                  <p className="text-[11px] leading-4 text-[#58655E]">
                    {opt.description}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-[#58655E]">
            <span>{t.auth.fullNameLabel}</span>
            <input
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.auth.fullNamePlaceholder}
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-[#202923] outline-none focus:border-[#123D32]"
            />
          </label>

          <label className="space-y-1.5 text-xs font-medium text-[#58655E]">
            <span>{t.auth.phoneLabel}</span>
            <input
              type="tel"
              dir="ltr"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+212 6 00 00 00 00"
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
            />
          </label>
        </div>

        {role === 'agent' && (
          <div className="rounded-xl bg-[#F7F5EF] border border-[#E2DDD0] p-4 space-y-3">
            <p className="text-xs font-bold text-[#123D32]">
              {t.auth.agencySectionNote}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.auth.agencyNameLabel}</span>
                <input
                  type="text"
                  value={agencyName}
                  onChange={(e) => setAgencyName(e.target.value)}
                  placeholder={t.auth.agencyNamePlaceholder}
                  className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-[#202923] outline-none focus:border-[#123D32]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#58655E]">
                <span>{t.auth.rcLabel}</span>
                <input
                  type="text"
                  dir="ltr"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="RC-000000"
                  className="w-full rounded-xl border border-[#E2DDD0] bg-white px-3 py-2.5 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
                />
              </label>
            </div>
          </div>
        )}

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

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-xs font-medium text-[#58655E]"
            >
              {t.auth.passwordWithHint}
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                dir="ltr"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 pe-10 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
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

          <label className="space-y-1.5 text-xs font-medium text-[#58655E]">
            <span>{t.auth.confirmPasswordLabel}</span>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              dir="ltr"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#E2DDD0] bg-[#F7F5EF]/60 px-4 py-3 text-sm text-start text-[#202923] outline-none focus:border-[#123D32]"
            />
          </label>
        </div>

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
          <UserPlus className="size-4 text-[#C6A052]" />
          <span>{loading ? t.auth.creatingAccount : t.auth.createAccountBtn}</span>
        </button>
      </form>
    </AuthCardLayout>
  )
}
