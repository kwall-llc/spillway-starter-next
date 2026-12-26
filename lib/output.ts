import { formsMode, frontEndUrl, normalizeBasePath } from '@spillway-cms/client';

/**
 * How this front end is built (README.md, Static output). By default it is a Next.js server: pages render on request,
 * the webhook revalidates them, members sign in here and previews work. With `SPILLWAY_OUTPUT=static`, `next build`
 * writes plain files to out/ for any static host instead: the routes in files named `*.server.ts(x)` are left out
 * (next.config.ts), the `*.static.tsx` ones are used, and every page is read from Spillway at build time.
 */
const output = (process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase();
if (output && output !== 'server' && output !== 'static') {
  throw new Error(`SPILLWAY_OUTPUT is "${process.env.SPILLWAY_OUTPUT}": set it to static for plain files, or leave it out (server) for a Next.js server.`);
}

/** True for a static build (`SPILLWAY_OUTPUT=static`). */
export const STATIC = output === 'static';

/** The Spillway site (SPILLWAY_URL in .env.local). */
export const SPILLWAY_URL = (process.env.SPILLWAY_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** With static output, the path this front end is served under (`SPILLWAY_BASE_PATH=/site`); '' for the root. */
export const BASE_PATH = STATIC ? normalizeBasePath(process.env.SPILLWAY_BASE_PATH) : '';

/**
 * With static output, where the Form block posts (`SPILLWAY_FORMS`): to the Spillway site (the default), or `same-origin` for a
 * host that forwards `/api/forms/*` to the site itself, as Spillway's hosted front ends do (it sets this for every build).
 */
export const FORMS = STATIC ? formsMode(process.env.SPILLWAY_FORMS) : 'site';

/** This front end's own address with its base path, for canonical links, the sitemap and robots.txt. */
export const SITE_URL = withBase((process.env.SITE_URL || 'http://localhost:3001').replace(/\/+$/, ''));

function withBase(url: string): string {
  return BASE_PATH && !url.endsWith(BASE_PATH) ? `${url}${BASE_PATH}` : url;
}

/**
 * A link on this front end: with static output, a page's path gets the base path and Spillway's own paths (the account
 * area, media, form posts) go to the Spillway site, which has no proxy here. With server output it is unchanged.
 */
export function href(path: string): string {
  return STATIC ? frontEndUrl(path, { basePath: BASE_PATH, origin: SPILLWAY_URL, forms: FORMS }) : path;
}
