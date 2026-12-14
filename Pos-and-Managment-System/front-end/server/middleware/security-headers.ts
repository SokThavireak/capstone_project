import { defineEventHandler, setResponseHeader } from 'h3'

function resolveApiOrigin(): string {
  const apiBase = process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:4000/api/v1'
  try {
    return new URL(apiBase).origin
  } catch {
    return ''
  }
}

export default defineEventHandler((event) => {
  const apiOrigin = resolveApiOrigin()
  const connectSources = ["'self'", 'http://localhost:4000', 'http://127.0.0.1:4000']
  if (apiOrigin && !connectSources.includes(apiOrigin)) {
    connectSources.push(apiOrigin)
  }

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: http://localhost:4000 http://127.0.0.1:4000" + (apiOrigin && !['http://localhost:4000', 'http://127.0.0.1:4000'].includes(apiOrigin) ? ` ${apiOrigin}` : ''),
    `connect-src ${connectSources.join(' ')}`,
    "frame-src 'self'",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  setResponseHeader(event, 'Content-Security-Policy', csp)
  setResponseHeader(event, 'X-Frame-Options', 'SAMEORIGIN')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')
  setResponseHeader(event, 'Referrer-Policy', 'strict-origin-when-cross-origin')
  setResponseHeader(event, 'Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

  if (process.env.COOKIE_SECURE === 'true') {
    setResponseHeader(event, 'Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
})
