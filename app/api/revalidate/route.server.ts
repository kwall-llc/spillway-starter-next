/**
 * POST /api/revalidate: the target of the webhook rules in Spillway (Site settings → Notifications). Point one rule per
 * event at it (entity.published, entity.unpublished, entity.deleted, menu.updated, redirects.updated, site.updated,
 * brand.published) with the secret SPILLWAY_WEBHOOK_SECRET.
 *
 * The handler checks the X-Spillway-Signature HMAC over the raw body (401 when it does not match), works out what the
 * event touched with affectedByWebhook (the page's path and Spillway's cache tags) and revalidates those paths and tags,
 * plus the global `spillway` tag so lists and menus that show the change refresh too. A test send is acknowledged and
 * changes nothing.
 */
import { createRevalidateHandler, type WebhookPayload } from '@spillway-cms/next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.SPILLWAY_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: 'SPILLWAY_WEBHOOK_SECRET is not set' }, { status: 503 });
  const handler = createRevalidateHandler({
    secret,
    onEvent: async (payload, affected) => {
      console.log(`[spillway] ${payload.event}: paths ${affected.paths.join(', ') || '-'}; tags ${affected.tags.join(', ') || '-'}`);
      if (payload.event === 'brand.published') await rebuildForBrand(payload);
    },
  });
  return handler(request);
}

/**
 * Pages show a newly published brand at once (app/layout.tsx inlines it); a deploy hook makes the next build write it
 * into spillway-brand.css as well. Optional: set DEPLOY_HOOK_URL to your host's deploy hook.
 */
async function rebuildForBrand(payload: WebhookPayload): Promise<void> {
  const hook = process.env.DEPLOY_HOOK_URL;
  if (!hook) return;
  try {
    const res = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'spillway', event: payload.event, at: payload.at }) });
    if (!res.ok) console.warn(`[spillway] the deploy hook answered ${res.status}`);
  } catch (err) {
    console.warn(`[spillway] the deploy hook failed: ${err instanceof Error ? err.message : String(err)}`);
  }
}
