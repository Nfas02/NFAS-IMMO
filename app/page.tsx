import { HomeClient } from '@/components/HomeClient'
import {
  getSiteSettings,
  listMapProperties,
  listPublicProperties,
  listTestimonials,
} from '@/lib/repository'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [propertiesResult, mapResult, settings, testimonials] = await Promise.all([
    listPublicProperties({ limit: 6 }),
    listMapProperties(),
    getSiteSettings(),
    listTestimonials(),
  ])

  return (
    <HomeClient
      featuredProperties={propertiesResult.items}
      initialMapData={mapResult}
      settings={settings}
      testimonials={testimonials}
    />
  )
}

