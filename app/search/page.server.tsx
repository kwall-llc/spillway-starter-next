import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { siteLocales } from '@spillway-cms/client';
import { SearchPage } from '../../components/SearchPage';
import { spillway } from '../../lib/spillway';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

// Rendered for each request: the results depend on the query string.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const site = await spillway.site().catch(() => null);
  return { title: `Search | ${site?.name ?? 'Spillway site'}`, robots: { index: false } };
}

/** /search, and /es/search and so on through the rewrite in next.config.ts (`?locale=es`). */
export default async function Search({ searchParams }: Props) {
  const query = await searchParams;
  const site = await spillway.site().catch(() => null);
  const asked = first(query.locale);
  const locale = asked ? site && siteLocales(site).find((l) => l.toLowerCase() === asked.toLowerCase()) : (site?.defaultLocale ?? 'en');
  if (!locale) notFound(); // /xx/search where xx is not one of the site's languages
  const q = first(query.q).trim().slice(0, 200);
  const page = Math.max(1, Math.min(100, Number.parseInt(first(query.page) || '1', 10) || 1));
  return <SearchPage site={site} locale={locale} q={q} page={page} />;
}
