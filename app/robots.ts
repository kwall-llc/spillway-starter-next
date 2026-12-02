import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/spillway';

// The same for every request; with static output, written as a file.
export const dynamic = 'force-static';

/** /robots.txt: everything may be crawled except the API routes; the sitemap is on this front end's address. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
