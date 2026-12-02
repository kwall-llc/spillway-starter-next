import { SiteShell } from '../components/SiteShell';
import { href } from '../lib/output';

/** The 404 page, in the site's default language. With static output it is 404.html, which the host serves for unknown paths. */
export default function NotFound() {
  return (
    <SiteShell>
      <section className="not-found">
        <h1>Page not found</h1>
        <p>
          There is no published page at this address. <a href={href('/')}>Go to the home page</a>.
        </p>
      </section>
    </SiteShell>
  );
}
