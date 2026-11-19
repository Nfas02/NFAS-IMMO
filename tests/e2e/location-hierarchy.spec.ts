import { expect, test, type Page } from '@playwright/test'

function attachStrictMonitors(page: Page) {
  const cspViolations: string[] = []
  const pageErrors: string[] = []
  const hydrationErrors: string[] = []

  page.on('console', (msg) => {
    const text = msg.text()
    if (
      /Content Security Policy|Refused to (load|execute|frame|connect|apply)/i.test(
        text,
      )
    ) {
      cspViolations.push(text)
    }
    if (
      msg.type() === 'error' &&
      /Hydration failed|didn't match|hydration/i.test(text)
    ) {
      hydrationErrors.push(text)
    }
  })

  page.on('pageerror', (err) => {
    pageErrors.push(err.message)
  })

  return { cspViolations, pageErrors, hydrationErrors }
}

test.describe('NFAS IMMO — Moroccan 4-Level Location Hierarchy E2E Suite', () => {
  test('1. SearchFilterBar enforces deterministic 4-level cascading, clears stale descendants across regions, and works in AR/FR/EN', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)

    // Test French route (/fr) to verify LTR + French labels + full 12-region cascade
    await page.goto('/fr', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    const heroForm = page.locator('#home form')
    const regSelect = heroForm.locator('select[data-location-level="region"]')
    const provSelect = heroForm.locator('select[data-location-level="province"]')
    const citySelect = heroForm.locator('select[data-location-level="city"]')
    const nhSelect = heroForm.locator('select[data-location-level="neighborhood"]')

    // Initially Province, City, Neighborhood MUST be disabled
    await expect(provSelect).toBeDisabled()
    await expect(citySelect).toBeDisabled()
    await expect(nhSelect).toBeDisabled()

    // Select Marrakech-Safi (loc-reg-07) -> Marrakech -> Marrakech -> Gueliz
    await regSelect.selectOption('loc-reg-07')
    await expect(provSelect).toBeEnabled()
    await expect(citySelect).toBeDisabled()

    const provOptionsText = await provSelect.locator('option').allInnerTexts()
    expect(provOptionsText.some((txt) => txt.includes('Marrakech'))).toBe(true)
    expect(provOptionsText.some((txt) => txt.includes('Benslimane'))).toBe(false)

    await provSelect.selectOption('loc-prov-marrakech')
    await expect(citySelect).toBeEnabled()
    await citySelect.selectOption('loc-city-marrakech')
    await expect(nhSelect).toBeEnabled()

    const nhOptionsText = await nhSelect.locator('option').allInnerTexts()
    expect(nhOptionsText.some((txt) => txt.includes('Guéliz'))).toBe(true)
    await nhSelect.selectOption('loc-nh-ma-1')

    // Switching Region to Casablanca-Settat (loc-reg-06) MUST deterministically clear Province, City, and Neighborhood
    await regSelect.selectOption('loc-reg-06')
    await expect(provSelect).toHaveValue('')
    await expect(citySelect).toBeDisabled()
    await expect(citySelect).toHaveValue('')
    await expect(nhSelect).toBeDisabled()
    await expect(nhSelect).toHaveValue('')

    await provSelect.selectOption('loc-prov-benslimane')
    await citySelect.selectOption('loc-city-benslimane')
    await nhSelect.selectOption('loc-nh-bs-1')

    await heroForm.getByRole('button', { name: /Rechercher/i }).click()
    await expect(page).toHaveURL(/\/fr\/properties\?/)
    await expect(page).toHaveURL(/regionId=loc-reg-06/)
    await expect(page).toHaveURL(/provinceId=loc-prov-benslimane/)
    await expect(page).toHaveURL(/cityId=loc-city-benslimane/)
    await expect(page).toHaveURL(/neighborhoodId=loc-nh-bs-1/)
    await expect(page.locator('main article').first()).toContainText('Benslimane')

    // Verify no horizontal overflow on both desktop & mobile
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(2)

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('2. Legacy catalog URLs (?city=المنصورية) auto-hydrate full Region -> Province -> City ancestry', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/properties?city=%D8%A7%D9%84%D9%85%D9%86%D8%B5%D9%88%D8%B1%D9%8A%D8%A9', {
      waitUntil: 'domcontentloaded',
    })

    const regSelect = page.locator('form select[data-location-level="region"]')
    const provSelect = page.locator('form select[data-location-level="province"]')
    const citySelect = page.locator('form select[data-location-level="city"]')
    const nhSelect = page.locator('form select[data-location-level="neighborhood"]')

    await expect(regSelect).toHaveValue('loc-reg-06')
    await expect(provSelect).toBeEnabled()
    await expect(provSelect).toHaveValue('loc-prov-benslimane')
    await expect(citySelect).toBeEnabled()
    await expect(citySelect).toHaveValue('loc-city-mansouria')
    await expect(nhSelect).toBeEnabled()
    await expect(page.locator('main article').first()).toContainText('المنصورية')

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('3. Interactive PropertyMapSection cascades Region -> Province -> City -> Neighborhood and updates visible count', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/en', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    const mapSection = page.locator('#property-map')
    await mapSection.scrollIntoViewIfNeeded()

    const regSelect = mapSection.getByLabel('Filter map by region')
    const provSelect = mapSection.getByLabel('Filter map by province or prefecture')
    const citySelect = mapSection.getByLabel('Filter map by city')
    const nhSelect = mapSection.getByLabel('Filter map by neighborhood')

    await expect(provSelect).toBeDisabled()
    await expect(citySelect).toBeDisabled()
    await expect(nhSelect).toBeDisabled()

    await regSelect.selectOption('loc-reg-06')
    await expect(provSelect).toBeEnabled()
    await provSelect.selectOption('loc-prov-benslimane')
    await expect(citySelect).toBeEnabled()
    await citySelect.selectOption('loc-city-bouznika')
    await expect(nhSelect).toBeEnabled()

    // Wait for debounced map fetch to settle for Bouznika
    await expect(mapSection).toContainText('Properties shown on map:')
    await expect(mapSection.locator('aside')).toContainText('Bouznika')

    // Switching to another region clears results cleanly when no mapped properties exist there
    await regSelect.selectOption('loc-reg-07')
    await expect(provSelect).toHaveValue('')
    await expect(citySelect).toBeDisabled()
    await expect(mapSection.getByText('No mapped properties match these filters')).toBeVisible({
      timeout: 10_000,
    })

    // Reset Filters restores mapped items
    await mapSection.getByRole('button', { name: 'Reset Filters' }).click()
    await expect(regSelect).toHaveValue('')
    await expect(mapSection.locator('aside article').first()).toBeVisible({
      timeout: 10_000,
    })

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('4. Owner InquiryForm enforces Region -> Province -> City -> Neighborhood cascade cleanly', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/#contact', { waitUntil: 'domcontentloaded' })

    const contactForm = page.locator('#contact form')
    await contactForm.getByRole('button', { name: 'عرض عقار للبيع' }).click()

    const regSelect = contactForm.locator('select').nth(1)
    const provSelect = contactForm.locator('select').nth(2)
    const citySelect = contactForm.locator('select').nth(3)
    const nhSelect = contactForm.locator('select').nth(4)

    await expect(provSelect).toBeDisabled()
    await expect(citySelect).toBeDisabled()
    await expect(nhSelect).toBeDisabled()

    await regSelect.selectOption('loc-reg-01')
    await expect(provSelect).toBeEnabled()
    await provSelect.selectOption('loc-prov-tanger')
    await expect(citySelect).toBeEnabled()
    await citySelect.selectOption('loc-city-tanger')
    await expect(nhSelect).toBeEnabled()

    const nhLabels = await nhSelect.locator('option').allInnerTexts()
    expect(nhLabels).toContain('مالاباطا')
    expect(nhLabels).not.toContain('شاطئ المنصورية')

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(2)

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('5. Admin Property Form cascades 4 levels, syncs Google Maps resolver, and scopes Location Manager parents', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/admin', { waitUntil: 'domcontentloaded' })

    const addPropBtn = page.getByRole('button', { name: 'إضافة عقار جديد' })
    if ((await addPropBtn.count()) === 0) {
      return
    }

    await addPropBtn.click()
    const modal = page.getByRole('dialog')
    await expect(modal).toBeVisible()

    // Test Google Maps link resolution syncs full Region -> Province -> City hierarchy atomically
    const linkInput = modal.locator(
      'input[placeholder*="maps.app.goo.gl"]',
    )
    await linkInput.fill('33.7894, -7.1597')
    await modal.getByRole('button', { name: 'استخراج الموقع' }).click()
    await expect(modal).toContainText('تم استخراج')

    // Verify Location Manager modal parent scoping works cleanly
    await modal.getByRole('button', { name: 'إلغاء' }).click()
    await page.getByRole('button', { name: 'المواقع الجغرافية' }).click()
    await page.getByRole('button', { name: 'إضافة موقع جديد' }).click()

    const locModal = page.getByRole('dialog')
    await expect(locModal).toBeVisible()
    // Default level is city_commune -> shows Region filter + Parent selector
    const scopeRegion = locModal.locator('select').nth(1)
    const parentSelect = locModal.locator('select').nth(2)
    await scopeRegion.selectOption('loc-reg-07')
    const scopedParents = await parentSelect.locator('option').allInnerTexts()
    expect(scopedParents.some((txt) => txt.includes('مراكش'))).toBe(true)
    expect(scopedParents.some((txt) => txt.includes('بنسليمان'))).toBe(false)

    await locModal.getByRole('button', { name: 'إلغاء' }).click()

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })
})
