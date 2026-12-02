import { NextResponse, type NextRequest } from 'next/server';
import { MemberAuthError, memberCookieOptions } from '@spillway-cms/client/members';
import { SITE_URL } from '../../../lib/spillway';
import { members, secureCookies, sessionCookieOptions, SESSION_COOKIE, FLOW_COOKIE } from '../../../lib/member-auth';

/** Back from the Spillway site: the code becomes the member's session cookie, then the page they were going to. */
export async function GET(request: NextRequest) {
  if (!members) return new NextResponse('Members are not set up on this site.', { status: 404 });
  try {
    const { sessionCookie, returnTo } = await members.callback(request.url, request.cookies.get(FLOW_COOKIE)?.value);
    const response = NextResponse.redirect(new URL(returnTo, SITE_URL), 303);
    response.cookies.set(SESSION_COOKIE, sessionCookie, sessionCookieOptions());
    response.cookies.set(FLOW_COOKIE, '', memberCookieOptions(0, secureCookies));
    response.headers.set('cache-control', 'no-store');
    return response;
  } catch (err) {
    const message = err instanceof MemberAuthError ? err.message : 'Signing in did not work. Try again.';
    return new NextResponse(`<!doctype html><title>Sign in</title><p>${message.replace(/[<&]/g, '')}</p><p><a href="/auth/login">Sign in again</a></p>`, { status: 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
}
