// Serves uploaded images from R2. Keys are random and never reused, so they cache forever.
import { env } from 'cloudflare:workers';

export async function GET({ params }) {
  const key = 'media/' + params.key;
  if (!/^media\/[\w.-]+$/.test(key)) return new Response('Not found', { status: 404 });
  const obj = await env.CONTENT.get(key);
  if (!obj) return new Response('Not found', { status: 404 });
  return new Response(obj.body, {
    headers: {
      'content-type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'cache-control': 'public, max-age=31536000, immutable',
      etag: obj.httpEtag,
    },
  });
}
