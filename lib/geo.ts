export const MOROCCO_DEFAULT_CENTER: [number, number] = [32.85, -6.95]
export const MOROCCO_DEFAULT_ZOOM = 6

export const MOROCCO_CITY_VIEWPORT_CENTERS: Record<string, [number, number]> = {
  // Casablanca-Settat
  بنسليمان: [33.6167, -7.1167],
  المنصورية: [33.7436, -7.3025],
  بوزنيقة: [33.7894, -7.1597],
  'الدار البيضاء': [33.5731, -7.5898],
  المحمدية: [33.6866, -7.383],
  بوسكورة: [33.4489, -7.6486],
  النواصر: [33.3688, -7.6119],
  'تيط مليل': [33.5533, -7.4825],
  برشيد: [33.2655, -7.5875],
  'حد السوالم': [33.4189, -7.8422],
  سطات: [33.001, -7.6166],
  الجديدة: [33.2316, -8.5007],
  أزمور: [33.2878, -8.3422],
  // Rabat-Salé-Kénitra
  الرباط: [34.0209, -6.8416],
  سلا: [34.0531, -6.7985],
  تمارة: [33.9287, -6.9066],
  الصخيرات: [33.8528, -7.0319],
  القنيطرة: [34.261, -6.5802],
  // Tangier-Tetouan-Al Hoceima
  طنجة: [35.7595, -5.834],
  أصيلة: [35.4652, -6.0348],
  تطوان: [35.5889, -5.3626],
  مرتيل: [35.6166, -5.2752],
  المضيق: [35.6858, -5.3253],
  الحسيمة: [35.2517, -3.9372],
  // Oriental
  وجدة: [34.6814, -1.9086],
  الناظور: [35.1681, -2.9335],
  السعيدية: [35.0869, -2.2303],
  // Fes-Meknes
  فاس: [34.0181, -5.0078],
  مكناس: [33.8935, -5.5473],
  إفران: [33.5228, -5.111],
  // Beni Mellal-Khenifra
  'بني ملال': [32.3373, -6.3498],
  خريبكة: [32.8811, -6.9063],
  // Marrakech-Safi
  مراكش: [31.6295, -7.9811],
  آسفي: [32.2994, -9.2372],
  الصويرة: [31.5085, -9.7595],
  // Draa-Tafilalet
  الرشيدية: [31.9314, -4.4266],
  ورزازات: [30.9189, -6.8934],
  // Souss-Massa
  أكادير: [30.4278, -9.5981],
  إنزكان: [30.3558, -9.5364],
  تارودانت: [30.4703, -8.877],
  // Guelmim-Oued Noun
  كلميم: [28.987, -10.0574],
  طانطان: [28.438, -11.1032],
  // Laayoune-Sakia El Hamra
  العيون: [27.1536, -13.2033],
  بوجدور: [26.1257, -14.4847],
  // Dakhla-Oued Ed-Dahab
  الداخلة: [23.6848, -15.9579],
}

export function isValidCoordinatePair(
  latitude: unknown,
  longitude: unknown,
): boolean {
  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return false
  }
  if (latitude < -90 || latitude > 90) return false
  if (longitude < -180 || longitude > 180) return false
  if (latitude === 0 && longitude === 0) return false
  return true
}

