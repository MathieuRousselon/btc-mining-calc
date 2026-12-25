import { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/config/brand';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/maintenance'],
    },
    sitemap: `${SITE_CONFIG.url}/sitemap.xml`,
  };
}
