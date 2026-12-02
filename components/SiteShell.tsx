import type { ReactNode } from 'react';
import type { LanguageLink, PublicMenuItem } from '@spillway-cms/client';
import { currentPreview } from '@spillway-cms/next/server';
import { BASE_PATH, SPILLWAY_URL, STATIC, href } from '../lib/output';
import { spillway } from '../lib/spillway';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Nav } from './Nav';
import { MemberLinks } from './MemberLinks';
import { members } from '../lib/members';

/**
 * The header and footer around a page: the site name, the `main` and `footer` menus (Structure → Menus) and the language
 * switcher, in the page's language. A page passes the menus Spillway rendered with it; the search page and the 404 read
 * them for their language. It lives in the pages rather than in app/layout.tsx because a layout does not know its page.
 * With members set up, the header has Sign in, or the member's name and Sign out (`member`, given by app/member). With
 * static output, Sign in and Account go to the Spillway site's own account pages, when the site has accounts on.
 */
export async function SiteShell({ locale, menus, languages = [], member = null, children }: { locale?: string; menus?: { main?: PublicMenuItem[]; footer?: PublicMenuItem[] }; languages?: LanguageLink[]; member?: { name?: string; email?: string } | null; children: ReactNode }) {
  const preview = STATIC ? null : await currentPreview({ secret: spillway.options.previewSecret });
  const client = preview ? spillway.withPreview(preview) : spillway;
  const opts = locale ? { locale } : {};
  const [site, main, footer] = await Promise.all([
    client.site().catch(() => null),
    menus?.main ? null : client.menu('main', opts).catch(() => null),
    menus?.footer ? null : client.menu('footer', opts).catch(() => null),
  ]);
  // With static output, menu links get the base path, and links to Spillway's own paths go to the site.
  const links = STATIC ? { basePath: BASE_PATH, origin: SPILLWAY_URL } : undefined;
  return (
    <div lang={locale ?? site?.defaultLocale}>
      <header className="site-header">
        <a className="site-name" href={href('/')}>
          {site?.name ?? 'Spillway site'}
        </a>
        <Nav items={menus?.main ?? main?.items ?? []} label="Main" links={links} />
        <LanguageSwitcher links={languages.map((l) => ({ ...l, href: href(l.href) }))} />
        {STATIC ? (
          site?.accounts ? (
            <nav className="member-links" aria-label="Account">
              <a className="member-link" href={`${SPILLWAY_URL}/account/login`}>
                Sign in
              </a>
              <a className="member-link" href={`${SPILLWAY_URL}/account`}>
                Account
              </a>
            </nav>
          ) : null
        ) : members ? (
          <MemberLinks member={member} />
        ) : null}
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <Nav items={menus?.footer ?? footer?.items ?? []} label="Footer" links={links} />
        {site?.footerNote?.split('\n').map((line, i) => <p key={i}>{line}</p>)}
      </footer>
    </div>
  );
}
