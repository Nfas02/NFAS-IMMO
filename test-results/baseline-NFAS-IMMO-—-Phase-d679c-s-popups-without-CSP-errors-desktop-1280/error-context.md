# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: baseline.spec.ts >> NFAS IMMO — Phase 0 Baseline Regression Suite >> 2. Interactive Leaflet property map initializes, renders markers, and opens popups without CSP errors
- Location: tests/e2e/baseline.spec.ts:77:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('#property-map').locator('.leaflet-container').locator('.nfas-marker-pin, .nfas-cluster-badge').first()
Expected: visible
Timeout: 15000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('#property-map').locator('.leaflet-container').locator('.nfas-marker-pin, .nfas-cluster-badge').first() with timeout 15000ms
  - waiting for locator('#property-map').locator('.leaflet-container').locator('.nfas-marker-pin, .nfas-cluster-badge').first()

```

```yaml
- banner:
  - link "ن NFAS IMMO":
    - /url: /
  - navigation "اللغة":
    - link "الرئيسية":
      - /url: /#home
    - link "العقارات":
      - /url: /properties
    - link "من نحن":
      - /url: /#about
    - link "بع عقارك":
      - /url: /#sell
    - link "تواصل معنا":
      - /url: /#contact
  - group "اللغة":
    - button "العربية" [pressed]
    - button "Français"
    - button "English"
  - button "المفضلة (0)": المفضلة
  - button "مقارنة العقارات (0)": المقارنة
  - link "دخول":
    - /url: /auth/login
  - link "WhatsApp":
    - /url: https://wa.me/212600000000?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D9%85%D8%B9%D9%83%D9%85%20%D8%B9%D8%A8%D8%B1%20%D9%85%D9%86%D8%B5%D8%A9%20NFAS%20IMMO%20%D9%84%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA.
