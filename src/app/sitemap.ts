import { poolsEnabled } from '@/config/features';
import { MetadataRoute } from 'next';
import countriesData from '@/data/countries.json';
import { CountryData } from '@/types/mining';
import { SITE_CONFIG } from '@/config/brand';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.url;


  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/outils`, changeFrequency: 'daily', priority: 0.95 },
    { url: `${baseUrl}/solo`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/securite`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/api-docs`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${baseUrl}/sources`, changeFrequency: "monthly" },
    { url: `${baseUrl}/mentions-legales`, changeFrequency: 'monthly', priority: 0.4 },
  ];

  if (poolsEnabled) staticRoutes.push({url: baseUrl + '/pools'});
  staticRoutes.push({url: baseUrl + '/carte'}, {url: baseUrl + '/materiel'});

  const countryRoutes: MetadataRoute.Sitemap = (countriesData as CountryData[]).map(
    (country) => ({
      url: `${baseUrl}/pays/${country.code.toLowerCase()}`,
      changeFrequency: 'weekly',
      priority: 0.7,
    })
  );

  return [...staticRoutes, ...countryRoutes];
}
