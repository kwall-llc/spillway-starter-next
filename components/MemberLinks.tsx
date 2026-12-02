'use client';

import { usePathname } from 'next/navigation';

/**
 * Sign in, or the signed-in member's name and Sign out (README.md, Members). Sign in comes back to this page; Sign out is a
 * form POST, so another site cannot sign anyone out with a link.
 */
export function MemberLinks({ member }: { member: { name?: string; email?: string } | null }) {
  const pathname = usePathname() || '/';
  // On a member's page the address is still the page's own; app/member is only where proxy.ts renders it.
  const returnTo = pathname.replace(/^\/member(?=\/|$)/, '') || '/';
  if (!member) {
    return (
      <a className="member-link" href={`/auth/login?returnTo=${encodeURIComponent(returnTo)}`}>
        Sign in
      </a>
    );
  }
  return (
    <form className="member-links" method="post" action="/auth/logout">
      <span className="member-name">{member.name || member.email || 'Signed in'}</span>
      <button type="submit">Sign out</button>
    </form>
  );
}
