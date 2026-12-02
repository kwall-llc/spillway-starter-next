import { cookies } from 'next/headers';
import { createClient, type SpillwayClient } from '@spillway-cms/client';
import { memberClient, type MemberSession } from '@spillway-cms/client/members';
import { SPILLWAY_URL } from './spillway';
import { members, SESSION_COOKIE } from './member-auth';

export { members, secureCookies, sessionCookieOptions } from './member-auth';

/** The signed-in member of this request, or null. proxy.ts has already refreshed the session; this only reads it. */
export async function currentMember(): Promise<MemberSession | null> {
  if (!members) return null;
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return (await members.session(value).catch(() => null))?.session ?? null;
}

/** Spillway as the member sees it: their access token, and never Next's shared data cache. */
export function asMember(session: MemberSession): SpillwayClient {
  const base = createClient({ baseUrl: SPILLWAY_URL, fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) });
  return memberClient(base, session);
}
