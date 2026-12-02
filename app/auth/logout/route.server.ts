import { NextResponse, type NextRequest } from 'next/server';
import { memberCookieOptions } from '@spillway-cms/client/members';
import { SITE_URL } from '../../../lib/spillway';
import { members, secureCookies, SESSION_COOKIE } from '../../../lib/member-auth';

/** Sign out (a form POST from this site): the sign-in ends at Spillway too, which then sends the browser back here. */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(SITE_URL).origin && origin !== request.nextUrl.origin) return new NextResponse('Not allowed', { status: 403 });
  const session = members ? ((await members.session(request.cookies.get(SESSION_COOKIE)?.value).catch(() => null))?.session ?? null) : null;
  const to = members ? await members.signOut(session) : '/';
  const response = NextResponse.redirect(new URL(to, SITE_URL), 303);
  response.cookies.set(SESSION_COOKIE, '', memberCookieOptions(0, secureCookies));
  response.headers.set('cache-control', 'no-store');
  return response;
}
