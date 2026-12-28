import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { SpillwayError, pathFromParams } from '@spillway-cms/next';
import { SpillwayBlocks, SpillwayJsonLd, metadataFor } from '@spillway-cms/next/page';
import { siteLocales, splitLocalePath, type PublicRender, type PublicSite } from '@spillway-cms/client';
import { SiteShell } from '../../components/SiteShell';
import { MembersOnly } from '../../components/MembersOnly';
import { StaticSearchPage } from '../../components/StaticSearchPage';
import { BASE_PATH, FORMS, href } from '../../lib/output';
import { pageLanguages, redirectFor, searchPath, spillway, withSiteUrls } from '../../lib/spillway';

/**
 * Static output (README.md, Static output): one file per published path, per redirect in Spillway (a page that sends the
 * browser on) and per language's search page, all read from Spillway at build time. Nothing renders on request, so a path
 * published later appears with the next build, and an unknown path is the host's 404 page (app/not-found.tsx).
 */
type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ slug: string[] }[]> {
  let site: PublicSite;
  let paths: string[];
  try {
    site = await spillway.site();
    paths = (await spillway.paths({ hidden: true })).map((p) => p.path);
  } catch (err) {
    throw new Error(`Static output: Spillway's published paths could not be read (${err instanceof Error ? err.message : String(err)}). A static build needs them; check SPILLWAY_URL.`);
  }
  const redirects = await spillway.redirects().catch(() => []);
  const searches = siteLocales(site).map((locale) => searchPath(site, locale));
  const all = new Set([...paths, ...redirects.map((r) => r.from), ...searches]);
  return [...all].filter((p) => p.startsWith('/')).map((p) => ({ slug: p.split('/').filter(Boolean) }));
}

/** The locale whose search page (/search, /es/search) `path` is, or null. */
function searchLocale(site: PublicSite | null, path: string): string | null {
  const local = site ? splitLocalePath(site, path) : { locale: 'en', path };
  return local.path === '/search' ? local.locale : null;
}

/** The page at a path; null when Spillway has none, 'members' when it is for members (they read it on the Spillway site). */
const loadPage = cache(async (path: string): Promise<PublicRender | 'members' | null> => {
  try {
    return await spillway.render(path);
  } catch (err) {
    if (err instanceof SpillwayError && err.code === 'members_only') return 'members';
    if (err instanceof SpillwayError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = pathFromParams(await params);
  const site = await spillway.site().catch(() => null);
  if (searchLocale(site, path)) return { title: `Search | ${site?.name ?? 'Spillway site'}`, robots: { index: false } };
  const moved = await redirectFor(path);
  if (moved) return { title: site?.name ?? 'Spillway site', robots: { index: false } };
  const page = await loadPage(path).catch(() => null);
  if (page === 'members') return { title: 'Members only', robots: { index: false } };
  return page ? (metadataFor(withSiteUrls(page)) as Metadata) : {};
}

export default async function Page({ params }: Props) {
  const path = pathFromParams(await params);
  const site = await spillway.site().catch(() => null);

  const locale = searchLocale(site, path);
  if (locale) return <StaticSearchPage site={site} locale={locale} />;

  // A redirect in Spillway is a page that sends the browser on: static files have no status codes of their own.
  const moved = await redirectFor(path);
  if (moved) {
    const to = href(moved.to);
    return (
      <>
        <meta httpEquiv="refresh" content={`0; url=${to}`} />
        <link rel="canonical" href={to} />
        <p className="redirect">
          This page has moved to <a href={to}>{to}</a>.
        </p>
      </>
    );
  }

  const page = await loadPage(path);
  if (!page) notFound();
  // Members-only pages are not in a static build (the public API leaves them out); members read them on the Spillway site.
  if (page === 'members') {
    return (
      <SiteShell>
        <MembersOnly path={path} signedIn={false} membersOn />
      </SiteShell>
    );
  }
  return (
    <SiteShell locale={page.locale} path={page.path} menus={page.menus} languages={pageLanguages(site, page)}>
      <SpillwayJsonLd page={page} />
      <SpillwayBlocks page={page} links={{ basePath: BASE_PATH, forms: FORMS }} />
    </SiteShell>
  );
}
