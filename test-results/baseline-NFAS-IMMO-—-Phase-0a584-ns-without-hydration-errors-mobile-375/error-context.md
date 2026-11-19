# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: baseline.spec.ts >> NFAS IMMO — Phase 0 Baseline Regression Suite >> 4. Property detail page renders gallery, OSM map iframe, valid JSON-LD, and actions without hydration errors
- Location: tests/e2e/baseline.spec.ts:206:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('button', { name: 'الصورة التالية' })
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('button', { name: 'الصورة التالية' }) with timeout 15000ms
  - waiting for getByRole('button', { name: 'الصورة التالية' })

```

```yaml
- banner:
  - link "ن NFAS IMMO":
    - /url: /
  - button "المفضلة (0)"
  - button "مقارنة العقارات (0)"
  - button "فتح القائمة"
- main:
  - paragraph: "404"
  - heading "الصفحة أو العقار غير موجود" [level=1]
  - paragraph: قد يكون هذا العقار غير منشور حالياً أو تم تغيير رابطه. يمكنك العودة لتصفح العقارات المتاحة.
  - link "تصفح العقارات":
    - /url: /properties
  - link "العودة إلى الرئيسية":
    - /url: /
- contentinfo:
  - link "ن NFAS IMMO":
    - /url: /
  - paragraph: منصة عقارية مغربية متخصصة في المواكبة المباشرة لشراء، بيع، وكراء العقارات المختارة في بنسليمان، المنصورية، بوزنيقة، والدار البيضاء.
  - heading "روابط المنصة" [level=3]
  - list:
    - listitem:
      - link "الرئيسية":
        - /url: /#home
    - listitem:
      - link "العقارات":
        - /url: /properties
    - listitem:
      - link "من نحن":
        - /url: /#about
    - listitem:
      - link "بع عقارك":
        - /url: /#sell
    - listitem:
      - link "بوابة الحسابات":
        - /url: /auth/login
  - heading "نوع العقار" [level=3]
  - list:
    - listitem:
      - link "شقة":
        - /url: /properties?type=apartment
    - listitem:
      - link "ستوديو":
        - /url: /properties?type=studio
    - listitem:
      - link "دوبلكس":
        - /url: /properties?type=duplex
    - listitem:
      - link "منزل":
        - /url: /properties?type=house
    - listitem:
      - link "فيلا":
        - /url: /properties?type=villa
    - listitem:
      - link "رياض":
        - /url: /properties?type=riad
  - heading "التواصل والمدن المغطاة" [level=3]
  - list:
    - listitem:
      - link "+212 6 00 00 00 00":
        - /url: tel:+212600000000
    - listitem:
      - link "مراسلة مباشرة عبر واتساب":
        - /url: https://wa.me/212600000000?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D9%85%D8%B9%D9%83%D9%85%20%D8%B9%D8%A8%D8%B1%20%D9%85%D9%86%D8%B5%D8%A9%20NFAS%20IMMO%20%D9%84%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA.
    - listitem:
      - link "contact@nfas-immo.ma":
        - /url: mailto:contact@nfas-immo.ma
    - listitem: بنسليمان، المغرب
  - paragraph: © 2026 NFAS IMMO. جميع الحقوق محفوظة.
  - link "سياسة الخصوصية":
    - /url: /privacy
  - link "الشروط والأحكام":
    - /url: /terms
  - link "لوحة الإدارة":
    - /url: /admin
- link "مراسلة واتساب":
  - /url: https://wa.me/212600000000?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D9%85%D8%B9%D9%83%D9%85%20%D8%B9%D8%A8%D8%B1%20%D9%85%D9%86%D8%B5%D8%A9%20NFAS%20IMMO%20%D9%84%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA.