export function parseCoordinatePairInput(
  latRaw: string,
  lngRaw: string,
  locale: 'ar' | 'fr' | 'en' = 'ar',
): {
  error?: string
  latitude: number | null
  longitude: number | null
} {
  const latTrim = latRaw.trim()
  const lngTrim = lngRaw.trim()

  if (!latTrim && !lngTrim) {
    return { latitude: null, longitude: null }
  }

  if ((latTrim && !lngTrim) || (!latTrim && lngTrim)) {
    return {
      error:
        locale === 'fr'
          ? 'Veuillez saisir la latitude et la longitude ensemble, ou laisser les deux champs vides.'
          : locale === 'en'
            ? 'Please enter both latitude and longitude together, or leave both blank.'
            : 'يرجى إدخال كل من خط العرض وخط الطول معاً، أو تركهما فارغين.',
      latitude: null,
      longitude: null,
    }
  }

  const latitude = Number(latTrim)
  const longitude = Number(lngTrim)

  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return {
      error:
        locale === 'fr'
          ? 'La latitude doit être un nombre valide entre -90 et 90.'
          : locale === 'en'
            ? 'Latitude must be a valid number between -90 and 90.'
            : 'خط العرض يجب أن يكون رقماً صالحاً بين -90 و 90.',
      latitude: null,
      longitude: null,
    }
  }

  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return {
      error:
        locale === 'fr'
          ? 'La longitude doit être un nombre valide entre -180 et 180.'
          : locale === 'en'
            ? 'Longitude must be a valid number between -180 and 180.'
            : 'خط الطول يجب أن يكون رقماً صالحاً بين -180 و 180.',
      latitude: null,
      longitude: null,
    }
  }

  if (latitude === 0 && longitude === 0) {
    return {
      error:
        locale === 'fr'
          ? 'Les coordonnées (0, 0) sont invalides pour un bien immobilier.'
          : locale === 'en'
            ? 'Coordinates (0, 0) are invalid for a property location.'
            : 'الإحداثيات (0, 0) غير صالحة لموقع عقار.',
      latitude: null,
      longitude: null,
    }
  }

  return {
    latitude: Number(latitude.toFixed(7)),
    longitude: Number(longitude.toFixed(7)),
  }
}

