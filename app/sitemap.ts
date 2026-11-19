import type { MetadataRoute } from 'next'
import { SUPPORTED_LOCALES, localizePath } from '@/lib/i18n'
import { listPublicProperties } from '@/lib/repository'
import { getSiteOrigin } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteOrigin()
  const now = new Date()

  const staticPaths: Array<{
    path: string
    changeFrequency: 'daily' | 'monthly'
    priority: number
  }> = [
    { path: '/', changeFrequency: 'daily', priority: 1 },
    { path: '/properties', changeFrequency: 'daily', priority: 0.9 },
    { path: '/privacy', changeFrequency: 'monthly', priority: 0.3 },
    { path: '/terms', changeFrequency: 'monthly', priority: 0.3 },
  ]

  const staticRoutes: MetadataRoute.Sitemap = SUPPORTED_LOCALES.flatMap(
    (locale) =>
      staticPaths.map((entry) => ({
        url: `${baseUrl}${localizePath(entry.path, locale)}`,
        lastModified: now,
        changeFrequency: entry.changeFrequency,
        priority: locale === 'ar' ? entry.priority : Math.max(0.2, entry.priority - 0.1),
      })),
  )

  try {
    const { items } = await listPublicProperties({ limit: 48 })
    const propertyRoutes: MetadataRoute.Sitemap = SUPPORTED_LOCALES.flatMap(
      (locale) =>
        items.map((prop) => ({
          url: `${baseUrl}${localizePath(`/properties/${prop.slug}`, locale)}`,
          lastModified: new Date(prop.updated_at),
          changeFrequency: 'weekly' as const,
          priority: locale === 'ar' ? 0.8 : 0.7,
        })),
    )
    return [...staticRoutes, ...propertyRoutes]
  } catch {
    return staticRoutes
  }
}
