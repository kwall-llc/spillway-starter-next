import { SPILLWAY_URL, STATIC } from '../lib/output';

/**
 * What a members-only page shows to someone who may not see it (README.md, Members). With static output, members sign in
 * and read the page on the Spillway site itself.
 */
export function MembersOnly({ path, signedIn, membersOn }: { path: string; signedIn: boolean; membersOn: boolean }) {
  return (
    <section className="members-only">
      <h1>{signedIn ? 'Not available' : 'Members only'}</h1>
      {signedIn ? (
        <p>This page is for other members of the site.</p>
      ) : STATIC ? (
        <p>
          This page is for members of the site. <a href={`${SPILLWAY_URL}/account/login?next=${encodeURIComponent(path)}`}>Sign in on the site</a> to see it.
        </p>
      ) : membersOn ? (
        <p>
          This page is for members of the site. <a href={`/auth/login?returnTo=${encodeURIComponent(path)}`}>Sign in</a> to see it.
        </p>
      ) : (
        <p>This page is for members of the site.</p>
      )}
    </section>
  );
}
