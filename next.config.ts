import type { NextConfig } from "next";

const netlify = process.env.NEXT_PUBLIC_HOST_PLATFORM === 'netlify';
const maintenance = netlify && process.env.MAINTENANCE_MODE === 'true';
const preview = netlify && process.env.CONTEXT !== 'production';
const origin = preview ? process.env.DEPLOY_PRIME_URL : process.env.NEXT_PUBLIC_SITE_URL || process.env.URL;
if (netlify && (!origin || new URL(origin).protocol !== 'https:')) {
  throw new Error('Une origine HTTPS est requise pour le build Netlify.');
}

// L'indexation reste volontairement désactivée jusqu'au lancement du domaine.
const noIndex = preview || process.env.ALLOW_INDEXING !== 'true' ||
  (origin && new URL(origin).hostname.endsWith('.netlify.app'));

const nextConfig: NextConfig = {
  ...(process.env.BUILD_STANDALONE === 'true' ? {output: 'standalone'} : {}),
  ...(netlify && {
    env: { NEXT_PUBLIC_SITE_URL: origin!, NEXT_PUBLIC_NOINDEX: String(noIndex),
      NEXT_PUBLIC_MAINTENANCE: String(maintenance) },
    async rewrites() {
      return { beforeFiles: maintenance ? [{
        source: '/:path((?!api/|_next/|maintenance|favicon.ico|sitemap.xml|robots.txt|.*[.].*).*)',
        destination: '/maintenance',
      }] : [] };
    },
    async headers() {
      return noIndex ? [{source: '/:path*', headers: [{key:'X-Robots-Tag', value:'noindex'}]}] : [];
    },
  }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;