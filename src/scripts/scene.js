// The hero scene: places the stars and trees; colours the sky for the time of day in
// Laramie (with a slider to scrub through the day); parallax on pointer and scroll; snow that dodges
// the cursor. Everything stops moving under prefers-reduced-motion.

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- stars and trees (the mountains themselves are drawn in Hero.astro) ----
function buildScene(root) {
  let seed = 12013; // seeded, so the scene is the same on every visit
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const $ = (id) => root.querySelector(id);

  let stars = '';
  for (let i = 0; i < 140; i++)
    stars += `<circle cx="${(rnd() * 1600).toFixed(0)}" cy="${(rnd() * 420).toFixed(0)}" r="${rnd() < 0.1 ? 1.8 : 0.9}" fill="#fff" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`;
  $('#stars').innerHTML = stars;

  const plant = (id, y0, n, hMin, hMax, gap) => {
    let out = '';
    for (let i = 0; i < n; i++) {
      const h = hMin + rnd() * (hMax - hMin), x = -100 + (i / n) * 1800 + rnd() * 30;
      if (gap && x > 230 && x < 1370 && rnd() < 0.7) continue; // keep the lake shore open
      out += `<use href="#tree" x="${x.toFixed(0)}" y="${(y0 - h + rnd() * 12).toFixed(0)}" width="${(h / 3).toFixed(0)}" height="${h.toFixed(0)}"/>`;
    }
    $(id).innerHTML = out;
  };
  plant('#treesBack', 735, 110, 40, 80, true);
  plant('#treesFront', 900, 46, 150, 300, false);
}

// ---- sky colours by the hour ----
// [hour, [sky top, sky bottom, far ridges, lit rock, shaded rock, near ridge, forest], star opacity]
const KEYS = [
  [0, ['#050b1e', '#1a2547', '#1b2440', '#5d6a8a', '#343e5c', '#0d1424', '#070b14'], 1],
  [5.5, ['#1a2350', '#e48a7a', '#4a4f78', '#e9c3c2', '#7c6f93', '#1f2a3a', '#0f1820'], 0.3],
  [8, ['#4b8fd6', '#cfe6f5', '#8aa3c2', '#f2f2ee', '#a7b3c4', '#2f4a3f', '#1a2e26'], 0],
  [13, ['#2f7fd8', '#bfe0f7', '#8fa9c6', '#fbfbf8', '#b4bfcd', '#2c4a3c', '#17291f'], 0],
  [17.5, ['#3c6fb4', '#f6c98a', '#8b8fae', '#f7dcc0', '#9a8fa6', '#2b3a35', '#15211c'], 0],
  [19.3, ['#2b2f63', '#f08a5d', '#5e5577', '#f4a98f', '#6c5a7a', '#1d2430', '#0d1218'], 0.2],
  [21, ['#0b1230', '#2c3466', '#262d4d', '#77809f', '#3c4463', '#10172a', '#080c16'], 0.9],
  [24, ['#050b1e', '#1a2547', '#1b2440', '#5d6a8a', '#343e5c', '#0d1424', '#070b14'], 1],
];
const VARS = ['--sky-top', '--sky-bot', '--far', '--rock', '--shade', '--ridge', '--forest'];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => 'rgb(' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t)).join(',') + ')';

function paint(h, orb, disc) {
  const css = document.documentElement.style;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, c0, s0] = KEYS[i], [h1, c1, s1] = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  VARS.forEach((v, j) => css.setProperty(v, mix(c0[j], c1[j], t)));
  css.setProperty('--stars', (s0 + (s1 - s0) * t).toFixed(2));
  // Sun by day, moon by night, both arcing over the right half, away from the title.
  const day = h >= 6 && h <= 20, p = day ? (h - 6) / 14 : ((h + 4) % 24) / 10;
  const x = 1000 + p * 480, y = 420 - Math.sin(Math.PI * p) * 290;
  orb.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  disc.setAttribute('r', day ? 32 : 24);
  disc.setAttribute('fill', day ? (h < 8 || h > 18 ? '#ffd29a' : '#fff6dc') : '#eef1ff');
}

const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
function laramieHour() {
  const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]));
  return (+p.hour % 24) + +p.minute / 60;
}
const clockLabel = (h) => {
  const m = Math.round(h * 60) % 1440, hh = Math.floor(m / 60), mm = m % 60;
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
};

export function startScene(hero) {
  if (!hero) return;
  buildScene(hero);

  // clock + slider
  const range = hero.querySelector('#hour'), nowBtn = hero.querySelector('#now');
  const where = hero.querySelector('#clockWhere'), when = hero.querySelector('#clockWhen');
  const orb = hero.querySelector('#orb'), disc = hero.querySelector('#orbDisc');
  let live = true;
  const setHour = (h, isLive) => {
    range.value = h;
    paint(h, orb, disc);
    where.textContent = isLive ? 'Now in Laramie' : 'Laramie';
    when.textContent = clockLabel(h);
    nowBtn.hidden = isLive;
  };
  range.addEventListener('input', () => { live = false; setHour(+range.value, false); });
  nowBtn.addEventListener('click', () => { live = true; setHour(laramieHour(), true); });
  const asked = parseFloat(new URLSearchParams(location.search).get('hour'));
  if (asked >= 0 && asked <= 24) { live = false; setHour(asked, false); } else setHour(laramieHour(), true);
  setInterval(() => live && setHour(laramieHour(), true), 60000);

  // snow canvas
  const cv = hero.querySelector('#snow'), ctx = cv.getContext('2d');
  let W = 0, H = 0, flakes = [], mx = -999, my = -999, wind = 0, lastX = 0;
  const drawSnow = (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    wind *= 0.97;
    for (const f of flakes) {
      if (!reduce) {
        const dx = f.x - mx, dy = f.y - my, d = Math.hypot(dx, dy);
        if (d < 90 && d > 0) { const k = ((90 - d) / 90) * 1.4; f.dx += (dx / d) * k; f.dy += (dy / d) * k; }
        f.dx *= 0.92; f.dy *= 0.92;
        f.y += f.v * (f.r / 2) + f.dy;
        f.x += Math.sin(t / 1500 + f.ph) * 0.3 + wind * f.r + f.dx;
        if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
        if (f.x > W + 5) f.x = -5; else if (f.x < -5) f.x = W + 5;
      }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
    }
  };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(180, Math.round((W * H) / 8000));
    flakes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.4, v: 0.3 + Math.random() * 0.8, ph: Math.random() * 6, dx: 0, dy: 0 }));
    if (reduce) drawSnow(0);
  };
  const sizer = new ResizeObserver(size);
  sizer.observe(hero);
  if (reduce) return;

  // parallax + snow loop, paused while the hero is off screen
  const layers = [...hero.querySelectorAll('.layer')].map((el) => ({ el, d: +el.dataset.d }));
  let px = 0, py = 0, tx = 0, ty = 0, visible = true;
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    mx = e.clientX - r.left; my = e.clientY - r.top;
    wind += (e.clientX - lastX) * 0.004; lastX = e.clientX;
  });
  hero.addEventListener('pointerleave', () => { mx = my = -999; });
  const onScreen = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  onScreen.observe(hero);
  const frame = (t) => {
    if (visible) {
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      const sy = Math.min(window.scrollY, hero.offsetHeight);
      for (const { el, d } of layers)
        el.style.transform = `translate(${(-px * d * 1.6).toFixed(1)}px, ${(-py * d * 0.6 + (sy * d) / 120).toFixed(1)}px)`;
      drawSnow(t);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