- main:
  - img "فيلا معاصرة في المغرب"
  - paragraph: بنسليمان · المنصورية · بوزنيقة · الدار البيضاء
  - heading "نجد لك المكان الذي يليق بتطلعاتك" [level=1]
  - paragraph: مواكبة عقارية موثوقة لاكتشاف الفلل، الشقق، والأراضي المختارة في بنسليمان والمناطق الساحلية.
  - link "اكتشف عقارك":
    - /url: /properties
  - link "تواصل معنا":
    - /url: "#contact"
  - text: بحث عن العقارات
  - textbox "بحث عن العقارات":
    - /placeholder: "ابحث باسم العقار أو الحي (مثال: فيلا، شاطئ، وسط المدينة)..."
  - text: نوع المعاملة
  - combobox "نوع المعاملة":
    - option "بيع أو كراء" [selected]
    - option "للبيع"
    - option "للكراء طويل الأمد"
    - option "للكراء الموسمي"
  - text: نوع العقار
  - combobox "نوع العقار":
    - option "جميع الأنواع" [selected]
    - option "شقة"
    - option "ستوديو"
    - option "دوبلكس"
    - option "منزل"
    - option "فيلا"
    - option "رياض"
    - option "عمارة"
    - option "أرض صالحة للبناء"
    - option "أرض فلاحية"
    - option "ضيعة فلاحية"
    - option "محل تجاري"
    - option "مكتب"
    - option "مستودع"
    - option "عقار صناعي"
    - option "مرآب (كراج)"
    - option "موقف سيارات"
    - option "أخرى"
  - text: المدينة
  - combobox "المدينة":
    - option "جميع المدن" [selected]
    - option "بنسليمان"
    - option "المنصورية"
    - option "بوزنيقة"
    - option "الدار البيضاء"
    - option "المحمدية"
    - option "الرباط"
  - text: الحي
  - combobox "الحي":
    - option "جميع الأحياء" [selected]
    - option "أكدال"
    - option "المونيكا"
    - option "أنفا"
    - option "بوزنيقة باي"
    - option "شاطئ المنصورية"
    - option "وسط المدينة"
    - option "البارك"
    - option "المعاريف"
    - option "حي الأمل"
    - option "حي الرياض"
    - option "حي الرياض"
    - option "حي النخيل"
    - option "الإقامات الساحلية"
    - option "السويسي"
    - option "العالية"
    - option "دار بوعزة"
    - option "طريق الغابة"
    - option "وسط المدينة"
    - option "الشاطئ"
    - option "الشراط"
    - option "حسان"
    - option "حي السلام"
    - option "عين الذئاب"
    - option "عين تكي"
  - button "خيارات التصفية المتقدمة"
  - button "إعادة تعيين"
  - button "بحث عن العقارات": بحث
  - paragraph: اختيارات مختارة
  - heading "عقارات مميزة في المغرب" [level=2]
  - link "عرض جميع العقارات":
    - /url: /properties
  - paragraph: لا توجد عقارات منشورة حالياً.
  - paragraph: يمكن للمسؤول إضافة ونشر العقارات من لوحة الإدارة.
  - region "اكتشف العقارات على الخريطة":
    - paragraph: الاستكشاف الجغرافي
    - heading "اكتشف العقارات على الخريطة" [level=2]
    - paragraph: استكشف مواقع العقارات واكتشف الفرص العقارية في مختلف مدن المغرب.
    - link "عرض الكتالوج الكامل":
      - /url: /properties
    - text: المدينة
    - combobox "تصفية الخريطة حسب المدينة":
      - option "جميع المدن" [selected]
      - option "بنسليمان"
      - option "المنصورية"
      - option "بوزنيقة"
      - option "الدار البيضاء"
      - option "المحمدية"
      - option "الرباط"
    - text: نوع العقار
    - combobox "تصفية الخريطة حسب نوع العقار":
      - option "جميع الأنواع" [selected]
      - option "شقة"
      - option "ستوديو"
      - option "دوبلكس"
      - option "منزل"
      - option "فيلا"
      - option "رياض"
      - option "عمارة"
      - option "أرض صالحة للبناء"
      - option "أرض فلاحية"
      - option "ضيعة فلاحية"
      - option "محل تجاري"
      - option "مكتب"
      - option "مستودع"
      - option "عقار صناعي"
      - option "مرآب (كراج)"
      - option "موقف سيارات"
      - option "أخرى"
    - text: نوع المعاملة
    - combobox "تصفية الخريطة حسب نوع المعاملة":
      - option "بيع أو كراء" [selected]
      - option "للبيع"
      - option "للكراء طويل الأمد"
      - option "للكراء الموسمي"
    - text: الحد الأدنى للسعر (د.م.)
    - spinbutton "الحد الأدنى للسعر على الخريطة"
    - text: الحد الأقصى للسعر (د.م.)
    - spinbutton "الحد الأقصى للسعر على الخريطة"
    - text: "العقارات الظاهرة على الخريطة:"
    - strong: "0"
    - button "إعادة تعيين الفلاتر" [disabled]
    - button "Zoom in"
    - button "Zoom out"
    - link "Leaflet":
      - /url: https://leafletjs.com
    - text: ©
    - link "OpenStreetMap":
      - /url: https://www.openstreetmap.org/copyright
    - text: contributors
    - complementary "قائمة العقارات المعروضة على الخريطة":
      - text: العقارات المحددة جغرافياً 0
      - heading "لا توجد عقارات مطابقة بإحداثيات على الخريطة" [level=3]
      - paragraph: يمكنك تصفح جميع العقارات المنشورة في صفحة الكتالوج.
      - link "تصفح العقارات":
        - /url: /properties
  - img "تصميم داخلي معماري في المغرب"
  - paragraph: عن الوكالة
  - heading "رؤية عقارية واضحة تضع مصلحة العميل أولاً" [level=2]
  - paragraph: في NFAS IMMO نركز على تقديم وساطة عقارية مهنية تعتمد على دقة المعطيات، احترام وقت العملاء، وتسهيل التواصل المباشر بين المشترين والمكتريين وملاك العقارات في بنسليمان والمناطق الساحلية.
  - heading "01. الخبرة المحلية" [level=3]
  - paragraph: معرفة دقيقة بأحياء بنسليمان، المنصورية، بوزنيقة، والمناطق الساحلية المحيطة لتقييم العقارات بواقعية.
  - heading "02. المصداقية والشفافية" [level=3]
  - paragraph: نعرض المعطيات الأساسية لكل عقار بوضوح تام دون مبالغة أو التزامات غامضة.
  - heading "03. مواكبة شخصية" [level=3]
  - paragraph: متابعة فردية تراعي ميزانيتك، أولوياتك السكنية أو الاستثمارية، وجدول زياراتك.
  - heading "04. معلومات واضحة" [level=3]
  - paragraph: تفاصيل منظمة حول المساحة، الوضعية، المرافق القريبة، وشروط البيع أو الكراء.
  - heading "05. مساعدة في كل مراحل الشراء والكراء" [level=3]
  - paragraph: مرافقة عملية من البحث والمعاينة الأولية إلى التنسيق مع الموثقين وإتمام التعاقد.
  - paragraph: لأصحاب العقارات
  - heading "هل تملك عقاراً؟ دعنا نساعدك على بيعه أو كرائه" [level=2]
  - paragraph: أرسل لنا مواصفات عقارك وصوره الأولية وسنتولى معاينته، عرضه بصورة احترافية، والتنسيق مع المهتمين الجادين.
  - button "عرض عقار للبيع"
  - button "عرض عقار للكراء"
  - paragraph: آراء العملاء
  - heading "تجارب التعامل مع المنصة" [level=2]
  - paragraph: نماذج توضيحية قابلة للاستبدال بتقييمات العملاء الفعلية
  - article:
    - paragraph: "“نموذج تعليق تجريبي قابل للاستبدال: وضوح في المعلومات ومتابعة دقيقة منذ الزيارة الأولى حتى إتمام الإجراءات.”"
    - paragraph: نموذج تقييم عميل (1)
    - paragraph: مثال لمشتري فيلا — بنسليمان
    - text: نموذج عرض
  - article:
    - paragraph: "“نموذج تعليق تجريبي قابل للاستبدال: عرض منظم للعقار وتنسيق سريع للمعاينات مع المالكين.”"
    - paragraph: نموذج تقييم عميل (2)
    - paragraph: مثال لمالك عقار — المنصورية
    - text: نموذج عرض
  - article:
    - paragraph: "“نموذج تعليق تجريبي قابل للاستبدال: تواصل مباشر عبر الهاتف وواتساب وإجابات واضحة حول وضعية العقار.”"
    - paragraph: نموذج تقييم عميل (3)
    - paragraph: مثال لمستثمر عقاري — بوزنيقة
    - text: نموذج عرض
  - paragraph: تواصل مباشر
  - heading "تحدث مع مستشارك العقاري" [level=2]
  - paragraph: سواء كنت تبحث عن عقار للشراء أو الكراء، أو ترغب في عرض عقارك عبر المنصة، أرسل رسالتك وسنرد عليك في أقرب وقت.
  - link "+212 6 00 00 00 00":
    - /url: tel:+212600000000
  - link "مراسلة مباشرة عبر واتساب":
    - /url: https://wa.me/212600000000?text=%D8%A7%D9%84%D8%B3%D9%84%D8%A7%D9%85%20%D8%B9%D9%84%D9%8A%D9%83%D9%85%D8%8C%20%D8%A3%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D9%85%D8%B9%D9%83%D9%85%20%D8%B9%D8%A8%D8%B1%20%D9%85%D9%86%D8%B5%D8%A9%20NFAS%20IMMO%20%D9%84%D9%84%D8%A7%D8%B3%D8%AA%D9%81%D8%B3%D8%A7%D8%B1%20%D8%B9%D9%86%20%D8%A7%D9%84%D8%B9%D9%82%D8%A7%D8%B1%D8%A7%D8%AA.
  - link "contact@nfas-immo.ma":
    - /url: mailto:contact@nfas-immo.ma
  - text: بنسليمان، المغرب
  - heading "أرسل طلبك أو استفسارك" [level=3]
  - paragraph: جميع الحقول محمية ومربوطة مباشرة بلوحة متابعة الطلبات.
  - text: نوع الطلب
  - button "استفسار عام"
  - button "شراء عقار"
  - button "كراء عقار"
  - button "بيع عقار"
  - button "عرض عقار للكراء"
  - text: الاسم الكامل *
  - textbox "الاسم الكامل *":
    - /placeholder: الاسم والنسب
  - text: رقم الهاتف / واتساب *
  - textbox "رقم الهاتف / واتساب *":
    - /placeholder: +212 6 00 00 00 00
  - text: البريد الإلكتروني (اختياري)
  - textbox "البريد الإلكتروني (اختياري)":
    - /placeholder: name@example.com
  - text: تفاصيل الطلب *
  - textbox "تفاصيل الطلب *":
    - /placeholder: اكتب استفسارك أو الموعد المناسب للمعاينة...
  - button "إرسال الطلب"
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
  2   | 
  3   | function attachStrictMonitors(page: Page) {
  4   |   const cspViolations: string[] = []
  5   |   const pageErrors: string[] = []
  6   |   const hydrationErrors: string[] = []
  7   | 
  8   |   page.on('console', (msg) => {
  9   |     const text = msg.text()
  10  |     if (
  11  |       /Content Security Policy|Refused to (load|execute|frame|connect|apply)/i.test(
  12  |         text,
  13  |       )
  14  |     ) {
  15  |       cspViolations.push(text)
  16  |     }
  17  |     if (
  18  |       msg.type() === 'error' &&
  19  |       /Hydration failed|didn't match|hydration/i.test(text)
  20  |     ) {
  21  |       hydrationErrors.push(text)
  22  |     }
  23  |   })
  24  | 
  25  |   page.on('pageerror', (err) => {
  26  |     pageErrors.push(err.message)
  27  |   })
  28  | 
  29  |   return { cspViolations, pageErrors, hydrationErrors }
  30  | }
  31  | 
  32  | test.describe('NFAS IMMO — Phase 0 Baseline Regression Suite', () => {
  33  |   test('1. Homepage loads cleanly in Arabic RTL with valid JSON-LD, CSP header, and no horizontal overflow', async ({
  34  |     page,
  35  |   }) => {
  36  |     const monitors = attachStrictMonitors(page)
  37  | 
  38  |     const response = await page.goto('/', { waitUntil: 'domcontentloaded' })
  39  |     expect(response).not.toBeNull()
  40  |     expect(response?.status()).toBe(200)
  41  | 
  42  |     const headers = response?.headers() ?? {}
  43  |     expect(headers['content-security-policy']).toContain("default-src 'self'")
  44  |     expect(headers['content-security-policy']).toContain(
  45  |       'https://*.tile.openstreetmap.org',
  46  |     )
  47  |     expect(headers['x-content-type-options']).toBe('nosniff')
  48  | 
  49  |     await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  50  |     await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  51  |     await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  52  |     await expect(page.locator('header')).toContainText('NFAS IMMO')
  53  | 
  54  |     // Verify JSON-LD script parses cleanly and has no raw unescaped '<'
  55  |     const jsonLdRaw = await page
  56  |       .locator('script[type="application/ld+json"]')
  57  |       .first()
  58  |       .textContent()
  59  |     expect(jsonLdRaw).toBeTruthy()
  60  |     expect(jsonLdRaw).not.toContain('</script>')
  61  |     const parsedLd = JSON.parse(jsonLdRaw!) as Record<string, unknown>
  62  |     expect(parsedLd['@type']).toBe('RealEstateAgent')
  63  | 
  64  |     // Verify no horizontal overflow on both 375px mobile and 1280px desktop
  65  |     const overflow = await page.evaluate(
  66  |       () =>
  67  |         document.documentElement.scrollWidth -
  68  |         document.documentElement.clientWidth,
  69  |     )
  70  |     expect(overflow).toBeLessThanOrEqual(2)
  71  | 
  72  |     expect(monitors.cspViolations).toEqual([])
  73  |     expect(monitors.hydrationErrors).toEqual([])
  74  |     expect(monitors.pageErrors).toEqual([])
  75  |   })
  76  | 
  77  |   test('2. Interactive Leaflet property map initializes, renders markers, and opens popups without CSP errors', async ({
  78  |     page,
  79  |   }) => {
  80  |     const monitors = attachStrictMonitors(page)
  81  |     await page.goto('/', { waitUntil: 'domcontentloaded' })
  82  | 
  83  |     const mapSection = page.locator('#property-map')
  84  |     await mapSection.scrollIntoViewIfNeeded()
  85  | 
  86  |     // Ensure infinite loading placeholder disappears and Leaflet container mounts
  87  |     const leafletContainer = mapSection.locator('.leaflet-container')
  88  |     await expect(leafletContainer).toBeVisible({ timeout: 20_000 })
  89  |     await expect(
  90  |       mapSection.getByText('جاري تحميل الخريطة التفاعلية...'),
  91  |     ).toHaveCount(0)
  92  | 
  93  |     // Ensure container has an explicit usable height
  94  |     const box = await leafletContainer.boundingBox()
  95  |     expect(box).not.toBeNull()
  96  |     expect(box!.height).toBeGreaterThanOrEqual(360)
  97  | 
  98  |     // Ensure clustered or individual property markers mount
  99  |     const markerOrCluster = leafletContainer.locator(
  100 |       '.nfas-marker-pin, .nfas-cluster-badge',
  101 |     )
> 102 |     await expect(markerOrCluster.first()).toBeVisible({ timeout: 15_000 })
      |                                           ^ Error: expect(locator).toBeVisible() failed
  103 | 
  104 |     // Selecting a property from the synchronized sidebar pans/zooms and opens its popup
  105 |     const sidebarFirstCardBtn = mapSection
  106 |       .locator('aside article button')
  107 |       .first()
  108 |     await expect(sidebarFirstCardBtn).toBeVisible()
  109 |     await sidebarFirstCardBtn.click()
  110 | 
  111 |     await expect(leafletContainer.locator('.leaflet-popup')).toBeVisible({
  112 |       timeout: 10_000,
  113 |     })
  114 | 
  115 |     expect(monitors.cspViolations).toEqual([])
  116 |     expect(monitors.hydrationErrors).toEqual([])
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
```