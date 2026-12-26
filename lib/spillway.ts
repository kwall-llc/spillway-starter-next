import { createSpillwayClient } from '@spillway-cms/next';
import { languageLinks, localizedPath, type LanguageLink, type PublicRedirect, type PublicRender, type PublicSite, type SpillwayClient } from '@spillway-cms/client';
import { SITE_URL, SPILLWAY_URL, STATIC } from './output';

export { SITE_URL, SPILLWAY_URL };

/**
 * One server-side client for the whole app. Every read goes through Next's data cache under tags (`spillway`,
 * `spillway:path:/about`, `spillway:menu:main`, ...) that app/api/revalidate clears when Spillway says something changed.
 * The token stays on the server: never import this file from a client component. A static build reads what the public
 * API shows a visitor, without the token (next.config.ts says so when one is set).
 */
export const spillway = createSpillwayClient({
  baseUrl: SPILLWAY_URL,
  token: (!STATIC && process.env.SPILLWAY_TOKEN) || undefined,
  site: (!STATIC && process.env.SPILLWAY_SITE) || undefined,
  // A locked site: the host gives a static build a short-lived lock pass that reads only what a visitor of the open site sees.
  // Sent as a header (not the client's lockPass option), so this file works with @spillway-cms packages from before it.
  // Next keeps what a build read in .next/cache for the next one, and finds it by address and headers: with a header of its own,
  // every static build reads each page as it is now.
  headers: STATIC ? { 'x-spillway-build': String(Date.now()), ...(process.env.SPILLWAY_LOCK_PASS ? { 'x-spillway-lock-pass': process.env.SPILLWAY_LOCK_PASS } : {}) } : undefined,
  // Checks /api/preview?preview=1 and signs the draft preview cookie, which the pages verify with it. Server only.
  previewSecret: (!STATIC && process.env.SPILLWAY_PREVIEW_SECRET) || undefined,
});

/** Redirect matching as Spillway does it: case-insensitive, without a trailing slash or a query. */
export function normalizePath(raw: string): string {
  let p = raw;
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep it as it is; a malformed escape never matches a stored path
  }
  const q = p.indexOf('?');
  if (q >= 0) p = p.slice(0, q);
  p = p.replace(/\/{2,}/g, '/').toLowerCase();
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1) p = p.replace(/\/+$/, '');
  return p;
}

/** The redirect from `path` in Spillway's list (Marketing → Redirects), if there is one. */
export function matchRedirect(list: PublicRedirect[], path: string): PublicRedirect | undefined {
  const want = normalizePath(path);
  return list.find((r) => normalizePath(r.from) === want);
}

/** Spillway's redirects, cached and revalidated like everything else. An older Spillway without the list gives none. */
export async function redirectFor(path: string): Promise<PublicRedirect | undefined> {
  try {
    return matchRedirect(await spillway.redirects(), path);
  } catch {
    return undefined;
  }
}

/**
 * The redirect from `path` for a signed-in member, whose client (`asMember` in ./members, never cached) is also told of the
 * redirects into and out of members-only sections. Asked only when there is no page at `path`, and no redirect in the shared list.
 */
export async function redirectForMember(client: SpillwayClient, path: string): Promise<PublicRedirect | undefined> {
  try {
    return matchRedirect(await client.redirects(), path);
  } catch {
    return undefined;
  }
}

/** A URL on the Spillway site rewritten onto this front end (canonical links and alternates name the site's pages). */
export function onSite(href: string | undefined, origin: string): string | undefined {
  if (!href || !origin) return href;
  return href === origin || href.startsWith(`${origin}/`) ? SITE_URL + href.slice(origin.length) : href;
}

/** The page with its canonical link and hreflang alternates pointing at this front end instead of Spillway. */
export function withSiteUrls(page: PublicRender): PublicRender {
  const origin = page.site.origin;
  return {
    ...page,
    seo: {
      ...page.seo,
      ...(page.seo.canonical ? { canonical: onSite(page.seo.canonical, origin) } : {}),
      alternates: page.seo.alternates.map((a) => ({ ...a, href: onSite(a.href, origin) ?? a.href })),
    },
  };
}

// ---------- Locales and search ----------

/** The language switcher for a page: its translations, or each language's home page. Empty for a site with one locale. */
export function pageLanguages(site: PublicSite | null, page: PublicRender): LanguageLink[] {
  return site ? languageLinks(site, { locale: page.locale, path: page.path, alternates: page.seo.alternates }) : [];
}

/** The language switcher on the search page: the search page of each language, with the same words. */
export function searchLanguages(site: PublicSite | null, locale: string, q: string): LanguageLink[] {
  if (!site) return [];
  return languageLinks(site, { locale, alternates: [] }).map((l) => ({ ...l, href: `${localizedPath(site, l.locale, '/search')}${q ? `?q=${encodeURIComponent(q)}` : ''}`, translated: true }));
}

/** The search page in a locale. */
export function searchPath(site: PublicSite | null, locale: string): string {
  return site ? localizedPath(site, locale, '/search') : '/search';
}

/** Search and suggestions read as a visitor: without the token, which would also find drafts. */
export const visitor = spillway.with({ token: undefined, site: undefined });

/** One search result: the page and the passage that matched, with the matched words marked. */
export interface SearchHit {
  id: string;
  title: string;
  href: string;
  snippet: { text: string; hit: boolean }[];
}

/** Spillway marks the matched words in a search snippet «like this»; the parts, for a <mark> around each match. */
export function snippetParts(snippet: string): SearchHit['snippet'] {
  const parts: SearchHit['snippet'] = [];
  for (const [i, text] of snippet.split(/[«»]/).entries()) if (text) parts.push({ text, hit: i % 2 === 1 });
  return parts;
}

/** The published pages matching `q` in `locale`, ten a page; `error` when Spillway could not answer. */
export async function searchSite(q: string, locale: string, page: number): Promise<{ results: SearchHit[]; total: number; pages: number; error?: string }> {
  if (!q) return { results: [], total: 0, pages: 0 };
  try {
    const found = await visitor.search(q, { locale, page, limit: 10 });
    const results = found.items.filter((r) => r.path).map((r) => ({ id: r.id, title: r.title, href: r.path!, snippet: snippetParts(r.snippet) }));
    return { results, total: found.total, pages: Math.ceil(found.total / (found.limit || 10)) };
  } catch (err) {
    return { results: [], total: 0, pages: 0, error: err instanceof Error ? err.message : String(err) };
  }
}
