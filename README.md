# spillway-starter-next

A Next.js (App Router) front end on a [Spillway CMS](https://spillwaycms.com) site, made with `create-spillway`. Editors keep working in Spillway's admin; this app renders the published pages with Spillway's own block library, and updates within seconds of a publish.

## Set up

1. Install and start it. `npm ci` installs the exact versions `package-lock.json` pins, the ones this starter was tested with; `npm install` when you add or update a package. The lockfile is npm's: pnpm, yarn or bun would resolve fresh versions without the pinning.

   ```bash
   npm ci
   npm run dev        # http://localhost:3001
   ```

2. Check `.env.local` (written for you; `.env.example` explains every value). `SPILLWAY_URL` is your Spillway site's address. The webhook and preview secrets were generated for you; keep the file out of version control.
3. In Spillway, under **Site settings → Notifications**, add a rule with the channel **Webhook** for each of the events published, unpublished, deleted, menu changed, redirects changed, site settings changed and brand published (`entity.published`, `entity.unpublished`, `entity.deleted`, `menu.updated`, `redirects.updated`, `site.updated`, `brand.published`), all pointing at `https://<this front end>/api/revalidate` with the secret `SPILLWAY_WEBHOOK_SECRET`. **Test send** on a rule should show as delivered in the **Outbox** below the rules. If you gave `create-spillway` the address this front end will have (`--deploy-url`) and a token with `site.settings`, it added these rules for you; check them there.
4. For draft previews, create an API token under the account menu → **API tokens** with `content.view_drafts` and set it as `SPILLWAY_TOKEN`. Release share links work without it.

## What is in it

| File | What it does |
| --- | --- |
| `lib/spillway.ts` | The server-side client (`createSpillwayClient`): every read is tagged in Next's cache. Redirect matching and canonical links on `SITE_URL` |
| `lib/output.ts` | Server or static output (`SPILLWAY_OUTPUT`), the base path, and `href()` for links with static output |
| `app/[[...slug]]/page.server.tsx` | Every published path, prerendered at build time (`generateStaticParams`), new paths rendered on demand; the blocks, JSON-LD and metadata (title, description, canonical, hreflang, Open Graph) from Spillway; Spillway's redirects first; a 404 for unknown paths |
| `app/search/page.server.tsx` | The search page at `/search`, rendered for each request; `next.config.ts` rewrites `/es/search` and the other languages' search pages to it |
| `components/SearchPage.tsx`, `components/LanguageSwitcher.tsx` | The search page, and the language switcher |
| `app/api/search/suggest/route.server.ts`, `public/spillway-suggest.js` | Search suggestions while visitors type |
| `app/layout.tsx` | How long pages are kept without a webhook (`revalidate`), and the document: the block stylesheet, the brand, search suggestions and, in a preview, the preview bar |
| `components/SiteShell.tsx` | The header and footer each page renders in its language: the site name, the `main` and `footer` menus (Structure → Menus), the language switcher |
| `app/api/revalidate/route.server.ts` | The webhook target: verifies `X-Spillway-Signature` and revalidates the paths and tags the event touched (`affectedByWebhook`) |
| `app/api/preview/route.server.ts`, `exit/route.server.ts` | Draft mode from a release share link or `?preview=1&secret=`, and back |
| `app/sitemap.ts`, `app/robots.ts` | `/sitemap.xml` from the published paths, without pages hidden from search engines, `/robots.txt` |
| `next.config.ts` | Rewrites `/api/forms/*` and `/media/*` to Spillway, so the Form block and media work from this origin, and each language's search page to `app/search`; with static output, the export to `out/` |
| `app/[[...slug]]/page.static.tsx`, `components/StaticSearchPage.tsx`, `public/spillway-search.js` | Static output only: every page, redirect and search page as a file, the search results read in the browser |
| `scripts/brand.mjs` | Writes the brand stylesheet (`app/spillway-brand.css`) with `@spillway-cms/brand`; runs before every build |
| `scripts/static-cache.mjs` | Static output only: empties `.next/cache/fetch-cache`, which a static build does not use again; runs before every build |
| `scripts/static-media.mjs` | Static output only: copies the media the pages use into `out/media` with `@spillway-cms/client/static-media`; runs after every build |

## The cache

Pages are kept in Next's cache until a webhook clears them (`app/api/revalidate`): the next visitor then gets the new page. `export const revalidate = 300` in `app/layout.tsx` (and in `app/sitemap.ts`) also ends a copy after five minutes, so a missed webhook heals itself: Next answers the first visit after that time with the copy it has and renders the page anew for the visits after it. Change the number there; it has to stay a plain number. Search and a signed-in member's pages render for every request and are not kept.

## Search

`/search` (and `/es/search` and so on, on a site with several languages) is the search page: the published pages that match, ten a page, read from Spillway's search without `SPILLWAY_TOKEN`, so drafts never show. Spillway's Search block sends visitors there. While visitors type, `public/spillway-suggest.js` suggests pages from this site's `/api/search/suggest`, unless suggestions are off under **Site settings → Search**.

## Languages

On a site with more than one language (**Site settings → Languages**), every language but the default lives under its prefix (`/es/about`), as on Spillway, and the header has a language switcher: each language links to the translation of the page, or to that language's home page when the page has none. The menus and the search page follow the page's language, which the header and the page carry as `lang`; `<html lang>` is the site's default language, since app/layout.tsx does not know the page. The links come from `languageLinks` in `@spillway-cms/client` (`lib/spillway.ts`).

## Members

Members of the Spillway site sign in on this front end through the site's own OpenID Connect provider, and see the pages only members (or members of their groups) may see. Sign-up, password resets and two-step sign-in stay on Spillway's account pages, which send the member back here.

1. In Spillway, turn on accounts (Site settings → Accounts) and, under **Front ends**, add this front end: a public front end, with `<SITE_URL>/auth/callback` as its redirect URI and `<SITE_URL>/` as its post-logout redirect URI (`http://localhost:3001/auth/callback` and `http://localhost:3001/` while you develop). A confidential front end also gets a secret, shown once.
2. Set `SPILLWAY_MEMBERS_CLIENT_ID` (and `SPILLWAY_MEMBERS_CLIENT_SECRET` for a confidential front end) in the env file. `MEMBER_SESSION_SECRET` seals the session cookie; create-spillway wrote a random one. `SPILLWAY_URL` must be the site's own address, the provider's issuer.
3. Restart. The header has **Sign in**; a members-only page asks visitors to sign in, and shows a member what Spillway shows them.

A redirect from or to a members-only page is in Spillway's list only for those who may see it. A signed-in member who follows such an old link is sent on: when there is no page at the address, their list is read with their own access token, and never cached. A visitor gets the not-found page, unless `SPILLWAY_TOKEN` has the permission `content.view_members`; then they are sent on, and the page asks them to sign in.

The session is one `HttpOnly` cookie, sealed with `MEMBER_SESSION_SECRET`, holding the member's tokens; the browser cannot read it, and over https it is named `__Host-spillway_member`, so no other site, not even a sibling subdomain, can plant one. `proxy.server.ts` refreshes the session when its access token is about to expire and sends a signed-in member's page requests to `app/member`, which reads Spillway with the member's own access token and is never cached; visitors keep the static pages. The routes are `app/auth/login`, `app/auth/callback` and `app/auth/logout`; `lib/member-auth.ts` and `lib/members.ts` hold the rest. Sign out ends the sign-in at Spillway too. The flow is `@spillway-cms/client/members`: the authorization code flow with PKCE, `state` and `nonce`, and the ID token checked against the site's keys, with no other dependency.

## Previews

- **A release share link**: `/api/preview?path=/about&release=<release id>&token=<share token>`. Spillway checks the token.
- **The latest drafts**: `/api/preview?path=/about&preview=1&secret=<SPILLWAY_PREVIEW_SECRET>`, read through `SPILLWAY_TOKEN`.

Both turn on draft mode and show the preview bar; **Exit preview** (`/api/preview/exit`) turns it off.

## The brand

`app/spillway-brand.css` holds the brand as Spillway publishes it (colors, fonts, type scale, spacing as `--sw-*` variables). `npm run brand` refreshes it, and every build does. When someone publishes a brand change, the `brand.published` webhook revalidates the pages and the layout inlines the new brand until the next build writes it; set `DEPLOY_HOOK_URL` to have that webhook start the build.

With Tailwind v4, install `tailwindcss` and `@tailwindcss/postcss`, write `brandStylesheet(brand, { tailwind: 'v4' })` in `scripts/brand.mjs` and import `spillway-brand.css` after `@import "tailwindcss";`: `bg-primary`, `text-primary-700`, `font-heading` and `rounded-brand` then follow the brand.

## Deploy

Any host that runs Next.js with a server works (Vercel, Netlify, a container with `npm run build && npm start`). Set the variables from `.env.example` there, with `SITE_URL` the public address, then point the webhook rules at it. Spillway serves the media and receives the form posts; this app proxies both.

## Static output

With `SPILLWAY_OUTPUT=static`, `npm run build` writes plain files to `out/` (Next's static export) for a host that only serves files, such as a host that builds the front end and publishes what the build writes:

```bash
SPILLWAY_OUTPUT=static SPILLWAY_BASE_PATH=/site npm run build   # SPILLWAY_BASE_PATH is optional
npx serve out                                                    # look at it locally
```

Every page is read from Spillway while it builds, as a visitor sees it: one file for each published path (`about.html`, `es/about.html`), for each redirect in Spillway (a page that sends the browser on), for each language's search page, and `404.html` for the rest. The files stay as the build wrote them: there is no server to answer a webhook, and no time after which a page is read again. A page published, changed, unpublished or deleted later, and a change of who may see a page, show with the next build. Each build reads all of it again, also where the host keeps `.next/cache` between builds: `lib/spillway.ts` sends a header of its own with every static build (`x-spillway-build`). So let every change start one: point all the webhook rules at your host's deploy hook instead of `/api/revalidate`. Where a change should show within seconds, use server output. The build stops with the reason when Spillway cannot be read, rather than writing a site without pages. It does not use `SPILLWAY_TOKEN`, and `SPILLWAY_SITE` needs it, so set `SPILLWAY_URL` to the site's own address. A locked site (Site settings → Site lock) answers a build only with a lock pass, a short-lived credential that reads the public API and media as a visitor of the open site would and nothing else: Spillway's hosted front ends give each build one in `SPILLWAY_LOCK_PASS`, and every read of the build sends it. Elsewhere, a person with Site settings can make one with `POST /api/site/lock/passes`.

What changes:

- **Files named `*.server.ts` and `*.server.tsx` are left out** (`pageExtensions` in `next.config.ts`), since they need a server: `/api/revalidate`, `/api/preview`, `/api/search/suggest`, the sign-in routes under `app/auth`, the member pages in `app/member` and `proxy.server.ts`. The `*.static.tsx` files are used only here. Keep that naming for routes of your own that need a server.
- **`SPILLWAY_BASE_PATH`**: the path the site is served under (`/site`). Next's `basePath` puts it on its own files; `href()` in `lib/output.ts` and `<SpillwayBlocks links>` put it on the menus, the language switcher and the links in Spillway's blocks. `SITE_URL` is the address with or without it.
- **Forms post to Spillway**, since there is no proxy: `<SpillwayBlocks links>` points the Form block, and any link to Spillway's own paths (`/account`, `/media`), at `SPILLWAY_URL`. Spillway answers those posts from any origin. With `SPILLWAY_FORMS=same-origin` the forms post to this front end's own `/api/forms/<key>/submit` instead, for a host that forwards those posts to the site: Spillway's hosted front ends set it for every build, and their edge forwards the posts (a locked site's too, for a visitor who entered its password). A CAPTCHA's site key (Site settings → Forms) must list the front end's hostname as well as the site's: Cloudflare Turnstile, hCaptcha and reCAPTCHA refuse a widget on a hostname their key does not name.
- **Media are copied into the build.** Once every page is written, `scripts/static-media.mjs` (`postbuild`) fetches each image, file and font the pages use from Spillway once (with the lock pass, when there is one, and only from `SPILLWAY_URL`), saves it under `out/media/<id>/<file>` (a resized copy under `out/media/<id>/_<size>/<file>`) and points the pages at the copy, under the base path. The front end then serves its own media, so they show on a locked site too, behind the front end's own password. Only passive types are copied (PNG, JPEG, GIF, WebP and AVIF images, MP4 and WebM video, sound, PDF and fonts), each named with the extension of the type Spillway sent, and SVG images of up to 1 MB once they are cleaned (scripts, links and references to other hosts taken out); anything else (an SVG that cannot be cleaned, HTML, XML, scripts, stylesheets, other files), a file over `SPILLWAY_STATIC_MEDIA_MAX_MB` (50), files past the run's budgets (`SPILLWAY_STATIC_MEDIA_MAX_TOTAL_MB`, 500 in all; `SPILLWAY_STATIC_MEDIA_MAX_FILES`, 2,000; `SPILLWAY_STATIC_MEDIA_DEADLINE_SECONDS`, 900) and one Spillway does not serve stay at Spillway's address, with a warning in the build log. `SPILLWAY_STATIC_MEDIA=remote` keeps every one at Spillway's address. A changed image appears with the next build.
- **Search runs in the browser.** `public/spillway-suggest.js` asks Spillway's public `GET /api/search/suggest` for suggestions, and `public/spillway-search.js` shows the results on the search page from `GET /api/search`; Spillway lets any origin read both, and they show published pages only. Without JavaScript, the search page links to the search on the Spillway site.
- **Members sign in on the Spillway site.** Members-only pages are not in the build (the public API leaves them out). On a site with accounts on (Site settings → Accounts), the header links **Sign in** and **Account** to the site's own account pages, and a members-only page links to the site's sign-in, which returns to that page on the site.
- **Blocks that read the address** (a Collection's filters and pager, a calendar's month) show their first view: a file is the same for every query string.
- **Previews stay with Spillway**: the admin's Preview and release share links show Spillway's own render.

See [the headless docs](https://github.com/kwall-llc/spillway-cms/blob/main/docs/adapters.md) for the API and the adapters.
