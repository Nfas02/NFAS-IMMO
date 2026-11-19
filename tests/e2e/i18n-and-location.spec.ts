import { expect, test, type Page } from '@playwright/test'

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/

function attachMonitors(page: Page) {
  const pageErrors: string[] = []
  const hydrationErrors: string[] = []

  page.on('console', (msg) => {
    if (
      msg.type() === 'error' &&
      /Hydration failed|didn't match|hydration/i.test(msg.text())
    ) {
      hydrationErrors.push(msg.text())
    }
  })
  page.on('pageerror', (err) => {
    pageErrors.push(err.message)
  })

  return { pageErrors, hydrationErrors }
}

async function assertZeroUnexpectedArabicOutsideSwitcher(page: Page) {
  const unexpectedArabic = await page.evaluate(() => {
    const clone = document.body.cloneNode(true) as HTMLElement
    // Exclude non-rendered tags (Next.js RSC flight scripts) and language switcher buttons
    clone
      .querySelectorAll(
        'script, style, noscript, template, [data-testid="language-switcher"], [data-testid="language-switcher-mobile"]',
      )
      .forEach((el) => el.remove())
    const text = clone.innerText || ''
    const lines = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /[\u0600-\u06FF]/.test(l))
    return lines
  })
  expect(unexpectedArabic).toEqual([])
}

