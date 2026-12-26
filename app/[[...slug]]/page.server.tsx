import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { cache } from 'react';
import { SpillwayError, pathFromParams, spillwayStaticParams } from '@spillway-cms/next';
import { SpillwayBlocks, SpillwayJsonLd, fetchPage, metadataFor } from '@spillway-cms/next/page';
import type { PublicRender } from '@spillway-cms/client';
import { SiteShell } from '../../components/SiteShell';
import { MembersOnly } from '../../components/MembersOnly';
import { members } from '../../lib/members';
import { pageLanguages, redirectFor, spillway, withSiteUrls } from '../../lib/spillway';

type Props = { params: Promise<{ slug?: string[] }> };

// Every published path is prerendered at build time; a path published later renders on its first request and is then
// cached like the rest. When Spillway cannot be reached at build time, every page renders on demand instead.
export const dynamicParams = true;
export async function generateStaticParams() {
  return spillwayStaticParams(spillway, {
    onError: (err) => {
      console.warn(`[spillway] could not list the published paths (${err instanceof Error ? err.message : String(err)}); pages render on demand`);
      return [];
    },
  });
}

/** The page at a path; null when Spillway has none, 'members' when it is for members (README.md, Members). Draft mode is honored. */
const loadPage = cache(async (path: string): Promise<PublicRender | 'members' | null> => {
  try {
    return await fetchPage(spillway, path);
  } catch (err) {
    if (err instanceof SpillwayError && err.code === 'members_only') return 'members';
    if (err instanceof SpillwayError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage(pathFromParams(await params)).catch(() => null);
  if (page === 'members') return { title: 'Members only', robots: { index: false } };
  return page ? (metadataFor(withSiteUrls(page)) as Metadata) : {};
}

export default async function Page({ params }: Props) {
  const path = pathFromParams(await params);
  const site = await spillway.site().catch(() => null);

  // Redirects in Spillway win over pages, as on a Spillway-rendered site. 301 becomes 308 and 302 becomes 307.
  const moved = await redirectFor(path);
  if (moved) {
    if (moved.status === 301) permanentRedirect(moved.to);
    redirect(moved.to);
  }

  const page = await loadPage(path);
  if (!page) notFound();
  // Members-only: signed-in members never get here (proxy.ts renders their pages in app/member); a visitor is asked to sign in.
  if (page === 'members') {
    return (
      <SiteShell>
        <MembersOnly path={path} signedIn={false} membersOn={Boolean(members)} />
      </SiteShell>
    );
  }
  return (
    <SiteShell locale={page.locale} path={page.path} menus={page.menus} languages={pageLanguages(site, page)}>
      <SpillwayJsonLd page={page} />
      <SpillwayBlocks page={page} />
    </SiteShell>
  );
}
