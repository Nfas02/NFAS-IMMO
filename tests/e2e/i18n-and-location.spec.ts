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
    // Exclude the language switcher widget where "العربية" button label intentionally appears
    clone
      .querySelectorAll('[data-testid="language-switcher"], [data-testid="language-switcher-mobile"]')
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
})
