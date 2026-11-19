import type { Metadata } from 'next'
import { AdminDashboardClient } from '@/components/AdminDashboardClient'
import { getAuthenticatedAdmin, isLocalAdminAuthConfigured } from '@/lib/auth'
import { getDictionary } from '@/lib/i18n'
import { getServerLocale } from '@/lib/i18n-server'
import {
  getAdminDashboardStats,
  getSiteSettings,
  listAllPropertiesAdmin,
  listInquiriesAdmin,
} from '@/lib/repository'
import { getStorageMode, getSupabaseEnv } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getServerLocale()
  const t = getDictionary(locale)
  return {
    title: t.seo.adminTitle,
    robots: {
      index: false,
      follow: false,
    },
  }
}

export default async function AdminPage() {
  const adminUser = await getAuthenticatedAdmin()
  const supabaseEnv = getSupabaseEnv()
  const authConfigured = supabaseEnv.configured || isLocalAdminAuthConfigured()
  const storageMode = getStorageMode()

  if (!adminUser) {
    return (
      <AdminDashboardClient
        initialAuth={{
          authenticated: false,
          authConfigured,
          storageMode,
          adminEmail: '',
          authMode: '',
        }}
      />
    )
  }

  const [properties, stats, inquiries, settings] = await Promise.all([
    listAllPropertiesAdmin(),
    getAdminDashboardStats(),
    listInquiriesAdmin(),
    getSiteSettings(),
  ])

  return (
    <AdminDashboardClient
      initialAuth={{
        authenticated: true,
        authConfigured,
        storageMode,
        adminEmail: adminUser.email,
        authMode: adminUser.mode,
      }}
      initialData={{
        properties,
        stats,
        inquiries,
        settings,
      }}
    />
  )
}
