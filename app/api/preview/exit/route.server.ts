import { createPreviewExitHandler } from '@spillway-cms/next/server';

export const dynamic = 'force-dynamic';

/** GET /api/preview/exit: turns draft mode off, forgets the preview credential and goes back to the live home page. */
export const GET = createPreviewExitHandler('/');