test.describe('NFAS IMMO — Multilingual (AR / FR / EN) & Layout Verification', () => {
  test('1. Language switcher switches between AR (RTL), FR (LTR), and EN (LTR) and persists NEXT_LOCALE across reload', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    // Arabic default on /
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    // Switch to French via navbar language switcher (or mobile if viewport is 375px)
    const desktopFr = page.getByTestId('lang-btn-fr')
    if (await desktopFr.isVisible()) {
      await desktopFr.click()
    } else {
      await page.getByRole('button', { name: 'فتح القائمة' }).click()
      await page.getByTestId('mobile-lang-btn-fr').click()
    }

    await expect(page).toHaveURL(/\/fr(?:\/|$)/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(page.getByRole('heading', { level: 1 })).not.toHaveText(
      ARABIC_CHAR_REGEX,
    )

    // Reload preserves /fr and NEXT_LOCALE=fr cookie
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    const cookies = await page.context().cookies()
    const localeCookie = cookies.find((c) => c.name === 'NEXT_LOCALE')
    expect(localeCookie?.value).toBe('fr')

    // Switch to English
    const desktopEn = page.getByTestId('lang-btn-en')
    if (await desktopEn.isVisible()) {
      await desktopEn.click()
    } else {
      await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
      await page.getByTestId('mobile-lang-btn-en').click()
    }

    await expect(page).toHaveURL(/\/en(?:\/|$)/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('2. FR and EN public routes have zero accidental Arabic characters and zero horizontal overflow', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    const routes = [
      '/fr',
      '/en',
      '/fr/properties',
      '/en/properties',
      '/fr/properties/demo-villa-benslimane',
      '/en/properties/demo-villa-benslimane',
      '/fr/privacy',
      '/en/terms',
      '/fr/auth/login',
      '/en/auth/register',
    ]

    for (const route of routes) {
      const expectedLocale = route.startsWith('/fr') ? 'fr' : 'en'
      const res = await page.goto(route, { waitUntil: 'domcontentloaded' })
      expect(res?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', expectedLocale)
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

      await assertZeroUnexpectedArabicOutsideSwitcher(page)

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(2)
    }

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('3. Localized /fr/properties filtering and /en Leaflet map popups render cleanly without Arabic leaks', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    // Catalog filter on /fr/properties
    await page.goto('/fr/properties', { waitUntil: 'domcontentloaded' })
    await expect(
      page.getByRole('heading', {
        name: 'Parcourir les biens disponibles au Maroc',
      }),
    ).toBeVisible()
    const cards = page.locator('main article')
    await expect(cards.first()).toBeVisible()
    await expect(cards.first()).not.toContainText(ARABIC_CHAR_REGEX)

    // Interactive map popup on /en
    await page.goto('/en', { waitUntil: 'domcontentloaded' })
    const mapSection = page.locator('#property-map')
    await mapSection.scrollIntoViewIfNeeded()
    const leafletContainer = mapSection.locator('.leaflet-container')
    await expect(leafletContainer).toBeVisible({ timeout: 20_000 })

    const sidebarFirstCardBtn = mapSection
      .locator('aside article button')
      .first()
    await expect(sidebarFirstCardBtn).toBeVisible({ timeout: 15_000 })
    await sidebarFirstCardBtn.click()

    const popup = leafletContainer.locator('.leaflet-popup')
    await expect(popup).toBeVisible({ timeout: 10_000 })
    await expect(popup).toContainText('View Property Details')
    await expect(popup).not.toContainText(ARABIC_CHAR_REGEX)

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('4. Language switching round-trips EN -> AR and /ar/... rewrites work cleanly across pages', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    // Direct /ar/properties rewrite preserves Arabic RTL
    const arRes = await page.goto('/ar/properties', { waitUntil: 'domcontentloaded' })
    expect(arRes?.status()).toBe(200)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    // Start in English on property details, navigate to /en/properties, then switch back to AR
    await page.goto('/en/properties/demo-villa-benslimane', {
      waitUntil: 'domcontentloaded',
    })
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')

    const desktopAr = page.getByTestId('lang-btn-ar')
    if (await desktopAr.isVisible()) {
      await desktopAr.click()
    } else {
      await page.getByRole('button', { name: 'Open menu' }).click()
      await page.getByTestId('mobile-lang-btn-ar').click()
    }

    await expect(page).toHaveURL(/\/properties\/demo-villa-benslimane$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('5. 4-level cascading location filter clears stale children and filters localized catalog', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    await page.goto('/fr/properties', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')

    const regionSelect = page.getByLabel(/^Région/)
    const provinceSelect = page.getByLabel(/^Province \/ Préfecture/)
    const citySelect = page.getByLabel(/^Ville/)
    const neighborhoodSelect = page.getByLabel(/^Quartier/)

    // Select Casablanca-Settat -> Province of Benslimane -> Bouznika -> Bouznika Bay
    await regionSelect.selectOption('loc-reg-06')
    await provinceSelect.selectOption('loc-prov-benslimane')
    await expect(citySelect.locator('option[value="بوزنيقة"]')).toHaveCount(1)
    await expect(citySelect.locator('option[value="الرباط"]')).toHaveCount(0)

    await citySelect.selectOption('بوزنيقة')
    await expect(neighborhoodSelect.locator('option[value="بوزنيقة باي"]')).toHaveCount(1)
    await neighborhoodSelect.selectOption('بوزنيقة باي')
    expect(await neighborhoodSelect.inputValue()).toBe('بوزنيقة باي')

    // Changing region to Rabat-Sale-Kenitra must clear province, city, and neighborhood
    await regionSelect.selectOption('loc-reg-04')
    expect(await provinceSelect.inputValue()).toBe('')
    expect(await citySelect.inputValue()).toBe('')
    expect(await neighborhoodSelect.inputValue()).toBe('')
    await expect(citySelect.locator('option[value="الرباط"]')).toHaveCount(1)
    await expect(citySelect.locator('option[value="بنسليمان"]')).toHaveCount(0)

    // Submit search in Rabat and verify localized empty/results or URL preserves regionId
    await citySelect.selectOption('الرباط')
    await page.getByRole('button', { name: 'Rechercher des biens immobiliers' }).click()
    await expect(page).toHaveURL(/\/fr\/properties\?.*regionId=loc-reg-04/)

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('6. Admin dashboard switches AR/FR/EN cleanly and synchronizes 4-level location + Google Maps resolver', async ({
    page,
  }) => {
    const monitors = attachMonitors(page)

    await page.goto('/fr/admin', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await assertZeroUnexpectedArabicOutsideSwitcher(page)

    // Only run dashboard form checks if dev-preview dashboard is active
    const addBtn = page.getByRole('button', { name: 'Ajouter un nouveau bien' })
    if ((await addBtn.count()) > 0) {
      await addBtn.click()
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()

      // Switch to Rabat region first, then resolve a Bouznika Google Maps link — stale Rabat region/province must be replaced
      const regionSelect = dialog.getByLabel('Région')
      await regionSelect.selectOption('loc-reg-04')
      expect(await regionSelect.inputValue()).toBe('loc-reg-04')

      const mapsInput = dialog.locator('input[placeholder*="maps.app.goo.gl"]')
      await mapsInput.fill(
        'https://www.google.com/maps/dir//33.7798961,-7.1591167/@33.77904,-7.1638159,17z',
      )
      await dialog.getByRole('button', { name: 'Extraire la position' }).click()

      await expect(dialog.getByLabel('Région')).toHaveValue('loc-reg-06', {
        timeout: 10_000,
      })
      await expect(dialog.getByLabel('Province / Préfecture')).toHaveValue(
        'loc-prov-benslimane',
      )
      await expect(dialog.getByLabel('Ville / Commune *')).toHaveValue(
        'loc-city-bouznika',
      )

      await dialog.getByRole('button', { name: 'Annuler' }).click()
      await expect(dialog).toHaveCount(0)

      // Switch admin to English and verify zero Arabic characters leak
      await page.getByTestId('lang-btn-en').click()
      await expect(page).toHaveURL(/\/en\/admin/)
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
      await assertZeroUnexpectedArabicOutsideSwitcher(page)
    }

    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })
})

