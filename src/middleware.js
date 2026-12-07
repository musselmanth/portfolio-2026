// Guards /admin and /api/admin. Cloudflare Access sits in front of those paths and only lets you
// through; this checks the token Access adds to every request it lets through, so the admin is
// still locked if Access is ever misconfigured or the Worker is reached by its workers.dev address.
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { createRemoteJWKSet, jwtVerify } from 'jose';

let jwks, jwksTeam;

async function allowed(request) {
  if (env.DEV_NO_AUTH === '1' && import.meta.env.DEV) return true;
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!team || !aud || !token) return false;
  const issuer = `https://${team.replace(/^https?:\/\//, '').replace(/\/$/, '')}`;
  if (jwksTeam !== issuer) {
    jwks = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    jwksTeam = issuer;
  }
  try {
    await jwtVerify(token, jwks, { issuer, audience: aud });
    return true;
  } catch {
    return false;
  }
}

export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  const path = url.pathname;
  if (path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/admin')) {
    if (!(await allowed(request))) return new Response('Not allowed', { status: 403 });
    const res = await next();
    res.headers.set('cache-control', 'no-store');
    return res;
  }
  return next();
});
