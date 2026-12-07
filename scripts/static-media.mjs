// Static output only (SPILLWAY_OUTPUT=static, README.md): after `next build` has written out/, copies the media the pages
// use from Spillway into out/media and points the pages at the copies, under the base path. The front end then serves its own
// images, so they show even when the Spillway site is locked. Runs after every build (postbuild). SPILLWAY_STATIC_MEDIA=remote
// leaves every image at Spillway's address instead.
import { localizeStaticMedia, staticMediaOptionsFromEnv } from '@spillway-cms/client/static-media';

for (const file of ['.env.local', '.env']) {
  try {
    process.loadEnvFile(file); // never overrides a variable that is already set
  } catch {
    // no such file
  }
}

if ((process.env.SPILLWAY_OUTPUT ?? '').trim().toLowerCase() === 'static') {
  const options = staticMediaOptionsFromEnv('out');
  if (options) await localizeStaticMedia(options);
  else console.log('[spillway] static media: SPILLWAY_STATIC_MEDIA=remote, so the pages load media from Spillway');
}
