// Builds src/data/election-map.json for the WyoFile Election Guide waypoint: simplified Wyoming
// House and Senate district outlines (from the guide's own Census-based GeoJSON) plus who ran in
// each 2026 general election race (read from the live guide's page data).
//
//   node scripts/build-election-map.mjs [path/to/election-guide-2026]
//
// Defaults to ~/projects/election-guide-2026. Rerun if the candidate list changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const repo = process.argv[2] || join(homedir(), 'projects/election-guide-2026');
const GUIDE = 'https://projects.wyofile.com/election-guide-2026/';
const W = 400; // SVG width; height follows Wyoming's shape
const TOL = 0.9; // simplification tolerance in SVG units

const load = (f) => JSON.parse(readFileSync(join(repo, 'public', f), 'utf8'));
const house = load('wyo-house-districts.json'), senate = load('wyo-senate-districts.json');

// bounds across both layers (EPSG:3857, so a linear scale is fine)
let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
const rings = (g) => (g.type === 'Polygon' ? g.coordinates : g.coordinates.flat());
for (const f of [...house.features, ...senate.features])
  for (const r of rings(f.geometry)) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const k = W / (x1 - x0), H = Math.round((y1 - y0) * k);
const pt = ([x, y]) => [(x - x0) * k, (y1 - y) * k];

// Douglas-Peucker
function simplify(pts) {
  if (pts.length < 4) return pts;
  // small (city) districts keep more detail, so they don't collapse
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const tol = Math.min(TOL, size / 40);
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let best = 0, idx = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len; if (d > best) { best = d; idx = i; } }
    if (best > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
// A ring starts and ends on the same point, so split it at the point farthest from the start
// and simplify each half.
function simplifyRing(pts) {
  let far = 0, best = -1;
  pts.forEach(([x, y], i) => { const d = (x - pts[0][0]) ** 2 + (y - pts[0][1]) ** 2; if (d > best) { best = d; far = i; } });
  return simplify(pts.slice(0, far + 1)).concat(simplify(pts.slice(far)).slice(1));
}
const toPath = (g) => rings(g).map((r) => {
  const s = simplifyRing(r.map(pt));
  return 'M' + s.map(([x, y]) => `${+x.toFixed(1)} ${+y.toFixed(1)}`).join('L') + 'Z';
}).join('');
const layer = (gj, prefix, key) => gj.features
  .map((f) => ({ id: prefix + String(+f.properties[key]).padStart(2, '0'), n: +f.properties[key], d: toPath(f.geometry) }))
  .sort((a, b) => a.n - b.n);

// candidates on the general election ballot, from the live guide
const html = await (await fetch(GUIDE)).text();
const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
if (!m) throw new Error('No page data found on ' + GUIDE);
const all = JSON.parse(m[1]).props.pageProps.candidates;
const races = {};
for (const c of all) {
  if (!/^[HS]\d\d$/.test(c.office) || !['won-general', 'lost-general', 'active'].includes(c.status)) continue;
  (races[c.office] ||= []).push({ name: c.ballotName, slug: c.slug, inc: !!c.isIncumbent });
}
for (const r of Object.values(races)) r.sort((a, b) => a.name.localeCompare(b.name));

const out = { w: W, h: H, guide: GUIDE, house: layer(house, 'H', 'SLDLST'), senate: layer(senate, 'S', 'SLDUST'), races };
writeFileSync(new URL('../public/embeds/election-map.json', import.meta.url), JSON.stringify(out));
console.log(`wrote election-map.json: ${out.house.length} House, ${out.senate.length} Senate districts, ${Object.keys(races).length} races, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
