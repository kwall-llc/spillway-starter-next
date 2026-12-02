import type { PublicSite } from '@spillway-cms/client';
import { searchLanguages, searchPath, searchSite } from '../lib/spillway';
import { SiteShell } from './SiteShell';

/**
 * The search page (/search, /es/search): a GET form, the published pages that match (read as a visitor, so drafts never
 * show) and a pager. With suggestions on in Spillway (Site settings → Search), public/spillway-suggest.js suggests pages
 * while visitors type.
 */
export async function SearchPage({ site, locale, q, page }: { site: PublicSite | null; locale: string; q: string; page: number }) {
  const found = await searchSite(q, locale, page);
  const action = searchPath(site, locale);
  const suggest = site?.searchSuggestions !== false;
  const pageHref = (n: number) => `${action}?q=${encodeURIComponent(q)}${n > 1 ? `&page=${n}` : ''}`;
  return (
    <SiteShell locale={locale} languages={searchLanguages(site, locale, q)}>
      <section className="search-page">
        <h1>Search</h1>
        <form className="search-form" role="search" method="get" action={action}>
          <label className="sw-visually-hidden" htmlFor="search-q">
            Search this site
          </label>
          <input id="search-q" type="search" name="q" defaultValue={q} placeholder="Search" enterKeyHint="search" {...(suggest ? { 'data-sw-suggest': '', 'data-sw-locale': locale } : {})} />
          <button type="submit">Search</button>
        </form>
        {found.error ? (
          <p role="alert">Search is not available right now. Please try again later.</p>
        ) : q ? (
          <>
            <p role="status">
              {found.total === 1 ? '1 result' : `${found.total} results`} for “{q}”
            </p>
            {found.results.length ? (
              <ol className="search-results">
                {found.results.map((r) => (
                  <li key={r.id}>
                    <h2>
                      <a href={r.href}>{r.title}</a>
                    </h2>
                    {r.snippet.length ? <p>{r.snippet.map((part, i) => (part.hit ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>))}</p> : null}
                  </li>
                ))}
              </ol>
            ) : null}
            {found.pages > 1 ? (
              <nav className="search-pager" aria-label="Result pages">
                {page > 1 ? (
                  <a href={pageHref(page - 1)} rel="prev">
                    Previous
                  </a>
                ) : null}
                <span>
                  Page {page} of {found.pages}
                </span>
                {page < found.pages ? (
                  <a href={pageHref(page + 1)} rel="next">
                    Next
                  </a>
                ) : null}
              </nav>
            ) : null}
          </>
        ) : null}
      </section>
    </SiteShell>
  );
}
