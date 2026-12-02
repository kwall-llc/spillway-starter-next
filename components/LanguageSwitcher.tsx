import type { LanguageLink } from '@spillway-cms/client';

/** One link per site language: the page's translation, or that language's home page. Nothing for a site with one locale. */
export function LanguageSwitcher({ links }: { links: LanguageLink[] }) {
  if (!links.length) return null;
  return (
    <nav className="language-switcher" aria-label="Language">
      <ul>
        {links.map((l) => (
          <li key={l.locale}>
            <a href={l.href} hrefLang={l.locale} lang={l.locale} aria-current={l.current ? 'true' : undefined}>
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
