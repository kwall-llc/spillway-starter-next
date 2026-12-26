import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';
import { SpillwayStyles } from '@spillway-cms/next/page';
import { currentPreview } from '@spillway-cms/next/server';
import { BASE_PATH, SPILLWAY_URL, STATIC } from '../lib/output';
import { SITE_URL, spillway } from '../lib/spillway';
import builtBrand from './spillway-brand.json';
// The brand as it was at build time (scripts/brand.mjs, run before every build): colors, fonts, type scale and spacing as
// the --sw-* variables the blocks use. Add Tailwind on top of it as README.md describes.
import './spillway-brand.css';
import './globals.css';

/**
 * How long Next keeps a page when no webhook clears it, in seconds, for every page under this layout: a missed webhook heals
 * itself. Pages that render for every request (search, a member's pages) are not kept at all. A plain number: Next reads it
 * from the source.
 */
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const site = await spillway.site().catch(() => null);
  return {
    metadataBase: new URL(SITE_URL),
    title: site?.name ?? 'Spillway site',
    ...(site?.seo.defaultDescription ? { description: site.seo.defaultDescription } : {}),
  };
}

/** The site settings and the brand, read through the preview when there is one (never with static output). */
async function loadShell() {
  const preview = STATIC ? null : await currentPreview({ secret: spillway.options.previewSecret });
  const client = preview ? spillway.withPreview(preview) : spillway;
  const [site, brand] = await Promise.all([client.site().catch(() => null), client.brand().catch(() => null)]);
  return { preview, site, brand };
}

/**
 * The document around every page: the block stylesheet, the brand, search suggestions and, in a preview, the preview
 * bar. The header and footer are components/SiteShell.tsx, which each page renders in its own language.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const { preview, site, brand } = await loadShell();
  // A brand published since the last build arrives with the brand.published webhook; inline it until the next build
  // writes it into spillway-brand.css.
  const newerBrand = brand && brand.version !== builtBrand.version ? brand.css : null;
  return (
    <html lang={site?.defaultLocale ?? 'en'}>
      <head>
        {/* The block stylesheet, so Spillway's blocks look as they do on the Spillway site. */}
        <SpillwayStyles />
        {newerBrand ? <style id="spillway-brand" dangerouslySetInnerHTML={{ __html: newerBrand }} /> : null}
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {preview ? (
          <div className="preview-bar" role="status">
            <span>Preview: you are seeing unpublished content.</span>
            <a href="/api/preview/exit">Exit preview</a>
          </div>
        ) : null}
        {children}
        {/* Search suggestions while visitors type (Site settings → Search), for the search page and the Search blocks. With
            static output the browser asks Spillway's public API itself. The script adds the list to the form, so it runs
            once React has hydrated the page (afterInteractive): run earlier, React finds markup it did not render, renders
            the page again and drops the list and the field's listeners. */}
        {site?.searchSuggestions !== false ? (
          STATIC ? (
            <Script src={`${BASE_PATH}/spillway-suggest.js`} data-sw-endpoint={`${SPILLWAY_URL}/api/search/suggest`} data-sw-base={BASE_PATH} strategy="afterInteractive" />
          ) : (
            <Script src="/spillway-suggest.js" strategy="afterInteractive" />
          )
        ) : null}
      </body>
    </html>
  );
}
