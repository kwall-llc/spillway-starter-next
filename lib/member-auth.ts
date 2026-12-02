import { MEMBER_SESSION_MAX_AGE, createMemberAuth, memberCookieNames, memberCookieOptions, type MemberAuth } from '@spillway-cms/client/members';

// Read here rather than from ./spillway, so proxy.ts stays small.
const SPILLWAY_URL = (process.env.SPILLWAY_URL || 'http://localhost:3000').replace(/\/+$/, '');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3001').replace(/\/+$/, '');

/**
 * Members (README.md, Members): sign-in through the Spillway site's OpenID Connect provider, with the front end registered
 * under Site settings → Accounts → Front ends. On while SPILLWAY_MEMBERS_CLIENT_ID and MEMBER_SESSION_SECRET are set.
 *
 * The session is one cookie, sealed with MEMBER_SESSION_SECRET and HttpOnly: the browser carries it and cannot read it.
 * proxy.ts refreshes it and sends a signed-in member's page requests to app/member, which reads Spillway with the member's
 * own access token, so members-only pages render for them; everyone else gets the static pages.
 */
export const members: MemberAuth | null =
  process.env.SPILLWAY_MEMBERS_CLIENT_ID && process.env.MEMBER_SESSION_SECRET
    ? createMemberAuth({
        issuer: SPILLWAY_URL,
        clientId: process.env.SPILLWAY_MEMBERS_CLIENT_ID,
        clientSecret: process.env.SPILLWAY_MEMBERS_CLIENT_SECRET || undefined,
        redirectUri: `${SITE_URL}/auth/callback`,
        postLogoutRedirectUri: `${SITE_URL}/`,
        secret: process.env.MEMBER_SESSION_SECRET,
      })
    : null;

/** Cookies are Secure when the front end is served over https. */
export const secureCookies = SITE_URL.startsWith('https://');
/** The cookies' names: `__Host-` prefixed over https, so no other site, not even a sibling subdomain, can plant one. */
export const { session: SESSION_COOKIE, flow: FLOW_COOKIE } = memberCookieNames(secureCookies);
export const sessionCookieOptions = () => memberCookieOptions(MEMBER_SESSION_MAX_AGE, secureCookies);
