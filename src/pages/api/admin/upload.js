// Stores one image in R2 under media/ and returns its key. The admin page resizes images in the
// browser before sending them, so these stay small.
import { env } from 'cloudflare:workers';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const MAX = 5 * 1024 * 1024;

export async function POST({ request }) {
  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return Response.json({ error: 'No file.' }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ error: 'Use a JPEG, PNG, WebP or GIF.' }, { status: 415 });
  if (file.size > MAX) return Response.json({ error: 'Images must be under 5 MB.' }, { status: 413 });
  const key = `media/${crypto.randomUUID()}.${ext}`;
  await env.CONTENT.put(key, file.stream(), { httpMetadata: { contentType: file.type } });
  return Response.json({ key });
}
