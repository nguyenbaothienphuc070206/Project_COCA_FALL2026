import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function getNextConfig(phase: string): NextConfig {
  const isDevServer = phase === PHASE_DEVELOPMENT_SERVER;

  const nextConfig: NextConfig = {
    distDir: isDevServer ? '.next/cache/dev' : '.next',
    reactStrictMode: true,
    compress: true,
    poweredByHeader: false,
    eslint: {
      ignoreDuringBuilds: true,
    },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'covers.openlibrary.org',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'books.google.com',
        port: '',
        pathname: '/**',
      },
    ],
  },
  output: 'standalone',
  serverExternalPackages: ['pg', 'firebase-admin'],
  experimental: {
    webpackBuildWorker: true,
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
  },
  outputFileTracingExcludes: {
    '*': [
      '.next/cache/**',
      '**/.next/cache/**',
      '.playwright-cli/**',
      'test-results/**',
      'e2e/**',
      'docs/**',
      'public/assets/**',
      'node_modules/firebase-tools/**',
      'node_modules/@playwright/**',
      'node_modules/vitest/**',
      'node_modules/typescript/**',
      'node_modules/eslint/**',
      'node_modules/@swc/**',
      'node_modules/@esbuild/**',
    ],
  },
  transpilePackages: ['motion'],
  async headers() {
    return [
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/:file(icon.svg|apple-icon.svg|favicon.svg)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: '/:locale(vi|en)/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, must-revalidate',
          },
        ],
      },
    ];
  },
  webpack: (config, { dev }) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
  };

  return nextConfig;
}
