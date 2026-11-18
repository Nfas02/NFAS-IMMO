import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import {
  canAccessAdmin,
  isAccountActive,
  isAdminRole,
  isPublisherRole,
} from './permissions'
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  getSupabaseEnv,
  isLocalDemoAllowed,
} from './supabase-server'
import type {
  AccountStatus,
  AgentVerificationStatus,
  UserRole,
} from './types'

export const ADMIN_COOKIE_NAME = 'nfas_admin_session'

export class AdminSessionConfigurationError extends Error {
  readonly code = 'ADMIN_SESSION_SECRET_MISSING'

  constructor(
    message = 'ADMIN_SESSION_SECRET is required in production when local admin authentication is configured.',
  ) {
    super(message)
    this.name = 'AdminSessionConfigurationError'
  }
}

let devEphemeralSecret: string | null = null

function isProductionLikeEnvironment(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.NETLIFY === 'true' ||
    process.env.VERCEL === '1'
  )
}

function getSessionSecret(): string {
  const configured = (process.env.ADMIN_SESSION_SECRET || '').trim()
  if (configured) {
    return configured
  }

  if (isProductionLikeEnvironment()) {
    throw new AdminSessionConfigurationError()
  }

  if (!devEphemeralSecret) {
    devEphemeralSecret = crypto.randomBytes(32).toString('hex')
  }
  return devEphemeralSecret
}

export interface AuthenticatedUser {
  id: string
  email: string
  fullName: string
  role: UserRole
  accountStatus: AccountStatus
  phone: string
  whatsapp: string
  emailVerified: boolean
  agentVerificationStatus: AgentVerificationStatus | null
  mode: 'supabase' | 'local-env' | 'dev-preview'
}

export interface AdminSessionUser {
  id: string
  email: string
  fullName: string
  role: 'admin' | 'super_admin'
  mode: 'supabase' | 'local-env' | 'dev-preview'
}

export function isLocalAdminAuthConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)
}

/**
 * Dev-preview admin bypass is STRICTLY restricted to local development without Supabase
 * and NEVER active in production or hosted preview environments (Netlify/Vercel).
 */
export function isDevPreviewMode(): boolean {
  const env = getSupabaseEnv()
  if (env.configured) return false
  if (process.env.NODE_ENV !== 'development') return false
  if (process.env.NETLIFY === 'true' || process.env.VERCEL === '1') return false
  return true
}

export function sanitizeNextRedirect(
  raw: string | null | undefined,
  fallback = '/',
): string {
  if (!raw || typeof raw !== 'string') return fallback
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/')) return fallback
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return fallback
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return fallback
  return trimmed
}

export function buildAuthCookieOptions(maxAgeSeconds = 60 * 60 * 12) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSeconds,
  }
}

function timingSafeEqualsString(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function signLocalAdminToken(email: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12 // 12 hours
  const payload = Buffer.from(
    JSON.stringify({ email, role: 'admin', exp }),
    'utf8',
  ).toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifyLocalAdminToken(token: string): { email: string } | null {
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, sig] = parts

  let secret: string
  try {
    secret = getSessionSecret()
  } catch (error) {
    if (error instanceof AdminSessionConfigurationError) {
      console.error(error.message)
      return null
    }
    throw error
  }

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url')

  if (!timingSafeEqualsString(sig, expectedSig)) return null

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as { email?: string; role?: string; exp?: number }
    if (parsed.role !== 'admin' || !parsed.email || !parsed.exp) return null
    if (Date.now() > parsed.exp) return null
    return { email: parsed.email }
  } catch {
    return null
  }
}

export function verifyLocalAdminCredentials(
  login: string,
  password: string,
): boolean {
  const configuredEmail = process.env.ADMIN_EMAIL || ''
  const configuredPassword = process.env.ADMIN_PASSWORD || ''
  if (!configuredEmail || !configuredPassword) return false

  const normalizedInput = login.trim().toLowerCase()
  const normalizedTarget = configuredEmail.trim().toLowerCase()
  return (
    timingSafeEqualsString(normalizedInput, normalizedTarget) &&
    timingSafeEqualsString(password, configuredPassword)
  )
}

function normalizeUserRole(raw: unknown): UserRole {
  const role = String(raw || '').trim()
  if (
    role === 'client' ||
    role === 'owner' ||
    role === 'agent' ||
    role === 'admin' ||
    role === 'super_admin'
  ) {
    return role
  }
  return 'client'
}

