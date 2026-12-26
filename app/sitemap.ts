import type { MetadataRoute } from 'next';
import { SITE_URL, spillway } from '../lib/spillway';

// Read once at build time and revalidated with the pages; with static output, written as a file.
export const dynamic = 'force-static';
// As the pages (app/layout.tsx), when no webhook clears it.
export const revalidate = 300;

/** /sitemap.xml from every published path in Spillway that search engines may list, on this front end's address. Revalidated with the pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const paths = await spillway.paths();
    return paths.filter((p) => !p.noindex).map((p) => ({ url: `${SITE_URL}${p.path === '/' ? '' : p.path}`, lastModified: p.updatedAt }));
  } catch {
    return [];
  }
}