export function buildOsmEmbedUrl(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): string | null {
  if (!isValidCoordinatePair(latitude, longitude)) {
    return null
  }
  const lat = latitude as number
  const lng = longitude as number
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.02}%2C${lat - 0.015}%2C${lng + 0.02}%2C${lat + 0.015}&layer=mapnik&marker=${lat}%2C${lng}`
}

const ALLOWED_MAP_HOST_PATTERNS = [
  /^maps\.app\.goo\.gl$/i,
  /^goo\.gl$/i,
  /^g\.co$/i,
  /^consent\.google\.com$/i,
  /^(www\.|maps\.)?google\.[a-z.]{2,6}$/i,
  /^maps\.apple\.com$/i,
  /^(www\.)?openstreetmap\.org$/i,
  /^(ul\.|www\.)?waze\.com$/i,
]

export function isAllowedMapUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false
    }
    if (parsed.username || parsed.password) {
      return false
    }
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      return false
    }
    return ALLOWED_MAP_HOST_PATTERNS.some((re) => re.test(parsed.hostname))
  } catch {
    return false
  }
}

function buildCoordResult(latRaw: string, lngRaw: string): {
  latitude: number
  longitude: number
} | null {
  const latitude = Number(latRaw)
  const longitude = Number(lngRaw)
  if (!isValidCoordinatePair(latitude, longitude)) return null
  return {
    latitude: Number(latitude.toFixed(7)),
    longitude: Number(longitude.toFixed(7)),
  }
}

export function parseLocationLinkOrCoords(rawInput: string): {
  latitude: number
  longitude: number
} | null {
  const trimmed = rawInput.trim()
  if (!trimmed) return null

  if (/^https?:\/\//i.test(trimmed) && !isAllowedMapUrl(trimmed)) {
    return null
  }

  let decoded = trimmed
  try {
    decoded = decodeURIComponent(trimmed)
  } catch {
    decoded = trimmed
  }

  // 1. Direct coordinate pair: "33.7798961,-7.1591167" or "33.7798961 -7.1591167"
  const directMatch = decoded.match(
    /^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/,
  )
  if (directMatch) {
    const res = buildCoordResult(directMatch[1], directMatch[2])
    if (res) return res
  }

  // 2. Google Maps exact place pin markers (!3dLAT!4dLNG) - highest URL priority
  const pbPinMatches = Array.from(
    decoded.matchAll(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/g),
  )
  if (pbPinMatches.length > 0) {
    const last = pbPinMatches[pbPinMatches.length - 1]
    const res = buildCoordResult(last[1], last[2])
    if (res) return res
  }

  // 3. Google Maps directions destination (/dir/.../LAT,LNG) before viewport @LAT,LNG
  const dirSegmentMatch = decoded.match(/\/dir\/([^?#]+?)(?:\/@|[?#]|$)/i)
  if (dirSegmentMatch?.[1]) {
    const dirMatches = Array.from(
      dirSegmentMatch[1].matchAll(
        /(?:^|\/)(-?\d{1,2}\.\d+)\s*,(?:\s|\+)*(-?\d{1,3}\.\d+)(?=\/|$)/g,
      ),
    )
    for (let i = dirMatches.length - 1; i >= 0; i--) {
      const res = buildCoordResult(dirMatches[i][1], dirMatches[i][2])
      if (res) return res
    }
  }

  // 4. Google Maps /search/LAT,LNG or /place/LAT,LNG path (including ",+-" URL space encoding)
  const pathPlaceOrSearchMatch = decoded.match(
    /\/(?:search|place)\/(-?\d{1,2}\.\d+)\s*,(?:\s|\+)*(-?\d{1,3}\.\d+)(?:[\/?&#@]|$)/i,
  )
  if (pathPlaceOrSearchMatch) {
    const res = buildCoordResult(
      pathPlaceOrSearchMatch[1],
      pathPlaceOrSearchMatch[2],
    )
    if (res) return res
  }

  // 5. Explicit URL query parameters (q, query, ll, center, sll, destination, daddr, mlat/mlon)
  try {
    const urlObj = new URL(trimmed)
    const paramNames = [
      'q',
      'query',
      'll',
      'center',
      'sll',
      'destination',
      'daddr',
    ]
    for (const name of paramNames) {
      const val = urlObj.searchParams.get(name)
      if (!val) continue
      const match = val.match(
        /(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/,
      )
      if (match) {
        const res = buildCoordResult(match[1], match[2])
        if (res) return res
      }
    }

    const mlat = urlObj.searchParams.get('mlat')
    const mlon = urlObj.searchParams.get('mlon')
    if (mlat && mlon) {
      const res = buildCoordResult(mlat, mlon)
      if (res) return res
    }
  } catch {
    // Input is not a full URL; continue pattern checks
  }

  // 6. Google Maps viewport fallback (@LAT,LNG)
  const atMatch = decoded.match(
    /@(-?\d{1,2}(?:\.\d+)?)\s*,(?:\s|\+)*(-?\d{1,3}(?:\.\d+)?)/,
  )
  if (atMatch) {
    const res = buildCoordResult(atMatch[1], atMatch[2])
    if (res) return res
  }

  // 7. OpenStreetMap hash format (#map=zoom/lat/lng)
  const osmMatch = decoded.match(
    /#map=\d+\/(-?\d{1,2}(?:\.\d+)?)\/(-?\d{1,3}(?:\.\d+)?)/,
  )
  if (osmMatch) {
    const res = buildCoordResult(osmMatch[1], osmMatch[2])
    if (res) return res
  }

  // 8. geo:LAT,LNG URI
  const geoMatch = decoded.match(
    /geo:(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/i,
  )
  if (geoMatch) {
    const res = buildCoordResult(geoMatch[1], geoMatch[2])
    if (res) return res
  }

  // 9. Generic fallback inside text/URL (including ",+-" URL space encoding)
  const genericMatch = decoded.match(
    /(?:^|[^\d.-])(-?\d{1,2}\.\d{3,})\s*,(?:\s|\+)*(-?\d{1,3}\.\d{3,})(?:[^\d]|$)/,
  )
  if (genericMatch) {
    const res = buildCoordResult(genericMatch[1], genericMatch[2])
    if (res) return res
  }

  return null
}

