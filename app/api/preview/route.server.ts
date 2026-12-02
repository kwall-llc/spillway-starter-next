/**
 * GET /api/preview: turns on draft mode and shows a page as it will be.
 *
 * - A release share link: /api/preview?path=/about&release=<release id>&token=<share token>. Spillway checks the token;
 *   the editor shares the link from the release in the admin.
 * - The latest drafts through this front end's token: /api/preview?path=/about&preview=1&secret=<SPILLWAY_PREVIEW_SECRET>.
 *   Needs SPILLWAY_TOKEN with content.view_drafts.
 *
 * /api/preview/exit turns it off again.
 */
import { createPreviewHandler } from '@spillway-cms/next/server';
import { spillway } from '../../../lib/spillway';

export const dynamic = 'force-dynamic';

export const GET = createPreviewHandler({ client: spillway }); // the secret is the client's previewSecret
