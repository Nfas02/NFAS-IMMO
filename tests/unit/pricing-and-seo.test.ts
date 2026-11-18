import { describe, expect, it } from 'vitest'
import {
  buildPropertyWhatsappMessage,
  formatCompareCountArabic,
  formatMadPrice,
  formatPricePerSqm,
  formatPropertyPrice,
  normalizeWhatsappNumber,
} from '@/lib/morocco'
import { getSiteOrigin, resolveSiteAssetUrl, serializeJsonLd } from '@/lib/site'

describe('lib/morocco — pricing & Arabic formatting', () => {
  it('formats sale prices without monthly suffix and rental prices with / الشهر', () => {
    const salePrice = formatPropertyPrice(2850000, 'sale')
    expect(salePrice).toBe(formatMadPrice(2850000))
    expect(salePrice).not.toContain('/ الشهر')

    const rentPrice = formatPropertyPrice(7500, 'rent')
    expect(rentPrice).toBe(`${formatMadPrice(7500)} / الشهر`)
    expect(rentPrice).toContain('/ الشهر')
  })

  it('formats price per square meter consistently for sale and rent', () => {
    const saleSqm = formatPricePerSqm(1000000, 100, 'sale')
    expect(saleSqm).toContain('د.م. / م²')
    expect(saleSqm).not.toContain('/ الشهر')

    const rentSqm = formatPricePerSqm(6000, 100, 'rent')
    expect(rentSqm).toContain('د.م. / م² / الشهر')

    expect(formatPricePerSqm(0, 100, 'sale')).toBeNull()
    expect(formatPricePerSqm(100000, 0, 'sale')).toBeNull()
  })

  it('includes / الشهر in WhatsApp inquiry messages for rental properties', () => {
    const rentMsg = buildPropertyWhatsappMessage({
      title: 'شقة للكراء بالمنصورية',
      city: 'المنصورية',
      neighborhood: 'شاطئ المنصورية',
      price: 6500,
      transactionType: 'rent',
    })
    expect(rentMsg).toContain('للكراء')
    expect(rentMsg).toContain('/ الشهر')

    const saleMsg = buildPropertyWhatsappMessage({
      title: 'فيلا ببنسليمان',
      city: 'بنسليمان',
      price: 2500000,
      transactionType: 'sale',
    })
    expect(saleMsg).toContain('للبيع')
    expect(saleMsg).not.toContain('/ الشهر')
  })

  it('formats comparison counts and Moroccan WhatsApp numbers cleanly', () => {
    expect(formatCompareCountArabic(1)).toBe('عقار واحد')
    expect(formatCompareCountArabic(2)).toBe('عقارين')
    expect(formatCompareCountArabic(3)).toBe('3 عقارات')
    expect(normalizeWhatsappNumber('06 12 34 56 78')).toBe('212612345678')
    expect(normalizeWhatsappNumber('+212 6 12 34 56 78')).toBe('212612345678')
  })
})

describe('lib/site — JSON-LD escaping & URL normalization', () => {
  it('escapes < and JS line separators so </script> breakout is impossible while remaining valid JSON', () => {
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: 'فيلا </script><script>alert(1)</script>',
      description: 'نص مع\u2028فاصل\u2029خاص',
    }

    const serialized = serializeJsonLd(payload)
    expect(serialized).not.toContain('</script>')
    expect(serialized).not.toContain('<')
    expect(serialized).toContain('\\u003c/script>')
    expect(serialized).toContain('\\u2028')
    expect(serialized).toContain('\\u2029')

    const parsed = JSON.parse(serialized) as typeof payload
    expect(parsed).toEqual(payload)
  })

  it('normalizes trailing slashes and resolves relative asset paths', () => {
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL
    process.env.NEXT_PUBLIC_SITE_URL = 'https://nfasimmo.ma/'
    try {
      expect(getSiteOrigin()).toBe('https://nfasimmo.ma')
      expect(resolveSiteAssetUrl('/images/hero-villa.jpg')).toBe(
        'https://nfasimmo.ma/images/hero-villa.jpg',
      )
      expect(resolveSiteAssetUrl('https://cdn.example.com/photo.jpg')).toBe(
        'https://cdn.example.com/photo.jpg',
      )
    } finally {
      if (prevSiteUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl
      }
    }
  })
})
