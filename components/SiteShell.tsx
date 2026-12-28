import type { ReactNode } from 'react';
import { footerMenuItems, frameLayout, type FrameButtonLink, type LanguageLink, type PublicMenuItem } from '@spillway-cms/client';
import { currentPreview } from '@spillway-cms/next/server';
import { SpillwayFrame } from '@spillway-cms/next/page';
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
 * Brand → Header and footer → Layout (site.frame) arranges them: data-layout on the header and the footer, the top bar of
 * utility links, the header's button and the footer's call-to-action band (docs: theming.md, Layouts). An area that is a layout
 * of rows and blocks (site.frame.<area>.mode) is drawn by Spillway itself with <SpillwayFrame> (docs: adapters.md), its styles
 * and scripts with it.
 */
export async function SiteShell({ locale, path = '/', menus, languages = [], member = null, children }: { locale?: string; path?: string; menus?: { main?: PublicMenuItem[]; footer?: PublicMenuItem[] }; languages?: LanguageLink[]; member?: { name?: string; email?: string } | null; children: ReactNode }) {
  const preview = STATIC ? null : await currentPreview({ secret: spillway.options.previewSecret });
  const client = preview ? spillway.withPreview(preview) : spillway;
  const opts = locale ? { locale } : {};
  const [site, main, footer, utility] = await Promise.all([
    client.site().catch(() => null),
    menus?.main ? null : client.menu('main', opts).catch(() => null),
    menus?.footer ? null : client.menu('footer', opts).catch(() => null),
    client.menu('utility', opts).catch(() => null),
  ]);
  // With static output, menu links get the base path, and links to Spillway's own paths go to the site.
  const links = STATIC ? { basePath: BASE_PATH, origin: SPILLWAY_URL } : undefined;
  const layout = frameLayout(site);
  // A header or footer that is a layout comes as Spillway draws it, for this path and language.
  const asLayout = { header: site?.frame?.header?.mode === 'layout', footer: site?.frame?.footer?.mode === 'layout' };
  const frame = asLayout.header || asLayout.footer ? await client.frame(path, { html: true, ...opts }).catch(() => null) : null;
  const frameLinks = STATIC ? { basePath: BASE_PATH } : undefined;
  const topBar = layout.header === 'top-bar' ? (utility?.items ?? []).filter((i) => i.href) : [];
  const button = (b: FrameButtonLink) => (
    <a className={`site-cta site-cta--${b.style}`} href={href(b.href)} {...(b.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
      {b.label}
    </a>
  );
  return (
    <div lang={locale ?? site?.defaultLocale}>
      {asLayout.header && frame?.html?.header ? <SpillwayFrame area="header" source={frame} links={frameLinks} /> : (<>
      {topBar.length ? (
        <nav className="site-topbar" aria-label="Utility">
          <ul>
            {topBar.map((i) => (
              <li key={`${i.href}:${i.label}`}>
                <a href={href(i.href)} {...(i.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
                  {i.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <header className="site-header" data-layout={layout.header}>
        <a className="site-name" href={href('/')}>
          {site?.name ?? 'Spillway site'}
        </a>
        <Nav items={menus?.main ?? main?.items ?? []} label="Main" links={links} disclosure />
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
        {layout.cta ? button(layout.cta) : null}
      </header>
      </>)}
      <main id="main">{children}</main>
      {asLayout.footer && frame?.html?.footer ? <SpillwayFrame area="footer" source={frame} links={frameLinks} /> : (
      <footer className="site-footer" data-layout={layout.footer}>
        {layout.band ? (
          <div className="site-band">
            <div>
              <h2 className="site-band__heading">{layout.band.heading}</h2>
              {layout.band.text ? <p>{layout.band.text}</p> : null}
            </div>
            {button(layout.band.cta)}
          </div>
        ) : null}
        <Nav items={footerMenuItems(menus?.footer ?? footer?.items ?? [], layout)} label="Footer" links={links} />
        {site?.footerNote?.split('\n').map((line, i) => <p key={i}>{line}</p>)}
      </footer>
      )}
    </div>
  );
}
