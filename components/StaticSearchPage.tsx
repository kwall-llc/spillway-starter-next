import type { PublicSite } from '@spillway-cms/client';
import Script from 'next/script';
import { BASE_PATH, SPILLWAY_URL, href } from '../lib/output';
import { searchLanguages, searchPath } from '../lib/spillway';
import { SiteShell } from './SiteShell';

/**
 * The search page with static output (/search, /es/search): the same form as components/SearchPage.tsx, with the results
 * read in the browser from Spillway's public search (`GET /api/search`, published pages only) by public/spillway-search.js,
 * loaded once the page has hydrated. Without JavaScript, a link searches on the Spillway site instead.
 */
export async function StaticSearchPage({ site, locale }: { site: PublicSite | null; locale: string }) {
  const action = searchPath(site, locale);
  const suggest = site?.searchSuggestions !== false;
  return (
    <SiteShell locale={locale} languages={searchLanguages(site, locale, '')}>
      <section className="search-page">
        <h1>Search</h1>
        <form className="search-form" role="search" method="get" action={href(action)}>
          <label className="sw-visually-hidden" htmlFor="search-q">
            Search this site
          </label>
          <input id="search-q" type="search" name="q" placeholder="Search" enterKeyHint="search" {...(suggest ? { 'data-sw-suggest': '', 'data-sw-locale': locale } : {})} />
          <button type="submit">Search</button>
        </form>
        <div data-sw-search-results="" data-sw-endpoint={`${SPILLWAY_URL}/api/search`} data-sw-locale={locale} data-sw-base={BASE_PATH} />
        <noscript>
          <p>
            Searching here needs JavaScript. <a href={`${SPILLWAY_URL}${action}`}>Search on the site</a> instead.
          </p>
        </noscript>
        {/* After hydration, like the suggestions in app/layout.tsx: the results it writes into the box would otherwise make
            React render the page again and drop them. */}
        <Script src={`${BASE_PATH}/spillway-search.js`} strategy="afterInteractive" />
      </section>
    </SiteShell>
  );
}
