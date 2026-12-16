import { MetadataRoute } from 'next';
import countriesData from '@/data/countries.json';
import { CountryData } from '@/types/mining';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://hashatlas.io';
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'hourly',
      priority: 1,
    },
    {
      url: `${baseUrl}/pools`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/securite`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  const countryRoutes: MetadataRoute.Sitemap = (countriesData as CountryData[]).map(
    (country) => ({
      url: `${baseUrl}/country/${country.code.toLowerCase()}`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.75,
    })
  );

  return [...staticRoutes, ...countryRoutes];
}
