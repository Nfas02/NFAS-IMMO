import { createClient } from '@supabase/supabase-js'
import { type NextRequest, NextResponse } from 'next/server'
import { getAuthenticatedAdmin } from '@/lib/auth'
import { getApiRequestLocale } from '@/lib/i18n-server'
import {
  checkRateLimitAsync,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getSupabaseEnv,
} from '@/lib/supabase-server'
import {
  isRequiredEmailValid,
  sanitizeText,
  validateAuthPassword,
} from '@/lib/validation'

export async function POST(request: NextRequest) {
  const locale = getApiRequestLocale(request)
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      {
        error:
          locale === 'fr'
            ? 'Requête refusée.'
            : locale === 'en'
              ? 'Request denied.'
              : 'تم رفض الطلب.',
      },
      { status: 403 },
    )
  }

  const admin = await getAuthenticatedAdmin()
  if (!admin) {
    return NextResponse.json(
      {
        error:
          locale === 'fr'
            ? 'Authentification administrateur requise.'
            : locale === 'en'
              ? 'Admin authentication required.'
              : 'يتطلب تسجيل الدخول كمسؤول.',
      },
      { status: 401 },
    )
  }

  const ip = getClientIp(request)
  const rate = await checkRateLimitAsync(
    `admin-account:${admin.id}:${ip}`,
    10,
    15 * 60 * 1000,
  )
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          locale === 'fr'
            ? 'Trop de tentatives. Veuillez réessayer plus tard.'
            : locale === 'en'
              ? 'Too many attempts. Please try again later.'
              : 'عدد كبير من المحاولات. يرجى المحاولة لاحقاً.',
      },
      { status: 429 },
    )
  }

  if (admin.mode !== 'supabase') {
    return NextResponse.json(
      {
        error:
          locale === 'fr'
            ? 'Dans ce mode local, modifiez ADMIN_EMAIL et ADMIN_PASSWORD dans vos variables d’environnement.'
            : locale === 'en'
              ? 'In this local mode, update ADMIN_EMAIL and ADMIN_PASSWORD in your environment variables.'
              : 'في الوضع المحلي الحالي، يتم تعديل بيانات الدخول عبر متغيرات البيئة ADMIN_EMAIL و ADMIN_PASSWORD (في ملف .env أو إعدادات Netlify).',
      },
      { status: 400 },
    )
  }

  try {
    const body = (await request.json()) as Record<string, unknown>
    const currentPassword =
      typeof body.current_password === 'string' ? body.current_password : ''
    const rawNewEmail = sanitizeText(body.new_email, 160).toLowerCase()
    const newPassword =
      typeof body.new_password === 'string' ? body.new_password : ''
    const confirmPassword =
      typeof body.confirm_password === 'string' ? body.confirm_password : ''

    const currentEmail = admin.email.trim().toLowerCase()
    const wantsEmailChange = Boolean(rawNewEmail && rawNewEmail !== currentEmail)
    const wantsPasswordChange = Boolean(newPassword)

    if (!wantsEmailChange && !wantsPasswordChange) {
      return NextResponse.json(
        {
          error:
            locale === 'fr'
              ? 'Veuillez saisir un nouvel e-mail ou un nouveau mot de passe.'
              : locale === 'en'
                ? 'Please enter a new email address or a new password.'
                : 'يرجى إدخال بريد إلكتروني جديد أو كلمة مرور جديدة.',
        },
        { status: 400 },
      )
    }

    if (!currentPassword) {
      return NextResponse.json(
        {
          error:
            locale === 'fr'
              ? 'Veuillez confirmer votre mot de passe actuel.'
              : locale === 'en'
                ? 'Please confirm your current password.'
                : 'يرجى إدخال كلمة المرور الحالية للتأكيد.',
        },
        { status: 400 },
      )
    }

    if (wantsEmailChange && !isRequiredEmailValid(rawNewEmail)) {
      return NextResponse.json(
        {
          error:
            locale === 'fr'
              ? "Format d'adresse e-mail invalide."
              : locale === 'en'
                ? 'Invalid email address format.'
                : 'صيغة البريد الإلكتروني الجديد غير صحيحة.',
        },
        { status: 400 },
      )
    }

    if (wantsPasswordChange) {
      if (newPassword !== confirmPassword) {
        return NextResponse.json(
          {
            error:
              locale === 'fr'
                ? 'Les nouveaux mots de passe ne correspondent pas.'
                : locale === 'en'
                  ? 'The new passwords do not match.'
                  : 'تأكيد كلمة المرور الجديدة غير مطابق.',
          },
          { status: 400 },
        )
      }
      const pwdErr = validateAuthPassword(newPassword, locale)
      if (pwdErr) {
        return NextResponse.json({ error: pwdErr }, { status: 400 })
      }
    }

    const { url, anonKey } = getSupabaseEnv()
    const verifierClient = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    const { error: verifyError } = await verifierClient.auth.signInWithPassword({
      email: admin.email,
      password: currentPassword,
    })

    if (verifyError) {
      return NextResponse.json(
        {
          error:
            locale === 'fr'
              ? 'Le mot de passe actuel est incorrect.'
              : locale === 'en'
                ? 'Current password is incorrect.'
                : 'كلمة المرور الحالية غير صحيحة.',
        },
        { status: 403 },
      )
    }

    const updatePayload: { email?: string; password?: string; email_confirm?: boolean } = {}
    if (wantsEmailChange) {
      updatePayload.email = rawNewEmail
    }
    if (wantsPasswordChange) {
      updatePayload.password = newPassword
    }

    const supabaseAdmin = createSupabaseAdminClient()
    let updatedEmail = admin.email

    if (supabaseAdmin) {
      const { data, error } = await supabaseAdmin.auth.admin.updateUserById(
        admin.id,
        {
          ...updatePayload,
          ...(wantsEmailChange ? { email_confirm: true } : {}),
        },
      )
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      updatedEmail = data.user?.email || (wantsEmailChange ? rawNewEmail : admin.email)
      if (wantsEmailChange) {
        await supabaseAdmin
          .from('profiles')
          .update({ email: updatedEmail })
          .eq('id', admin.id)
      }
    } else {
      const supabaseServer = await createSupabaseServerClient()
      if (!supabaseServer) {
        return NextResponse.json(
          { error: 'Supabase client unavailable.' },
          { status: 503 },
        )
      }
      const { data, error } = await supabaseServer.auth.updateUser({
        ...(wantsEmailChange ? { email: rawNewEmail } : {}),
        ...(wantsPasswordChange ? { password: newPassword } : {}),
      })
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 })
      }
      const pendingNewEmail =
        (data.user as { new_email?: string | null } | null)?.new_email || ''
      if (wantsEmailChange && pendingNewEmail) {
        return NextResponse.json({
          updated: true,
          email: admin.email,
          emailChanged: false,
          emailPendingConfirmation: true,
          passwordChanged: wantsPasswordChange,
          message:
            locale === 'fr'
              ? 'Un lien de confirmation a été envoyé à la nouvelle adresse e-mail pour valider le changement.'
              : locale === 'en'
                ? 'A confirmation link has been sent to the new email address to complete the change.'
                : 'تم إرسال رابط تأكيد إلى البريد الإلكتروني الجديد لإتمام التغيير.',
        })
      }
      updatedEmail = data.user?.email || (wantsEmailChange ? rawNewEmail : admin.email)
    }

    return NextResponse.json({
      updated: true,
      email: updatedEmail,
      emailChanged: wantsEmailChange,
      emailPendingConfirmation: false,
      passwordChanged: wantsPasswordChange,
      message:
        wantsEmailChange && wantsPasswordChange
          ? locale === 'fr'
            ? 'E-mail et mot de passe mis à jour avec succès.'
            : locale === 'en'
              ? 'Email and password updated successfully.'
              : 'تم تحديث البريد الإلكتروني وكلمة المرور بنجاح.'
          : wantsEmailChange
            ? locale === 'fr'
              ? 'Adresse e-mail mise à jour avec succès.'
              : locale === 'en'
                ? 'Email address updated successfully.'
                : 'تم تحديث البريد الإلكتروني بنجاح.'
            : locale === 'fr'
              ? 'Mot de passe mis à jour avec succès.'
              : locale === 'en'
                ? 'Password updated successfully.'
                : 'تم تحديث كلمة المرور بنجاح.',
    })
  } catch (error) {
    console.error('POST /api/admin/account failed:', error)
    return NextResponse.json(
      {
        error:
          locale === 'fr'
            ? 'Impossible de mettre à jour le compte.'
            : locale === 'en'
              ? 'Unable to update admin account.'
              : 'تعذر تحديث بيانات الحساب حالياً.',
      },
      { status: 500 },
    )
  }
}
