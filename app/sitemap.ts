import type { MetadataRoute } from 'next';
import { getSiteData } from '@/lib/data';
import { projectSlug } from '@/lib/projects';
import { siteUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { projects } = await getSiteData();

  return [
    { url: base, changeFrequency: 'monthly', priority: 1 },
    ...projects.map((project) => ({
      url: `${base}/projects/${projectSlug(project, projects)}`,
      lastModified: project.updated_at || undefined,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}
