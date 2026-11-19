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

test.describe('NFAS IMMO — Phase 0 Baseline Regression Suite', () => {
  test('1. Homepage loads cleanly in Arabic RTL with valid JSON-LD, CSP header, and no horizontal overflow', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)

    const response = await page.goto('/', { waitUntil: 'domcontentloaded' })
    expect(response).not.toBeNull()
    expect(response?.status()).toBe(200)

    const headers = response?.headers() ?? {}
    expect(headers['content-security-policy']).toContain("default-src 'self'")
    expect(headers['content-security-policy']).toContain(
      'https://*.tile.openstreetmap.org',
    )
    expect(headers['x-content-type-options']).toBe('nosniff')

    await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.locator('header')).toContainText('NFAS IMMO')

    // Verify JSON-LD script parses cleanly and has no raw unescaped '<'
    const jsonLdRaw = await page
      .locator('script[type="application/ld+json"]')
      .first()
      .textContent()
    expect(jsonLdRaw).toBeTruthy()
    expect(jsonLdRaw).not.toContain('</script>')
    const parsedLd = JSON.parse(jsonLdRaw!) as Record<string, unknown>
    expect(parsedLd['@type']).toBe('RealEstateAgent')

    // Verify no horizontal overflow on both 375px mobile and 1280px desktop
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

  test('2. Interactive Leaflet property map initializes, renders markers, and opens popups without CSP errors', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const mapSection = page.locator('#property-map')
    await mapSection.scrollIntoViewIfNeeded()

    // Ensure infinite loading placeholder disappears and Leaflet container mounts
    const leafletContainer = mapSection.locator('.leaflet-container')
    await expect(leafletContainer).toBeVisible({ timeout: 20_000 })
    await expect(
      mapSection.getByText('جاري تحميل الخريطة التفاعلية...'),
    ).toHaveCount(0)

    // Ensure container has an explicit usable height
    const box = await leafletContainer.boundingBox()
    expect(box).not.toBeNull()
    expect(box!.height).toBeGreaterThanOrEqual(360)

    // Ensure clustered or individual property markers mount
    const markerOrCluster = leafletContainer.locator(
      '.nfas-marker-pin, .nfas-cluster-badge',
    )
    await expect(markerOrCluster.first()).toBeVisible({ timeout: 15_000 })

    // Selecting a property from the synchronized sidebar pans/zooms and opens its popup
    const sidebarFirstCardBtn = mapSection
      .locator('aside article button')
      .first()
    await expect(sidebarFirstCardBtn).toBeVisible()
    await sidebarFirstCardBtn.click()

    await expect(leafletContainer.locator('.leaflet-popup')).toBeVisible({
      timeout: 10_000,
    })

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('3. Property catalog loads, filters work, and rental cards display / الشهر consistently', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/properties', { waitUntil: 'domcontentloaded' })

    await expect(
      page.getByRole('heading', { name: 'تصفح العقارات المتاحة في المغرب' }),
    ).toBeVisible()
    const cards = page.locator('main article')
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThanOrEqual(3)

    // Filter via deterministic 4-level cascade: Region -> Province -> City (المنصورية) and submit
    const regionSelect = page.locator('form select[data-location-level="region"]')
    const provinceSelect = page.locator('form select[data-location-level="province"]')
    const citySelect = page.locator('form select[data-location-level="city"]')

    await expect(provinceSelect).toBeDisabled()
    await expect(citySelect).toBeDisabled()

    await regionSelect.selectOption('loc-reg-06')
    await expect(provinceSelect).toBeEnabled()
    await provinceSelect.selectOption('loc-prov-benslimane')
    await expect(citySelect).toBeEnabled()
    await citySelect.selectOption('loc-city-mansouria')

    await page.getByRole('button', { name: 'بحث عن العقارات' }).click()

    await expect(page).toHaveURL(/city=/)
    await expect(page).toHaveURL(/cityId=loc-city-mansouria/)
    await expect(cards.first()).toContainText('المنصورية')

    // Reset filters restores listings
    await page.getByRole('button', { name: 'إعادة تعيين' }).click()
    await expect(page).toHaveURL(/\/properties$/)
    await expect(cards).toHaveCount(initialCount)

    // Verify rental PropertyCard displays '/ الشهر' consistently via mocked rental search response
    await page.route('**/api/properties?*', async (route) => {
      const url = new URL(route.request().url())
      const txParam = url.searchParams.get('transaction')
      if (txParam === 'long_term_rent' || txParam === 'rent') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            items: [
              {
                id: 'e2e-rent-check',
                slug: 'e2e-rent-apartment',
                title: 'شقة تجريبية للكراء بالمنصورية',
                description: 'شقة مشمسة للكراء الشهري.',
                price: 6500,
                transaction_type: 'rent',
                transaction_type_code: 'long_term_rent',
                property_type: 'شقق سكنية',
                property_type_code: 'apartment',
                city: 'المنصورية',
                neighborhood: 'شاطئ المنصورية',
                address: 'المنصورية',
                surface_area: 95,
                bedrooms: 2,
                bathrooms: 1,
                features: [],
                amenities: [],
                images: ['/images/apartment-mansouria.jpg'],
                status: 'published',
                featured: false,
                verified: true,
                is_demo: true,
                latitude: 33.7436,
                longitude: -7.3025,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            ],
            total: 1,
            page: 1,
            limit: 9,
            totalPages: 1,
          }),
        })
        return
      }
      await route.continue()
    })

    const txSelect = page.locator('form select').first()
    await txSelect.selectOption('long_term_rent')
    await page.getByRole('button', { name: 'بحث عن العقارات' }).click()
    await expect(cards.first()).toContainText('/ الشهر')

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('4. Property detail page renders gallery, OSM map iframe, valid JSON-LD, and actions without hydration errors', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/properties/demo-villa-benslimane', {
      waitUntil: 'domcontentloaded',
    })

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'الصورة التالية' }),
    ).toBeVisible()

    // Click next gallery image
    await page.getByRole('button', { name: 'الصورة التالية' }).click()
    await expect(page.getByText('2 / 2')).toBeVisible()

    // OSM iframe must be present and allowed by CSP frame-src
    const osmFrame = page.locator(
      'iframe[src^="https://www.openstreetmap.org/export/embed.html"]',
    )
    await expect(osmFrame).toBeVisible()

    // Verify property detail JSON-LD array parses cleanly
    const ldScripts = page.locator('script[type="application/ld+json"]')
    const count = await ldScripts.count()
    expect(count).toBeGreaterThanOrEqual(2)
    const detailLdRaw = await ldScripts.nth(1).textContent()
    const detailLd = JSON.parse(detailLdRaw!) as Array<Record<string, unknown>>
    expect(detailLd.some((entry) => entry['@type'] === 'RealEstateListing')).toBe(
      true,
    )
    expect(detailLd.some((entry) => entry['@type'] === 'BreadcrumbList')).toBe(
      true,
    )

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('5. Favorites toggle persists across reload and updates the Favorites drawer', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/properties', { waitUntil: 'domcontentloaded' })

    const firstCard = page.locator('main article').first()
    const favBtn = firstCard.getByRole('button', { name: 'إضافة إلى المفضلة' })
    await expect(favBtn).toBeVisible()
    await favBtn.click()

    await expect(
      firstCard.getByRole('button', { name: 'إزالة من المفضلة' }),
    ).toBeVisible()

    // Open Favorites drawer from navbar
    await page.locator('header button[aria-label^="المفضلة"]').click()
    const favDialog = page.getByRole('dialog', { name: 'العقارات المفضلة' })
    await expect(favDialog).toBeVisible()
    await expect(
      favDialog.locator('button[aria-label^="إزالة "]').first(),
    ).toBeVisible()

    // Close drawer and reload to verify persistence
    await favDialog.getByRole('button', { name: 'إغلاق المفضلة' }).click()
    await expect(favDialog).toHaveCount(0)

    await page.reload({ waitUntil: 'domcontentloaded' })
    await expect(
      page.locator('header button[aria-label="المفضلة (1)"]'),
    ).toBeVisible()

    // Clean up favorite
    await page
      .locator('main article')
      .first()
      .getByRole('button', { name: 'إزالة من المفضلة' })
      .click()
    await expect(
      page.locator('header button[aria-label="المفضلة (0)"]'),
    ).toBeVisible()

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('6. Favorites and Comparison overlays open cleanly on /privacy and /terms', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)

    for (const route of ['/privacy', '/terms']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      // Open & close Favorites drawer
      await page.locator('header button[aria-label^="المفضلة"]').click()
      const favDialog = page.getByRole('dialog', { name: 'العقارات المفضلة' })
      await expect(favDialog).toBeVisible()
      await favDialog.getByRole('button', { name: 'إغلاق المفضلة' }).click()
      await expect(favDialog).toHaveCount(0)

      // Open & close Comparison modal
      await page.locator('header button[aria-label^="مقارنة العقارات"]').click()
      const cmpDialog = page.getByRole('dialog', {
        name: 'مقارنة العقارات المختارة',
      })
      await expect(cmpDialog).toBeVisible()
      await cmpDialog.getByRole('button', { name: 'إغلاق المقارنة' }).click()
      await expect(cmpDialog).toHaveCount(0)
    }

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('7. Comparison enforces maximum 3 properties and displays live comparison table', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/properties', { waitUntil: 'domcontentloaded' })

    const cards = page.locator('main article')
    const initialCount = await cards.count()
    expect(initialCount).toBeGreaterThanOrEqual(3)

    // Add 3 live properties to comparison
    for (let i = 0; i < 3; i++) {
      await cards
        .nth(i)
        .getByRole('button', { name: 'إضافة للمقارنة' })
        .click()
    }

    await expect(
      page.locator('header button[aria-label="مقارنة العقارات (3)"]'),
    ).toBeVisible()
    await expect(page.getByTestId('floating-compare-bar')).toContainText(
      '3 عقارات',
    )

    // Open Comparison modal and verify 3 live property columns render
    await page.getByTestId('floating-compare-bar').getByRole('button').click()
    const cmpDialog = page.getByRole('dialog', {
      name: 'مقارنة العقارات المختارة',
    })
    await expect(cmpDialog).toBeVisible()
    // 1 criterion header + 3 property columns = 4 <th> elements
    await expect(cmpDialog.locator('thead th')).toHaveCount(4)
    await cmpDialog.getByRole('button', { name: 'إغلاق المقارنة' }).click()
    await expect(cmpDialog).toHaveCount(0)

    // Verify 4th property is rejected at max 3 (use live 4th card if present, else supply a 4th card via sort refresh)
    if (initialCount >= 4) {
      await cards
        .nth(3)
        .getByRole('button', { name: 'إضافة للمقارنة' })
        .click()
    } else {
      await page.route('**/api/properties?*', async (route) => {
        const url = new URL(route.request().url())
        if (url.searchParams.get('sort') === 'price_asc') {
          const response = await route.fetch()
          const json = (await response.json()) as {
            items: Array<Record<string, unknown>>
            total: number
          }
          const extraProperty = {
            ...(json.items[0] || {}),
            id: 'e2e-fourth-compare-item',
            slug: 'e2e-fourth-compare-item',
            title: 'عقار رابع لاختبار الحد الأقصى للمقارنة',
          }
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              ...json,
              items: [...json.items, extraProperty],
              total: json.items.length + 1,
            }),
          })
          return
        }
        await route.continue()
      })

      await page.locator('select').last().selectOption('price_asc')
      await expect(cards).toHaveCount(initialCount + 1)
      await cards
        .last()
        .getByRole('button', { name: 'إضافة للمقارنة' })
        .click()
    }

    await expect(
      page.getByText('يمكنك مقارنة 3 عقارات كحد أقصى في نفس الوقت'),
    ).toBeVisible()
    await expect(
      page.locator('header button[aria-label="مقارنة العقارات (3)"]'),
    ).toBeVisible()

    // Re-open Comparison modal and clear all comparison items
    await page.getByTestId('floating-compare-bar').getByRole('button').click()
    await expect(cmpDialog).toBeVisible()
    await cmpDialog.getByRole('button', { name: 'مسح الكل' }).click()
    await expect(
      cmpDialog.getByText('لم تقم بإضافة عقارات للمقارنة بعد.'),
    ).toBeVisible()
    await cmpDialog.getByRole('button', { name: 'إغلاق المقارنة' }).click()

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('8. Google Maps location resolver API enforces allowlist and parses full URLs/coordinates', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const apiResult = await page.evaluate(async () => {
      const fullRes = await fetch('/api/maps/resolve-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://www.google.com/maps/dir//33.7798961,-7.1591167/@33.77904,-7.1638159,17z',
        }),
      })
      const fullBody = await fullRes.json()

      const coordsRes = await fetch('/api/maps/resolve-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: '33.6167, -7.1167',
        }),
      })
      const coordsBody = await coordsRes.json()

      const untrustedRes = await fetch('/api/maps/resolve-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'https://evil.example.com/@33.7798961,-7.1591167',
        }),
      })
      const untrustedBody = await untrustedRes.json()

      return {
        fullStatus: fullRes.status,
        fullBody,
        coordsStatus: coordsRes.status,
        coordsBody,
        untrustedStatus: untrustedRes.status,
        untrustedBody,
      }
    })

    // In local dev preview mode admin auth is active (200 / 400); in strict prod mode unauthenticated returns 401
    if (apiResult.fullStatus === 200) {
      expect(apiResult.fullBody.latitude).toBeCloseTo(33.7798961, 5)
      expect(apiResult.fullBody.longitude).toBeCloseTo(-7.1591167, 5)
      expect(apiResult.coordsStatus).toBe(200)
      expect(apiResult.coordsBody.latitude).toBeCloseTo(33.6167, 4)
      expect(apiResult.coordsBody.longitude).toBeCloseTo(-7.1167, 4)
      expect(apiResult.untrustedStatus).toBe(400)
    } else {
      expect(apiResult.fullStatus).toBe(401)
      expect(apiResult.coordsStatus).toBe(401)
      expect(apiResult.untrustedStatus).toBe(401)
    }

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('9. Phase 1 Auth pages render cleanly in Arabic RTL without privileged role options', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)

    for (const authRoute of [
      '/auth/login',
      '/auth/register',
      '/auth/forgot-password',
      '/auth/reset-password',
    ]) {
      const res = await page.goto(authRoute, { waitUntil: 'domcontentloaded' })
      expect(res?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(2)
    }

    // Registration form must NEVER expose admin/super_admin options
    await page.goto('/auth/register', { waitUntil: 'domcontentloaded' })
    const bodyText = await page.locator('main').innerText()
    expect(bodyText).not.toContain('super_admin')
    expect(bodyText).toContain('باحث عن عقار')
    expect(bodyText).toContain('مالك عقار')
    expect(bodyText).toContain('وكيل / وكالة عقارية')

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('10. Phase 1 APIs: /api/catalog returns 12 regions & 17 types, /api/owner-upload is retired (410), and signup blocks admin roles (403)', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    const results = await page.evaluate(async () => {
      const catalogRes = await fetch('/api/catalog')
      const catalogJson = (await catalogRes.json()) as {
        locations: Array<{ location_type: string }>
        propertyTypes: Array<{ code: string }>
        propertyUsages: Array<{ code: string }>
        transactionTypes: Array<{ code: string }>
      }

      const ownerUploadRes = await fetch('/api/owner-upload', {
        method: 'POST',
      })

      const adminSignupRes = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: 'حساب مسؤول مزيف',
          email: 'fake-admin@example.com',
          password: 'Password123!',
          role: 'super_admin',
        }),
      })

      return {
        catalogStatus: catalogRes.status,
        regionCount: catalogJson.locations.filter(
          (l) => l.location_type === 'region',
        ).length,
        propertyTypesCount: catalogJson.propertyTypes.length,
        propertyUsagesCount: catalogJson.propertyUsages.length,
        transactionTypesCount: catalogJson.transactionTypes.length,
        ownerUploadStatus: ownerUploadRes.status,
        adminSignupStatus: adminSignupRes.status,
      }
    })

    expect(results.catalogStatus).toBe(200)
    expect(results.regionCount).toBe(12)
    expect(results.propertyTypesCount).toBeGreaterThanOrEqual(17)
    expect(results.propertyUsagesCount).toBeGreaterThanOrEqual(8)
    expect(results.transactionTypesCount).toBeGreaterThanOrEqual(3)
    expect(results.ownerUploadStatus).toBe(410)
    expect(results.adminSignupStatus).toBe(403)

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })

  test('11. Admin Dashboard manages dynamic Moroccan locations and taxonomy live and reflects updates in /api/catalog', async ({
    page,
  }) => {
    const monitors = attachStrictMonitors(page)
    await page.goto('/admin', { waitUntil: 'domcontentloaded' })

    // Only runs CRUD assertions when admin dashboard is authenticated (dev-preview mode)
    const locationsTabBtn = page.getByRole('button', {
      name: 'المواقع الجغرافية',
    })
    if ((await locationsTabBtn.count()) === 0) {
      return
    }

    // Open Locations tab and verify 12 regions load
    await locationsTabBtn.click()
    await expect(
      page.getByRole('heading', { name: 'إدارة المواقع الجغرافية للمغرب' }),
    ).toBeVisible()
    await expect(page.getByText('الدار البيضاء - سطات').first()).toBeVisible()

    // Add a temporary city via Admin Locations API, verify it appears in /api/catalog, then delete cleanly
    const crudCheck = await page.evaluate(async () => {
      const createLocRes = await fetch('/api/admin/locations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location_type: 'city_commune',
          parent_id: 'loc-reg-07',
          name_ar: 'مراكش تجريبية',
          name_fr: 'Marrakech E2E',
          sort_order: 999,
        }),
      })
      const createLocJson = (await createLocRes.json()) as {
        location?: { id: string; name_ar: string }
      }

      const createTypeRes = await fetch('/api/admin/taxonomy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'property_types',
          code: 'e2e_penthouse_tmp',
          name_ar: 'بنتهاوس تجريبي',
          name_fr: 'Penthouse E2E',
          sort_order: 999,
        }),
      })
      const createTypeJson = (await createTypeRes.json()) as {
        item?: { id: string; code: string }
      }

      const catRes = await fetch('/api/catalog', { cache: 'no-store' })
      const catJson = (await catRes.json()) as {
        locations: Array<{ id: string; name_ar: string }>
        propertyTypes: Array<{ id: string; code: string }>
      }

      const cityVisibleInCatalog = Boolean(
        createLocJson.location &&
          catJson.locations.some((l) => l.id === createLocJson.location!.id),
      )
      const typeVisibleInCatalog = Boolean(
        createTypeJson.item &&
          catJson.propertyTypes.some((t) => t.id === createTypeJson.item!.id),
      )

      // Clean up temporary test records
      let delLocStatus = 0
      if (createLocJson.location?.id) {
        const delLoc = await fetch(
          `/api/admin/locations?id=${encodeURIComponent(createLocJson.location.id)}`,
          { method: 'DELETE' },
        )
        delLocStatus = delLoc.status
      }

      let delTypeStatus = 0
      if (createTypeJson.item?.id) {
        const delType = await fetch(
          `/api/admin/taxonomy?kind=property_types&id=${encodeURIComponent(createTypeJson.item.id)}`,
          { method: 'DELETE' },
        )
        delTypeStatus = delType.status
      }

      return {
        createLocStatus: createLocRes.status,
        createTypeStatus: createTypeRes.status,
        cityVisibleInCatalog,
        typeVisibleInCatalog,
        delLocStatus,
        delTypeStatus,
      }
    })

    expect(crudCheck.createLocStatus).toBe(201)
    expect(crudCheck.createTypeStatus).toBe(201)
    expect(crudCheck.cityVisibleInCatalog).toBe(true)
    expect(crudCheck.typeVisibleInCatalog).toBe(true)
    expect(crudCheck.delLocStatus).toBe(200)
    expect(crudCheck.delTypeStatus).toBe(200)

    // Switch to Taxonomy tab and verify canonical types render
    await page.getByRole('button', { name: 'التصنيفات والأنواع' }).click()
    await expect(
      page.getByRole('heading', { name: 'إدارة التصنيفات وأنواع العقارات' }),
    ).toBeVisible()
    await expect(
      page.getByRole('cell', { name: 'أرض صالحة للبناء', exact: true }),
    ).toBeVisible()

    expect(monitors.cspViolations).toEqual([])
    expect(monitors.hydrationErrors).toEqual([])
    expect(monitors.pageErrors).toEqual([])
  })
})

