// Site content: one JSON document (site.json) in the R2 bucket bound as CONTENT, plus uploaded
// images under media/. If the bucket has no site.json yet (a fresh deploy, or local dev), the
// bundled starter content (seed.js) is used, and the first save from /admin writes it to R2.
import { env } from 'cloudflare:workers';
import seed from './seed.js';

const KEY = 'site.json';
// Card styles: the trail's green, or the neon and midnight looks the games use.
export const THEMES = ['trail', 'neon', 'midnight'];
export const KINDS = ['civic', 'game', 'tool'];
export const TIERS = ['major', 'minor'];

export async function loadSite() {
  try {
    const obj = await env.CONTENT?.get(KEY);
    if (obj) return normalize(await obj.json());
  } catch (err) {
    console.error('site.json could not be read, using seed', err);
  }
  return normalize(structuredClone(seed));
}

// Saves a new version and keeps the previous one under history/ so a bad save can be undone
// from the Cloudflare dashboard.
export async function saveSite(input) {
  const site = normalize(input);
  site.updatedAt = new Date().toISOString();
  const prev = await env.CONTENT.get(KEY);
  if (prev) await env.CONTENT.put(`history/site-${Date.now()}.json`, await prev.text(), json);
  await env.CONTENT.put(KEY, JSON.stringify(site, null, 2), json);
  return site;
}
const json = { httpMetadata: { contentType: 'application/json' } };

// ---- cleaning: whatever comes in, what goes out has the right shape ----
// a height in pixels: a whole number from 0 (unknown) to 3000
const px = (v) => Math.min(3000, Math.max(0, Math.round(Number(v) || 0)));
const str = (v, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const url = (v) => {
  const s = str(v, 500);
  if (s.startsWith('mailto:')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
};
const media = (v) => (typeof v === 'string' && /^media\/[\w.-]+$/.test(v) ? v : null);
const pick = (v, list, dflt) => (list.includes(v) ? v : dflt);
const slug = (s) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'project';

export function normalize(raw) {
  const p = raw?.profile ?? {};
  const about = Array.isArray(p.about) ? p.about : str(p.about, 5000).split(/\n\s*\n/);
  const seen = new Set();
  const projects = (Array.isArray(raw?.projects) ? raw.projects : []).slice(0, 100).map((q) => {
    let id = slug(str(q.id, 60) || str(q.title, 60));
    while (seen.has(id)) id += '-2';
    seen.add(id);
    return {
      id,
      title: str(q.title, 120) || 'Untitled',
      tier: pick(q.tier, TIERS, 'minor'),
      kind: pick(q.kind, KINDS, 'tool'),
      summary: str(q.summary, 1200),
      tags: (Array.isArray(q.tags) ? q.tags : str(q.tags).split(','))
        .map((t) => str(t, 40))
        .filter(Boolean)
        .slice(0, 8),
      links: (Array.isArray(q.links) ? q.links : [])
        .map((l) => ({ label: str(l?.label, 60), url: url(l?.url) }))
        .filter((l) => l.label && l.url)
        .slice(0, 5),
      image: media(q.image),
      // the interactive element: HTML with its own <style> and <script>, shown in a frame
      embed: typeof q.embed === 'string' ? q.embed.trim().slice(0, 200_000) : '',
      // how tall the element is once loaded (desktop, phone), so the page can save room for it before
      // it loads instead of jumping; the admin preview measures these
      embedHeight: px(q.embedHeight),
      embedHeightPhone: px(q.embedHeightPhone),
      theme: pick(q.theme, THEMES, 'trail'),
      hidden: q.hidden === true,
    };
  });
  return {
    profile: {
      name: str(p.name, 80) || 'Tom Musselman',
      tagline: str(p.tagline, 300),
      about: about.map((a) => str(a, 1500)).filter(Boolean).slice(0, 8),
      ctaTitle: str(p.ctaTitle, 120),
      ctaText: str(p.ctaText, 1200),
      headshot: media(p.headshot),
      email: str(p.email, 120),
      github: url(p.github),
      linkedin: url(p.linkedin),
    },
    projects,
    updatedAt: str(raw?.updatedAt, 40) || null,
  };
}

export const mediaUrl = (key) => (key ? '/' + key : null);
