import { NextResponse, type NextRequest } from 'next/server';
import { MEMBER_SESSION_MAX_AGE, memberCookieOptions } from '@spillway-cms/client/members';
import { members, secureCookies, SESSION_COOKIE } from './lib/member-auth';

/**
 * Members (README.md, Members). A request with a member session cookie is refreshed here when its access token is about to
 * expire (the new cookie goes to the browser and to the page), and a page request is rewritten to app/member, which renders
 * with the member's own access token. A session the provider ended is cleared, and the visitor gets the static pages.
 */
export async function proxy(request: NextRequest) {
  const raw = request.cookies.get(SESSION_COOKIE)?.value;
  if (!members || !raw) return NextResponse.next();
  const path = request.nextUrl.pathname;
  const current = await members.session(raw).catch(() => undefined);
  if (current === undefined) return NextResponse.next(); // Spillway did not answer: try again on the next request
  const headers = new Headers(request.headers);
  const cookie = current?.sessionCookie ?? '';
  headers.set('cookie', request.cookies.getAll().map((c) => `${c.name}=${c.name === SESSION_COOKIE ? cookie : c.value}`).filter((c) => !c.endsWith('=')).join('; '));
  // The search page is the same for everyone; every other page renders as the member.
  const isPage = current && !/^\/([a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?\/)?search\/?$/.test(path);
  const url = request.nextUrl.clone();
  if (isPage) url.pathname = `/member${path === '/' ? '' : path}`;
  const response = isPage ? NextResponse.rewrite(url, { request: { headers } }) : NextResponse.next({ request: { headers } });
  if (!current) response.cookies.set(SESSION_COOKIE, '', { ...memberCookieOptions(0, secureCookies) });
  else if (current.refreshed) response.cookies.set(SESSION_COOKIE, current.sessionCookie, memberCookieOptions(MEMBER_SESSION_MAX_AGE, secureCookies));
  response.headers.set('cache-control', 'private, no-store');
  return response;
}

// Pages only: not the API routes, sign-in routes, Next's own files, media or files with an extension.
export const config = { matcher: ['/((?!api/|auth/|member(?:/|$)|_next/|media/|.*\\.[a-zA-Z0-9]{1,8}$).*)'] };