- alert
```

# Test source

```ts
  117 |     expect(monitors.pageErrors).toEqual([])
  118 |   })
  119 | 
  120 |   test('3. Property catalog loads, filters work, and rental cards display / الشهر consistently', async ({
  121 |     page,
  122 |   }) => {
  123 |     const monitors = attachStrictMonitors(page)
  124 |     await page.goto('/properties', { waitUntil: 'domcontentloaded' })
  125 | 
  126 |     await expect(
  127 |       page.getByRole('heading', { name: 'تصفح العقارات المتاحة في المغرب' }),
  128 |     ).toBeVisible()
  129 |     const cards = page.locator('main article')
  130 |     const initialCount = await cards.count()
  131 |     expect(initialCount).toBeGreaterThanOrEqual(3)
  132 | 
  133 |     // Filter by city = المنصورية and submit
  134 |     const citySelect = page.locator('form select').nth(2)
  135 |     await citySelect.selectOption('المنصورية')
  136 |     await page.getByRole('button', { name: 'بحث عن العقارات' }).click()
  137 | 
  138 |     await expect(page).toHaveURL(/city=/)
  139 |     await expect(cards.first()).toContainText('المنصورية')
  140 | 
  141 |     // Reset filters restores listings
  142 |     await page.getByRole('button', { name: 'إعادة تعيين' }).click()
  143 |     await expect(page).toHaveURL(/\/properties$/)
  144 |     await expect(cards).toHaveCount(initialCount)
  145 | 
  146 |     // Verify rental PropertyCard displays '/ الشهر' consistently via mocked rental search response
  147 |     await page.route('**/api/properties?*', async (route) => {
  148 |       const url = new URL(route.request().url())
  149 |       const txParam = url.searchParams.get('transaction')
  150 |       if (txParam === 'long_term_rent' || txParam === 'rent') {
  151 |         await route.fulfill({
  152 |           status: 200,
  153 |           contentType: 'application/json',
  154 |           body: JSON.stringify({
  155 |             items: [
  156 |               {
  157 |                 id: 'e2e-rent-check',
  158 |                 slug: 'e2e-rent-apartment',
  159 |                 title: 'شقة تجريبية للكراء بالمنصورية',
  160 |                 description: 'شقة مشمسة للكراء الشهري.',
  161 |                 price: 6500,
  162 |                 transaction_type: 'rent',
  163 |                 transaction_type_code: 'long_term_rent',
  164 |                 property_type: 'شقق سكنية',
  165 |                 property_type_code: 'apartment',
  166 |                 city: 'المنصورية',
  167 |                 neighborhood: 'شاطئ المنصورية',
  168 |                 address: 'المنصورية',
  169 |                 surface_area: 95,
  170 |                 bedrooms: 2,
  171 |                 bathrooms: 1,
  172 |                 features: [],
  173 |                 amenities: [],
  174 |                 images: ['/images/apartment-mansouria.jpg'],
  175 |                 status: 'published',
  176 |                 featured: false,
  177 |                 verified: true,
  178 |                 is_demo: true,
  179 |                 latitude: 33.7436,
  180 |                 longitude: -7.3025,
  181 |                 created_at: new Date().toISOString(),
  182 |                 updated_at: new Date().toISOString(),
  183 |               },
  184 |             ],
  185 |             total: 1,
  186 |             page: 1,
  187 |             limit: 9,
  188 |             totalPages: 1,
  189 |           }),
  190 |         })
  191 |         return
  192 |       }
  193 |       await route.continue()
  194 |     })
  195 | 
  196 |     const txSelect = page.locator('form select').first()
  197 |     await txSelect.selectOption('long_term_rent')
  198 |     await page.getByRole('button', { name: 'بحث عن العقارات' }).click()
  199 |     await expect(cards.first()).toContainText('/ الشهر')
  200 | 
  201 |     expect(monitors.cspViolations).toEqual([])
  202 |     expect(monitors.hydrationErrors).toEqual([])
  203 |     expect(monitors.pageErrors).toEqual([])
  204 |   })
  205 | 
  206 |   test('4. Property detail page renders gallery, OSM map iframe, valid JSON-LD, and actions without hydration errors', async ({
  207 |     page,
  208 |   }) => {
  209 |     const monitors = attachStrictMonitors(page)
  210 |     await page.goto('/properties/demo-villa-benslimane', {
  211 |       waitUntil: 'domcontentloaded',
  212 |     })
  213 | 
  214 |     await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  215 |     await expect(
  216 |       page.getByRole('button', { name: 'الصورة التالية' }),
> 217 |     ).toBeVisible()
      |       ^ Error: expect(locator).toBeVisible() failed
  218 | 
  219 |     // Click next gallery image
  220 |     await page.getByRole('button', { name: 'الصورة التالية' }).click()
  221 |     await expect(page.getByText('2 / 2')).toBeVisible()
  222 | 
  223 |     // OSM iframe must be present and allowed by CSP frame-src
  224 |     const osmFrame = page.locator(
  225 |       'iframe[src^="https://www.openstreetmap.org/export/embed.html"]',
  226 |     )
  227 |     await expect(osmFrame).toBeVisible()
  228 | 
  229 |     // Verify property detail JSON-LD array parses cleanly
  230 |     const ldScripts = page.locator('script[type="application/ld+json"]')
  231 |     const count = await ldScripts.count()
  232 |     expect(count).toBeGreaterThanOrEqual(2)
  233 |     const detailLdRaw = await ldScripts.nth(1).textContent()
  234 |     const detailLd = JSON.parse(detailLdRaw!) as Array<Record<string, unknown>>
  235 |     expect(detailLd.some((entry) => entry['@type'] === 'RealEstateListing')).toBe(
  236 |       true,
  237 |     )
  238 |     expect(detailLd.some((entry) => entry['@type'] === 'BreadcrumbList')).toBe(
  239 |       true,
  240 |     )
  241 | 
  242 |     expect(monitors.cspViolations).toEqual([])
  243 |     expect(monitors.hydrationErrors).toEqual([])
  244 |     expect(monitors.pageErrors).toEqual([])
  245 |   })
  246 | 
  247 |   test('5. Favorites toggle persists across reload and updates the Favorites drawer', async ({
  248 |     page,
  249 |   }) => {
  250 |     const monitors = attachStrictMonitors(page)
  251 |     await page.goto('/properties', { waitUntil: 'domcontentloaded' })
  252 | 
  253 |     const firstCard = page.locator('main article').first()
  254 |     const favBtn = firstCard.getByRole('button', { name: 'إضافة إلى المفضلة' })
  255 |     await expect(favBtn).toBeVisible()
  256 |     await favBtn.click()
  257 | 
  258 |     await expect(
  259 |       firstCard.getByRole('button', { name: 'إزالة من المفضلة' }),
  260 |     ).toBeVisible()
  261 | 
  262 |     // Open Favorites drawer from navbar
  263 |     await page.locator('header button[aria-label^="المفضلة"]').click()
  264 |     const favDialog = page.getByRole('dialog', { name: 'العقارات المفضلة' })
  265 |     await expect(favDialog).toBeVisible()
  266 |     await expect(
  267 |       favDialog.locator('button[aria-label^="إزالة "]').first(),
  268 |     ).toBeVisible()
  269 | 
  270 |     // Close drawer and reload to verify persistence
  271 |     await favDialog.getByRole('button', { name: 'إغلاق المفضلة' }).click()
  272 |     await expect(favDialog).toHaveCount(0)
  273 | 
  274 |     await page.reload({ waitUntil: 'domcontentloaded' })
  275 |     await expect(
  276 |       page.locator('header button[aria-label="المفضلة (1)"]'),
  277 |     ).toBeVisible()
  278 | 
  279 |     // Clean up favorite
  280 |     await page
  281 |       .locator('main article')
  282 |       .first()
  283 |       .getByRole('button', { name: 'إزالة من المفضلة' })
  284 |       .click()
  285 |     await expect(
  286 |       page.locator('header button[aria-label="المفضلة (0)"]'),
  287 |     ).toBeVisible()
  288 | 
  289 |     expect(monitors.cspViolations).toEqual([])
  290 |     expect(monitors.hydrationErrors).toEqual([])
  291 |     expect(monitors.pageErrors).toEqual([])
  292 |   })
  293 | 
  294 |   test('6. Favorites and Comparison overlays open cleanly on /privacy and /terms', async ({
  295 |     page,
  296 |   }) => {
  297 |     const monitors = attachStrictMonitors(page)
  298 | 
  299 |     for (const route of ['/privacy', '/terms']) {
  300 |       await page.goto(route, { waitUntil: 'domcontentloaded' })
  301 |       await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  302 | 
  303 |       // Open & close Favorites drawer
  304 |       await page.locator('header button[aria-label^="المفضلة"]').click()
  305 |       const favDialog = page.getByRole('dialog', { name: 'العقارات المفضلة' })
  306 |       await expect(favDialog).toBeVisible()
  307 |       await favDialog.getByRole('button', { name: 'إغلاق المفضلة' }).click()
  308 |       await expect(favDialog).toHaveCount(0)
  309 | 
  310 |       // Open & close Comparison modal
  311 |       await page.locator('header button[aria-label^="مقارنة العقارات"]').click()
  312 |       const cmpDialog = page.getByRole('dialog', {
  313 |         name: 'مقارنة العقارات المختارة',
  314 |       })
  315 |       await expect(cmpDialog).toBeVisible()
  316 |       await cmpDialog.getByRole('button', { name: 'إغلاق المقارنة' }).click()
  317 |       await expect(cmpDialog).toHaveCount(0)
```