'use client';

import { usePathname } from 'next/navigation';
import { frontEndUrl, type FrontEndUrlOptions, type PublicMenuItem } from '@spillway-cms/client';

/**
 * A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. With static output,
 * `links` puts the base path on the site's pages and sends Spillway's own paths to the site.
 */
export function Nav({ items, label, links }: { items: PublicMenuItem[]; label: string; links?: FrontEndUrlOptions }) {
  const pathname = usePathname();
  if (!items.length) return null;
  const list = (entries: PublicMenuItem[]) => (
    <ul>
      {entries.map((item) => {
        const current = item.href === pathname;
        return (
          <li key={`${item.href}:${item.label}`}>
            <a href={links ? frontEndUrl(item.href, links) : item.href} aria-current={current ? 'page' : undefined} {...(item.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
              {item.label}
            </a>
            {item.children?.length ? list(item.children) : null}
          </li>
        );
      })}
    </ul>
  );
  return (
    <nav className="site-nav" aria-label={label}>
      {list(items)}
    </nav>
  );
}
