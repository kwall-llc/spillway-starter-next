import { NextResponse } from 'next/server';
import { MEMBER_FLOW_MAX_AGE, memberCookieOptions } from '@spillway-cms/client/members';
import { members, secureCookies, FLOW_COOKIE } from '../../../lib/member-auth';

/** Sign in: off to the Spillway site's sign-in, coming back to /auth/callback and then to ?returnTo= (a path here). */
export async function GET(request: Request) {
  if (!members) return new NextResponse('Members are not set up on this site.', { status: 404 });
  const returnTo = new URL(request.url).searchParams.get('returnTo') ?? '/';
  const { url, flowCookie } = await members.signIn({ returnTo });
  const response = NextResponse.redirect(url, 302);
  response.cookies.set(FLOW_COOKIE, flowCookie, memberCookieOptions(MEMBER_FLOW_MAX_AGE, secureCookies));
  response.headers.set('cache-control', 'no-store');
  return response;
}
