import { MetadataRoute } from 'next';
import countriesData from '@/data/countries.json';
import { CountryData } from '@/types/mining';
import { SITE_CONFIG } from '@/config/brand';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.url;
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/outils`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/pools`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/solo`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/securite`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/api-docs`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/mentions-legales`, lastModified: now, changeFrequency: 'monthly', priority: 0.4 },
  ];

  const countryRoutes: MetadataRoute.Sitemap = (countriesData as CountryData[]).map(
    (country) => ({
      url: `${baseUrl}/country/${country.code.toLowerCase()}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  );

  return [...staticRoutes, ...countryRoutes];
}
