const path = require('node:path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  experimental: {
    validateRSCRequestHeaders: false,
    prefetchInlining: false,
  },
  env: {
    NEXT_PUBLIC_APP_URL: process.env.APP_URL,
    // Inlined so client code can see the flag; see src/lib/features.ts.
    NEXT_PUBLIC_MESSAGES_ENABLED: process.env.MESSAGES_ENABLED,
  },
  serverExternalPackages: [
    '@neondatabase/serverless',
    'ws',
    '@better-auth/kysely-adapter',
    'kysely',
  ],
  // Resolve leftover `@auth/create` imports to local shims (see src/lib/auth-create-compat).
  turbopack: {
    resolveAlias: {
      '@auth/create/react': './src/lib/auth-create-compat/react.tsx',
      '@auth/create': './src/lib/auth-create-compat/index.ts',
    },
  },
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      '@auth/create/react': path.join(__dirname, 'src/lib/auth-create-compat/react.tsx'),
      '@auth/create': path.join(__dirname, 'src/lib/auth-create-compat/index.ts'),
    };
    return config;
  },
  rewrites() {
    return [];
  },
};

module.exports = nextConfig;
