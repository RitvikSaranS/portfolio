import type { NextConfig } from 'next';

/** Server-side base URL of the NestJS API (never sent to the browser). */
const API_URL = process.env.API_URL ?? 'http://localhost:4000/api';

/** Where the browser uploads to and loads images from (the S3 bucket's origin). */
const S3_PUBLIC_ORIGIN = process.env.S3_PUBLIC_ORIGIN ?? 'http://localhost:59000';

const isDev = process.env.NODE_ENV !== 'production';
/** HTTPS-only extras (HSTS, upgrading http requests) only when the site is served over https. */
const isHttps = (process.env.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://');

/**
 * A static policy (no nonces), so pages stay statically cached. Next's inline
 * hydration scripts need 'unsafe-inline'; everything else is locked to this origin.
 * Images: any https host, since posts may embed them.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https: ${S3_PUBLIC_ORIGIN}`,
  "font-src 'self'",
  `connect-src 'self' ${S3_PUBLIC_ORIGIN}${isDev ? ' ws:' : ''}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isHttps ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  },
  ...(isHttps
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
    : []),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  async redirects() {
    return [
      // Tags became technologies (spec 001). permanent: true answers with a 308.
      { source: '/blog/tags/:tag', destination: '/tech/:tag', permanent: true },
    ];
  },
  async rewrites() {
    // The few API routes the browser calls go through this site's own origin.
    return [
      // Sign-in: the session cookie is set on this site's origin (first-party).
      { source: '/api/auth/:path*', destination: `${API_URL}/auth/:path*` },
      // Newsletter signup, confirm and unsubscribe (including mail clients' one-click POST).
      { source: '/api/newsletter/:path*', destination: `${API_URL}/newsletter/:path*` },
      {
        source: '/api/:entity(projects|posts)/:slug/ai-summary',
        destination: `${API_URL}/:entity/:slug/ai-summary`,
      },
      // Page-view beacon.
      { source: '/api/views', destination: `${API_URL}/views` },
      // Images and the resume: stable URLs that redirect to short-lived S3 links.
      { source: '/media/:path*', destination: `${API_URL}/media/:path*` },
      { source: '/resume', destination: `${API_URL}/resume` },
    ];
  },
};

export default nextConfig;
