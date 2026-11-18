import { describe, expect, it } from 'vitest'
import {
  buildOsmEmbedUrl,
  isAllowedMapUrl,
  isValidCoordinatePair,
  parseCoordinatePairInput,
  parseLocationLinkOrCoords,
} from '@/lib/geo'

describe('lib/geo — coordinate validation', () => {
  it('accepts valid Moroccan coordinate pairs', () => {
    expect(isValidCoordinatePair(33.7798961, -7.1591167)).toBe(true)
    expect(isValidCoordinatePair(33.6167, -7.1167)).toBe(true)
  })

  it('rejects null island (0, 0), NaN, non-numbers, and out-of-range coordinates', () => {
    expect(isValidCoordinatePair(0, 0)).toBe(false)
    expect(isValidCoordinatePair(91, -7)).toBe(false)
    expect(isValidCoordinatePair(-91, -7)).toBe(false)
    expect(isValidCoordinatePair(33, 181)).toBe(false)
    expect(isValidCoordinatePair(33, -181)).toBe(false)
    expect(isValidCoordinatePair(Number.NaN, -7)).toBe(false)
    expect(isValidCoordinatePair('33.6167', '-7.1167')).toBe(false)
  })

  it('parses form coordinate inputs and catches partial or invalid values', () => {
    expect(parseCoordinatePairInput('', '')).toEqual({
      latitude: null,
      longitude: null,
    })

    expect(parseCoordinatePairInput('33.77989614', '-7.15911679')).toEqual({
      latitude: 33.7798961,
      longitude: -7.1591168,
    })

    expect(parseCoordinatePairInput('33.6167', '').error).toBeTruthy()
    expect(parseCoordinatePairInput('0', '0').error).toBeTruthy()
    expect(parseCoordinatePairInput('120', '-7.1').error).toBeTruthy()
    expect(parseCoordinatePairInput('33.6', '250').error).toBeTruthy()
  })

  it('builds valid OpenStreetMap embed URLs only for valid coordinates', () => {
    const url = buildOsmEmbedUrl(33.6167, -7.1167)
    expect(url).toContain('https://www.openstreetmap.org/export/embed.html?')
    expect(url).toContain('marker=33.6167%2C-7.1167')
    expect(buildOsmEmbedUrl(null, null)).toBeNull()
    expect(buildOsmEmbedUrl(0, 0)).toBeNull()
  })
})

describe('lib/geo — Google Maps short links & URL allowlist', () => {
  it('allows Google Maps short links and trusted map domains', () => {
    expect(isAllowedMapUrl('https://maps.app.goo.gl/y4TZ1tvgv4cNVHPa8')).toBe(
      true,
    )
    expect(isAllowedMapUrl('https://goo.gl/maps/abc123')).toBe(true)
    expect(isAllowedMapUrl('https://g.co/kgs/example')).toBe(true)
    expect(
      isAllowedMapUrl(
        'https://www.google.com/maps/dir//33.7798961,-7.1591167/@33.77904,-7.1638159,17z',
      ),
    ).toBe(true)
    expect(isAllowedMapUrl('https://maps.google.co.ma/?q=33.6,-7.1')).toBe(true)
    expect(
      isAllowedMapUrl(
        'https://consent.google.com/m?continue=https://www.google.com/maps',
      ),
    ).toBe(true)
    expect(
      isAllowedMapUrl('https://www.openstreetmap.org/#map=16/33.6167/-7.1167'),
    ).toBe(true)
  })

  it('blocks untrusted domains, private hosts, custom ports, credentials, and non-HTTP schemes', () => {
    expect(isAllowedMapUrl('https://evil.example.com/@33.6,-7.1')).toBe(false)
    expect(isAllowedMapUrl('http://127.0.0.1:3000/@33.6,-7.1')).toBe(false)
    expect(isAllowedMapUrl('http://169.254.169.254/latest/meta-data')).toBe(
      false,
    )
    expect(
      isAllowedMapUrl('https://maps.app.goo.gl:8443/y4TZ1tvgv4cNVHPa8'),
    ).toBe(false)
    expect(
      isAllowedMapUrl('https://user:pass@maps.app.goo.gl/y4TZ1tvgv4cNVHPa8'),
    ).toBe(false)
    expect(isAllowedMapUrl('javascript:alert(1)')).toBe(false)
  })
})

describe('lib/geo — location link & coordinate extraction', () => {
  it('extracts exact destination coordinates from Google Maps /dir/ URLs over viewport @coords', () => {
    const dirUrl =
      'https://www.google.com/maps/dir//33.7798961,-7.1591167/@33.77904,-7.1638159,17z/data=!4m2!4m1!3e0'
    expect(parseLocationLinkOrCoords(dirUrl)).toEqual({
      latitude: 33.7798961,
      longitude: -7.1591167,
    })
  })

  it('prioritizes exact !3d!4d pin markers over viewport @coords', () => {
    const pinUrl =
      'https://www.google.com/maps/place/Benslimane/@33.6000,-7.1000,15z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d33.6167!4d-7.1167'
    expect(parseLocationLinkOrCoords(pinUrl)).toEqual({
      latitude: 33.6167,
      longitude: -7.1167,
    })
  })

  it('parses /search/ and /place/ URLs with + encoded space', () => {
    const searchUrl =
      'https://www.google.com/maps/search/33.7798961,+-7.1591167?entry=tts'
    expect(parseLocationLinkOrCoords(searchUrl)).toEqual({
      latitude: 33.7798961,
      longitude: -7.1591167,
    })
  })

  it('parses query parameter URLs, @viewport URLs, OSM hashes, geo: URIs, and direct pairs', () => {
    expect(
      parseLocationLinkOrCoords('https://maps.google.com/?q=33.7436,-7.3025'),
    ).toEqual({ latitude: 33.7436, longitude: -7.3025 })

    expect(
      parseLocationLinkOrCoords(
        'https://www.google.com/maps/@34.0209,-6.8416,14z',
      ),
    ).toEqual({ latitude: 34.0209, longitude: -6.8416 })

    expect(
      parseLocationLinkOrCoords(
        'https://www.openstreetmap.org/#map=16/33.7894/-7.1597',
      ),
    ).toEqual({ latitude: 33.7894, longitude: -7.1597 })

    expect(parseLocationLinkOrCoords('geo:33.5731,-7.5898')).toEqual({
      latitude: 33.5731,
      longitude: -7.5898,
    })

    expect(parseLocationLinkOrCoords('33.7798961, -7.1591167')).toEqual({
      latitude: 33.7798961,
      longitude: -7.1591167,
    })
  })

  it('returns null for unresolved short links (signaling server redirect resolution) and untrusted domains', () => {
    expect(
      parseLocationLinkOrCoords('https://maps.app.goo.gl/y4TZ1tvgv4cNVHPa8'),
    ).toBeNull()
    expect(
      parseLocationLinkOrCoords(
        'https://evil.example.com/@33.7798961,-7.1591167',
      ),
    ).toBeNull()
  })
})
