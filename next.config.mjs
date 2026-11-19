import { buildSecurityHeaders } from './lib/security-headers.mjs'

function parseHost(value) {
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  try {
    if (trimmed.includes('://')) {
      return new URL(trimmed).hostname.toLowerCase()
    }
    return trimmed.split(':')[0].toLowerCase()
  } catch {
    return null
  }
}

const dynamicAllowedDevOrigins = [
  parseHost(process.env.APP_URL),
  parseHost(process.env.NEXT_PUBLIC_SITE_URL),
  ...(process.env.NG_ALLOWED_HOSTS || '')
    .split(',')
    .map((entry) => parseHost(entry)),
].filter(Boolean)

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  allowedDevOrigins: Array.from(
    new Set([
      '**.run.app',
      '*.run.app',
      '**.aistudio.google.com',
      'aistudio.google.com',
      '**.googleusercontent.com',
      '127.0.0.1',
      ...dynamicAllowedDevOrigins,
    ]),
  ),
  experimental: {
    reactDebugChannel: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: buildSecurityHeaders(process.env),
      },
    ]
  },
}

export default nextConfig
