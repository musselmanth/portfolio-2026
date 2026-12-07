// GET: the current content, for the admin page. PUT: save new content (the whole document).
import { loadSite, saveSite } from '../../../lib/content.js';

export async function GET() {
  return Response.json(await loadSite());
}

export async function PUT({ request }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'That was not valid JSON.' }, { status: 400 });
  }
  if (!body?.profile || !Array.isArray(body.projects))
    return Response.json({ error: 'Expected { profile, projects }.' }, { status: 400 });
  return Response.json(await saveSite(body));
}
