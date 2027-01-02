import type { NextConfig } from 'next';
import { API_ORIGIN } from './lib/api-origin';

const nextConfig: NextConfig = {
  // The browser only ever talks to the web app: requests to /api are passed
  // on to the API, so the session cookie stays on one site and the API needs
  // no CORS. API_ORIGIN is read when the app is built.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_ORIGIN}/api/:path*` }];
  },
  experimental: {
    agentFeedback: true,
  },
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
};

export default nextConfig;
