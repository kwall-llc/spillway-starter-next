import type { NextConfig } from 'next';
import { spillwayRewrites } from '@spillway-cms/next';
import { BASE_PATH, SPILLWAY_URL, STATIC } from './lib/output';

// Server output (the default): every route below app/, proxy.server.ts and the rewrites. Files named *.static.tsx are
// left out.
const server: NextConfig = {
  pageExtensions: ['server.tsx', 'server.ts', 'tsx', 'ts'],
  // Form posts (/api/forms/*) and media (/media/*) go to Spillway through this origin, so the blocks' relative URLs work.
  // The search page in each language (/es/search) is app/search with ?locale=es.
  // Do not list @puckeditor/core or @spillway-cms/blocks in serverExternalPackages: Next must bundle them with its React.
  async rewrites() {
    return [{ source: '/:locale([a-zA-Z]{2,3}-[a-zA-Z0-9]{2,8}|[a-zA-Z]{2,3})/search', destination: '/search?locale=:locale' }, ...spillwayRewrites(SPILLWAY_URL)];
  },
};

// Static output (SPILLWAY_OUTPUT=static, README.md): plain files in out/, under SPILLWAY_BASE_PATH. Files named
// *.server.ts(x) are left out, since they need a server: the API routes, sign-in, the member pages and proxy.server.ts.
// Form blocks post to Spillway, and search runs in the browser against its public API.
const staticExport: NextConfig = {
  output: 'export',
  pageExtensions: ['static.tsx', 'static.ts', 'tsx', 'ts'],
  ...(BASE_PATH ? { basePath: BASE_PATH } : {}),
};

export default async function config(): Promise<NextConfig> {
  if (!STATIC) return server;
  await checkStaticBuild();
  return staticExport;
}

/**
 * A static build reads every page from Spillway while it builds, so it stops at once, with the reason, when it cannot;
 * and it names the settings only a server uses.
 */
async function checkStaticBuild(): Promise<void> {
  if (process.env.SPILLWAY_SITE) {
    throw new Error("Static output: SPILLWAY_SITE needs SPILLWAY_TOKEN, which a static build does not use. Set SPILLWAY_URL to the site's own address instead.");
  }
  try {
    const res = await fetch(`${SPILLWAY_URL}/api/public/site`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`it answered ${res.status}`);
  } catch (err) {
    throw new Error(`Static output: the build reads every page from Spillway, and ${SPILLWAY_URL} could not be read (${err instanceof Error ? err.message : String(err)}). Check SPILLWAY_URL.`);
  }
  if (process.env.SPILLWAY_TOKEN) console.warn('[spillway] static output: SPILLWAY_TOKEN is not used. The build reads what Spillway shows a visitor; previews need server output.');
  if (process.env.SPILLWAY_MEMBERS_CLIENT_ID) console.warn("[spillway] static output: SPILLWAY_MEMBERS_CLIENT_ID is not used. Members sign in on the Spillway site; signing in here needs server output.");
}
