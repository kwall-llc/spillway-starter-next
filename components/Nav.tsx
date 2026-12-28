'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { frameMenuDisclosures, frontEndUrl, type FrontEndUrlOptions, type PublicMenuItem } from '@spillway-cms/client';

/**
 * A Spillway menu (Structure → Menus) as a nested list; the item for the current page is marked. With static output,
 * `links` puts the base path on the site's pages and sends Spillway's own paths to the site. With `disclosure` (the main
 * menu), an item with sub-items is a <details> whose summary opens its links, its own link first: it opens from the keyboard
 * and works without script; with script, Escape and a click outside close it and one is open at a time.
 */
export function Nav({ items, label, links, disclosure = false }: { items: PublicMenuItem[]; label: string; links?: FrontEndUrlOptions; disclosure?: boolean }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!disclosure || !ref.current) return;
    const stop = frameMenuDisclosures(ref.current);
    return stop;
  }, [disclosure]);
  if (!items.length) return null;
  const link = (item: PublicMenuItem) => (
    <a href={links ? frontEndUrl(item.href, links) : item.href} aria-current={item.href === pathname ? 'page' : undefined} {...(item.newTab ? { target: '_blank', rel: 'noopener' } : {})}>
      {item.label}
    </a>
  );
  const list = (entries: PublicMenuItem[], open: boolean): ReactNode => (
    <ul>
      {entries.map((item) => (
        <li key={`${item.href}:${item.label}`}>
          {open && item.children?.length ? (
            <details>
              <summary>{item.label}</summary>
              {list(item.href ? [{ ...item, children: undefined }, ...item.children] : item.children, false)}
            </details>
          ) : (
            <>
              {link(item)}
              {item.children?.length ? list(item.children, false) : null}
            </>
          )}
        </li>
      ))}
    </ul>
  );
  return (
    <nav ref={ref} className="site-nav" aria-label={label}>
      {list(items, disclosure)}
    </nav>
  );
}