function normalizeAccountStatus(raw: unknown): AccountStatus {
  const status = String(raw || '').trim()
  if (
    status === 'active' ||
    status === 'pending' ||
    status === 'suspended' ||
    status === 'banned'
  ) {
    return status
  }
  return 'active'
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const env = getSupabaseEnv()

  if (env.configured) {
    const supabase = await createSupabaseServerClient()
    if (!supabase) return null

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) return null

    const db = createSupabaseAdminClient() ?? supabase
    const { data: profile, error: profileError } = await db
      .from('profiles')
      .select('full_name, phone, whatsapp, role, account_status')
      .eq('id', user.id)
      .maybeSingle()

    const appRoleRaw = (user.app_metadata as Record<string, unknown> | undefined)
      ?.role
    const resolvedRole = profile
      ? normalizeUserRole(profile.role)
      : profileError
        ? normalizeUserRole(appRoleRaw)
        : 'client'
    const resolvedStatus = profile
      ? normalizeAccountStatus(profile.account_status)
      : 'active'

    let agentVerificationStatus: AgentVerificationStatus | null = null
    if (resolvedRole === 'agent') {
      const { data: agentRow } = await db
        .from('agent_profiles')
        .select('verification_status')
        .eq('user_id', user.id)
        .maybeSingle()
      if (agentRow?.verification_status) {
        agentVerificationStatus =
          agentRow.verification_status as AgentVerificationStatus
      }
    }

    return {
      id: user.id,
      email: user.email || '',
      fullName:
        profile?.full_name ||
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split('@')[0] ||
        'مستخدم',
      role: resolvedRole,
      accountStatus: resolvedStatus,
      phone: profile?.phone || '',
      whatsapp: profile?.whatsapp || '',
      emailVerified: Boolean(user.email_confirmed_at),
      agentVerificationStatus,
      mode: 'supabase',
    }
  }

  // Non-Supabase fallback: only honor signed local-admin cookie if local admin env is configured
  if (isLocalDemoAllowed() && isLocalAdminAuthConfigured()) {
    const cookieStore = await cookies()
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
    if (token) {
      const verified = verifyLocalAdminToken(token)
      if (verified) {
        return {
          id: 'local-admin',
          email: verified.email,
          fullName: 'مسؤول المنصة',
          role: 'admin',
          accountStatus: 'active',
          phone: '',
          whatsapp: '',
          emailVerified: true,
          agentVerificationStatus: null,
          mode: 'local-env',
        }
      }
    }
  }

  return null
}

export async function getAuthenticatedActivePublisher(): Promise<AuthenticatedUser | null> {
  const user = await getAuthenticatedUser()
  if (user && isAccountActive(user.accountStatus) && isPublisherRole(user.role)) {
    return user
  }
  if (isDevPreviewMode()) {
    return {
      id: 'dev-preview-admin',
      email: 'معاينة تطويرية (DEV)',
      fullName: 'معاينة لوحة الإدارة',
      role: 'admin',
      accountStatus: 'active',
      phone: '',
      whatsapp: '',
      emailVerified: true,
      agentVerificationStatus: null,
      mode: 'dev-preview',
    }
  }
  return null
}

export async function getAuthenticatedAdmin(): Promise<AdminSessionUser | null> {
  const env = getSupabaseEnv()

  if (env.configured) {
    const user = await getAuthenticatedUser()
    if (!user) return null
    if (
      !canAccessAdmin({
        id: user.id,
        role: user.role,
        account_status: user.accountStatus,
      })
    ) {
      return null
    }
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName || 'المسؤول',
      role: user.role === 'super_admin' ? 'super_admin' : 'admin',
      mode: 'supabase',
    }
  }

  if (isDevPreviewMode()) {
    return {
      id: 'dev-preview-admin',
      email: 'معاينة تطويرية (DEV)',
      fullName: 'معاينة لوحة الإدارة',
      role: 'admin',
      mode: 'dev-preview',
    }
  }

  if (!isLocalDemoAllowed() && !isLocalAdminAuthConfigured()) {
    return null
  }

  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  if (!token) return null

  const verified = verifyLocalAdminToken(token)
  if (!verified) return null

  return {
    id: 'local-admin',
    email: verified.email,
    fullName: 'مسؤول المنصة',
    role: 'admin',
    mode: 'local-env',
  }
}

export { isAccountActive, isAdminRole, isPublisherRole }
