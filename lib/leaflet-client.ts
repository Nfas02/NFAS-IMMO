'use client'

import L from 'leaflet'

// Ensure global L is bound before plugins like leaflet.markercluster evaluate
if (typeof globalThis !== 'undefined') {
  ;(globalThis as unknown as { L: typeof L }).L = L
}
if (typeof window !== 'undefined') {
  ;(window as unknown as { L: typeof L }).L = L
}

export default L
