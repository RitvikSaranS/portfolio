import type { NextConfig } from 'next';

/** Server-side base URL of the NestJS API (never sent to the browser). */
const API_URL = process.env.API_URL ?? 'http://localhost:4000/api';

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
      // Images and the resume: stable URLs that redirect to short-lived S3 links.
      { source: '/media/:path*', destination: `${API_URL}/media/:path*` },
      { source: '/resume', destination: `${API_URL}/resume` },
    ];
  },
};

export default nextConfig;
