import type { Metadata } from 'next';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { cache } from 'react';
import { SpillwayError, pathFromParams } from '@spillway-cms/next';
import { SpillwayBlocks, SpillwayJsonLd, metadataFor } from '@spillway-cms/next/page';
import type { PublicRedirect, PublicRender } from '@spillway-cms/client';
import { SiteShell } from '../../../components/SiteShell';
import { MembersOnly } from '../../../components/MembersOnly';
import { asMember, currentMember, members } from '../../../lib/members';
import { pageLanguages, redirectFor, redirectForMember, spillway, withSiteUrls } from '../../../lib/spillway';

type Props = { params: Promise<{ slug?: string[] }> };

/**
 * A signed-in member's pages (README.md, Members). proxy.ts rewrites their requests here, so the address stays the page's
 * own. Spillway answers with the member's access token: members-only pages render for them, pages for other groups do not.
 * Rendered for every request and never cached, since what it shows depends on who is looking.
 */
export const dynamic = 'force-dynamic';

const loadPage = cache(async (path: string): Promise<PublicRender | 'forbidden' | 'signin' | null> => {
  const member = await currentMember();
  if (!member) return 'signin';
  try {
    return await asMember(member).render(path);
  } catch (err) {
    if (err instanceof SpillwayError && err.code === 'members_only') return err.status === 403 ? 'forbidden' : 'signin';
    // The sign-in ended at Spillway (signed out, removed, deactivated): a visitor until proxy.ts clears the session.
    if (err instanceof SpillwayError && err.code === 'invalid_token') return 'signin';
    if (err instanceof SpillwayError && err.status === 404) return null;
    throw err;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await loadPage(pathFromParams(await params)).catch(() => null);
  if (!page || typeof page === 'string') return { robots: { index: false } };
  // Members-only pages stay out of search engines.
  return { ...(metadataFor(withSiteUrls(page)) as Metadata), ...(page.entity.access ? { robots: { index: false } } : {}) };
}

/** Sends the member on: 301 becomes 308 and 302 becomes 307. */
function follow(moved: PublicRedirect): never {
  if (moved.status === 301) permanentRedirect(moved.to);
  redirect(moved.to);
}

export default async function MemberPage({ params }: Props) {
  const path = pathFromParams(await params);
  const member = await currentMember();
  // No session: nothing here (the visitor's pages are at the path itself). Never redirect to `path`: it comes decoded from the
  // address, and /member/%2Fevil.example would send the browser to //evil.example.
  if (!member || !members) notFound();
  const moved = await redirectFor(path);
  if (moved) follow(moved);
  const page = await loadPage(path);
  if (!page) {
    // Only now the member's own list: an old link into a members-only section.
    const own = await redirectForMember(asMember(member), path);
    if (own) follow(own);
    notFound();
  }
  if (typeof page === 'string') {
    return (
      <SiteShell member={member}>
        <MembersOnly path={path} signedIn={page === 'forbidden'} membersOn />
      </SiteShell>
    );
  }
  const site = await spillway.site().catch(() => null);
  return (
    <SiteShell locale={page.locale} path={page.path} menus={page.menus} languages={pageLanguages(site, page)} member={member}>
      <SpillwayJsonLd page={page} />
      <SpillwayBlocks page={page} />
    </SiteShell>
  );
}
