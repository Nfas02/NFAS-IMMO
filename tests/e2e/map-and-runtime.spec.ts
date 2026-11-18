import { expect, test, type Page } from '@playwright/test'

function attachStrictMonitors(page: Page) {
  const cspViolations: string[] = []
  const pageErrors: string[] = []
  const consoleErrors: string[] = []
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
    if (msg.type() === 'error') {
      if (/Hydration failed|didn't match|hydration/i.test(text)) {
        hydrationErrors.push(text)
      }
      // Ignore transient third-party tile network errors if offline; tile responses are tracked explicitly below
      if (!/tile\.openstreetmap\.org/i.test(text)) {
        consoleErrors.push(text)
      }
    }
  })

  page.on('pageerror', (err) => {
    pageErrors.push(err.message)
  })

  return { cspViolations, pageErrors, consoleErrors, hydrationErrors }
}

test.describe('NFAS IMMO — Phase 2 Browser Map, Clustering & Runtime Verification', () => {
  test('1. Leaflet map loads real OSM tiles, renders markers & clusters on zoom-out, supports filters & resize', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    const osmTileResponses: number[] = []

    page.on('response', (res) => {
      if (/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png/i.test(res.url())) {
        osmTileResponses.push(res.status())
      }
    })

    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const mapSection = page.locator('#property-map')
    await mapSection.scrollIntoViewIfNeeded()

    const leafletContainer = mapSection.locator('.leaflet-container')
    await expect(leafletContainer).toBeVisible({ timeout: 20_000 })

    // Verify usable non-zero dimensions on current viewport (1280x800 desktop or 375x812 mobile)
    const initialBox = await leafletContainer.boundingBox()
    expect(initialBox).not.toBeNull()
    expect(initialBox!.width).toBeGreaterThanOrEqual(280)
    expect(initialBox!.height).toBeGreaterThanOrEqual(360)

    // Verify markers mount and OpenStreetMap tiles load with HTTP 200
    const markers = leafletContainer.locator('.nfas-marker-pin')
    await expect(markers.first()).toBeVisible({ timeout: 15_000 })
    expect(await markers.count()).toBeGreaterThanOrEqual(3)

    await expect
      .poll(
        () => osmTileResponses.filter((s) => s === 200).length,
        { timeout: 15_000 },
      )
      .toBeGreaterThan(0)

    const loadedTileImgs = leafletContainer.locator('img.leaflet-tile-loaded')
    await expect(loadedTileImgs.first()).toBeVisible({ timeout: 10_000 })
    expect(
      mapSection.getByText(
        'تعذر تحميل خريطة الخلفية حالياً، لكن مواقع العقارات التفاعلية متاحة.',
      ),
    ).toHaveCount(0)

    // Zoom out repeatedly using Leaflet zoom-out control so nearby demo properties cluster cleanly
    const zoomOutBtn = leafletContainer.locator('a.leaflet-control-zoom-out')
    await expect(zoomOutBtn).toBeVisible()
    for (let i = 0; i < 6; i++) {
      const disabled = await zoomOutBtn.getAttribute('aria-disabled')
      if (disabled === 'true') break
      await zoomOutBtn.click()
      await page.waitForTimeout(250)
    }

    const clusterBadges = leafletContainer.locator('.nfas-cluster-badge')
    await expect(clusterBadges.first()).toBeVisible({ timeout: 10_000 })

    // Click "إظهار الكل" to fit bounds back to all properties
    const fitAllBtn = mapSection.getByRole('button', {
      name: 'إظهار جميع العقارات على الخريطة',
    })
    await fitAllBtn.click()
    await expect(markers.first()).toBeVisible({ timeout: 10_000 })

    // Filter map by city = بنسليمان and verify synchronized count & markers update
    const cityFilter = mapSection.getByLabel('تصفية الخريطة حسب المدينة')
    await cityFilter.selectOption('بنسليمان')
    await expect(mapSection.locator('aside article')).toHaveCount(1, {
      timeout: 10_000,
    })

    // Reset map filters restores all 3 items
    await mapSection.getByRole('button', { name: 'إعادة تعيين الفلاتر' }).click()
    await expect(mapSection.locator('aside article')).toHaveCount(3, {
      timeout: 10_000,
    })

    // Verify viewport resize keeps Leaflet container valid with zero horizontal overflow
    const currentViewport = page.viewportSize()!
    await page.setViewportSize({
      width: currentViewport.width > 700 ? 900 : 390,
      height: currentViewport.height,
    })
    await page.waitForTimeout(300)
    const resizedBox = await leafletContainer.boundingBox()
    expect(resizedBox).not.toBeNull()
    expect(resizedBox!.width).toBeGreaterThanOrEqual(280)
    expect(resizedBox!.height).toBeGreaterThanOrEqual(360)

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(2)

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
    expect(monitors.consoleErrors).toEqual([])
  })

  test('2. Runtime health & unconfigured Supabase Auth routes return structured 200/503 responses (never 500)', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const apiChecks = await page.evaluate(async () => {
      const healthRes = await fetch('/api/health')
      const healthJson = (await healthRes.json()) as {
        status: string
        storageMode: string
        persistenceReady: boolean
        supabaseConfigured: boolean
      }

      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'Password123!',
        }),
      })

      const forgotRes = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'user@example.com' }),
      })

      return {
        healthStatus: healthRes.status,
        healthJson,
        loginStatus: loginRes.status,
        forgotStatus: forgotRes.status,
      }
    })

    expect(apiChecks.healthStatus).toBe(200)
    expect(apiChecks.healthJson.status).toBe('ok')
    expect(apiChecks.healthJson.persistenceReady).toBe(true)
    if (!apiChecks.healthJson.supabaseConfigured) {
      expect(apiChecks.healthJson.storageMode).toBe('local-demo')
      expect(apiChecks.loginStatus).toBe(503)
      expect(apiChecks.forgotStatus).toBe(503)
    }

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })
})
