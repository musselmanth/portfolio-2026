// The hero scene: places the stars and trees; colours the sky for the time of day in the Snowy
// Range (drag the sun or moon to change it); parallax on pointer and scroll; snow that dodges the
// cursor. Everything stops moving under prefers-reduced-motion.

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

  // tree shapes, drawn once as <symbol>s and placed with <use>
  root.querySelector('defs').insertAdjacentHTML('beforeend', treeSymbols());

  // A row of trees along y0: spruce and fir, with dense groves of aspen in the stands.
  const plant = (id, y0, n, hMin, hMax, { gap = false, stands = [] } = {}) => {
    const trees = [];
    for (let i = 0; i < n; i++) {
      const x = -100 + (i / n) * 1800 + rnd() * 30;
      const inStand = stands.some(([a, b]) => x > a && x < b);
      if (gap && !inStand && x > 230 && x < 1370 && rnd() < 0.7) continue; // keep the lake shore open
      const r = rnd();
      // aspens: mostly gold, some orange, a few red and late yellow-green
      const a = rnd(), kind = inStand && r < 0.8 ? `aspen${a < 0.5 ? 0 : a < 0.75 ? 1 : a < 0.88 ? 2 : 3}` : `spruce${r < 0.55 ? 0 : 1}`;
      const aspen = kind.startsWith('aspen');
      const h = (hMin + rnd() * (hMax - hMin)) * (aspen ? 0.82 : 1);
      const y = y0 - h + rnd() * 12;
      trees.push({ kind, x, y, h, w: h * (aspen ? 0.3 : kind === 'spruce1' ? 0.26 : 1 / 3) });
    }
    // fill each aspen stand into a dense grove of overlapping trees, tallest toward the middle
    const spacing = (hMax - hMin) * 0.16 + hMin * 0.12;
    for (const [a, b] of stands)
      for (let x = a + rnd() * spacing; x < b; x += spacing * (0.6 + rnd() * 0.6)) {
        const mid = 1 - Math.abs((x - a) / (b - a) - 0.5) * 1.2;
        const h = (hMin + (hMax - hMin) * (0.35 + 0.55 * mid * rnd() + 0.1)) * 0.85;
        const c = rnd(), kind = `aspen${c < 0.5 ? 0 : c < 0.75 ? 1 : c < 0.88 ? 2 : 3}`;
        trees.push({ kind, x, y: y0 - h + rnd() * 14, h, w: h * 0.3 });
      }
    trees.sort((a, b) => a.y + a.h - (b.y + b.h)); // farther (higher base) first
    $(id).innerHTML = trees.map((t) => `<use href="#${t.kind}" x="${t.x.toFixed(0)}" y="${t.y.toFixed(0)}" width="${t.w.toFixed(0)}" height="${t.h.toFixed(0)}"/>`).join('');
  };
  plant('#treesBack', 735, 130, 38, 80, { gap: true, stands: [[-40, 210], [640, 760], [1380, 1560]] });
  plant('#treesFront', 900, 50, 150, 300, { stands: [[-40, 250], [905, 985], [1170, 1360]] });
}

// Tree shapes in the same flat, two-tone style as the mountain: lit on the left, shaded on the right.
// Conifers take the row's fill (so they follow the time of day); aspen colours come from CSS
// variables set in paint(). The shading is a translucent dark overlay, so it works in any light.
function treeSymbols() {
  const f = (n) => +n.toFixed(2);
  const SHADE = 'fill="#000" opacity=".24"';
  // stacked tiers with straight sides and a gently upturned hem
  function conifer(id, tiers, w0, grow, step, tierH) {
    let lit = '', shade = '';
    for (let i = 0; i < tiers; i++) {
      const yt = 2 + i * step, yb = yt + tierH, wi = w0 + i * grow, lip = Math.min(3, tierH * 0.12);
      lit += `M20 ${f(yt)}L${f(20 - wi)} ${f(yb)}Q${f(20 - wi * 0.5)} ${f(yb - lip * 1.6)} 20 ${f(yb - lip)}Q${f(20 + wi * 0.5)} ${f(yb - lip * 1.6)} ${f(20 + wi)} ${f(yb)}Z`;
      shade += `M20 ${f(yt)}L${f(20 + wi)} ${f(yb)}Q${f(20 + wi * 0.5)} ${f(yb - lip * 1.6)} 20 ${f(yb - lip)}Z`;
    }
    return `<symbol id="${id}" viewBox="0 0 40 120" preserveAspectRatio="none"><rect x="18.8" y="104" width="2.4" height="16"/><path d="${lit}"/><path d="${shade}" ${SHADE}/></symbol>`;
  }
  // a slim white trunk under one clean, slightly pointed crown
  function aspen(id, color) {
    const crownL = 'M15 2C9.5 10 4 22 4 35C4 48 8.5 58 15 60';
    const crown = `${crownL}C21.5 58 26 48 26 35C26 22 20.5 10 15 2Z`;
    const shade = 'M15 2C20.5 10 26 22 26 35C26 48 21.5 58 15 60C17.5 50 18.5 36 15 2Z';
    const marks = [68, 76, 85, 93].map((y, i) => `<path d="M${i % 2 ? 14.2 : 14} ${y}h${i % 2 ? 1.8 : 2.2}" stroke="#2a2521" stroke-width="1" opacity=".55"/>`).join('');
    return `<symbol id="${id}" viewBox="0 0 30 100" preserveAspectRatio="none">`
      + `<path d="M14 100L14.4 40H15.6L16 100Z" style="fill:var(--bark)"/>${marks}`
      + `<path d="M15.2 62L19 54" stroke-width="1" style="stroke:var(--bark)"/>`
      + `<path d="${crown}" style="fill:var(${color})"/><path d="${shade}" fill="#000" opacity=".2"/></symbol>`;
  }
  return conifer('spruce0', 6, 4.5, 3, 15, 25) // Engelmann spruce: broad, layered
    + conifer('spruce1', 8, 2.5, 1.5, 11.5, 20) // subalpine fir: a narrow spire
    + aspen('aspen0', '--aspen-a') + aspen('aspen1', '--aspen-b') + aspen('aspen2', '--aspen-c') + aspen('aspen3', '--aspen-d');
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

// The sun's (and moon's) path across the sky, in scene units. It's fitted to the part of the scene
// that's actually on screen (the scene is cropped on narrow screens), and kept clear of the title
// on wide ones. Set by fitArc().
const arc = { x0: 760, x1: 1540, base: 440, lift: 330 };
const dayPart = (h) => h >= 6 && h <= 20;
const along = (h) => (dayPart(h) ? (h - 6) / 14 : ((h + 4) % 24) / 10); // 0 = rising, 1 = setting

// The moon's lit shape for tonight's real phase (as seen from the northern hemisphere).
const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
function moonPath(R = 28) {
  const f = (((Date.now() - NEW_MOON) / 864e5 / SYNODIC) % 1 + 1) % 1; // 0 new, .5 full
  const rx = (R * Math.abs(Math.cos(2 * Math.PI * f))).toFixed(2);
  const crescent = f < 0.25 || f > 0.75;
  return f < 0.5
    ? `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx} ${R} 0 0 ${crescent ? 0 : 1} 0 ${-R}Z` // waxing: lit on the right
    : `M0 ${-R}A${R} ${R} 0 0 0 0 ${R}A${rx} ${R} 0 0 ${crescent ? 1 : 0} 0 ${-R}Z`; // waning: lit on the left
}

// The sky's colours go on <html>, where the trail and summit pick some of them up. During the time-lapse
// they go on the hero instead (target), so each frame restyles only the hero, not the whole page.
const PAINTED = [...VARS, '--stars', '--aspen-a', '--aspen-b', '--aspen-c', '--aspen-d', '--bark', '--sun-mid', '--sun-edge', '--halo'];
function paint(h, els, target = document.documentElement) {
  const css = target.style;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, c0, s0] = KEYS[i], [h1, c1, s1] = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (h - h0) / (h1 - h0)));
  VARS.forEach((v, j) => css.setProperty(v, mix(c0[j], c1[j], t)));
  css.setProperty('--stars', (s0 + (s1 - s0) * t).toFixed(2));
  // fall aspens: gold, orange, red and a late green-gold, fading toward night blue in the dark
  const dark = Math.min(1, (s0 + (s1 - s0) * t) * 0.85);
  [['--aspen-a', '#f4c430'], ['--aspen-b', '#ec8a1c'], ['--aspen-c', '#d2522a'], ['--aspen-d', '#d8b443'], ['--bark', '#ece7da']]
    .forEach(([v, c]) => css.setProperty(v, mix(c, '#151b36', dark)));
  // Sun by day, moon by night, on the same arc.
  const day = dayPart(h), p = along(h);
  const x = arc.x0 + p * (arc.x1 - arc.x0), y = arc.base - Math.sin(Math.PI * p) * arc.lift;
  els.orb.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  els.sun.style.display = day ? '' : 'none';
  els.moon.style.display = day ? 'none' : '';
  // the sun warms toward orange near the horizon
  const low = day ? Math.max(0, 1 - Math.sin(Math.PI * p) * 2.2) : 0;
  css.setProperty('--sun-mid', mix('#fff0c2', '#ffb070', low));
  css.setProperty('--sun-edge', mix('#ffcf73', '#ff7a45', low));
  css.setProperty('--halo', day ? mix('#fff6dc', '#ff9a5c', low) : '#dfe6ff');
}

const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
function nowHour() {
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

  // ---- the clock is the sun: drag it (or focus it and use the arrow keys) ----
  const svg = hero.querySelector('.scene');
  const els = { orb: hero.querySelector('#orb'), sun: hero.querySelector('#sun'), moon: hero.querySelector('#moon') };
  hero.querySelector('#moonLit').setAttribute('d', moonPath());
  const box = hero.querySelector('#skyClock'), handle = hero.querySelector('#sunHandle');
  const where = hero.querySelector('#clockWhere'), when = hero.querySelector('#clockWhen'), nowBtn = hero.querySelector('#now');
  let live = true, hour = 12, lapse = 0;
  const setHour = (h, isLive) => {
    hour = ((h % 24) + 24) % 24;
    live = isLive;
    paint(hour, els, lapse ? hero : document.documentElement);
    where.textContent = isLive ? 'Now in the Snowy Range' : 'Snowy Range';
    when.textContent = clockLabel(hour);
    nowBtn.hidden = isLive || !!lapse;
    handle.setAttribute('aria-valuenow', hour.toFixed(2));
    handle.setAttribute('aria-valuetext', `${clockLabel(hour)}${isLive ? ', now' : ''}`);
    if (reduce) place(); // otherwise the animation loop below keeps the handle on the orb
  };
  // Keep the drag handle on the orb (it moves with the parallax, so this runs every frame).
  function place() {
    const h = hero.getBoundingClientRect(), d = els.orb.getBoundingClientRect();
    box.style.transform = `translate(${(d.left + d.width / 2 - h.left).toFixed(1)}px, ${(d.top + d.height / 2 - h.top).toFixed(1)}px)`;
  }
  // Fit the arc to the visible part of the scene. The SVG is "xMidYMax slice", so on screens
  // narrower than 16:9 its sides are cropped.
  function fitArc() {
    const r = svg.getBoundingClientRect(), k = Math.max(r.width / 1600, r.height / 900);
    const w = r.width / k, left = 800 - w / 2, top = 900 - r.height / k;
    if (w < 1150) {
      // narrow: across the visible sky, in the strip between the intro text and the peak
      const below = (hero.querySelector('.intro').getBoundingClientRect().bottom - r.top) / k + top + 60;
      const base = 330;
      Object.assign(arc, { x0: left + w * 0.06, x1: left + w * 0.94, base, lift: Math.max(50, Math.min(200, base - below)) });
    } else {
      // wide: rising just right of the title, setting near the right edge
      Object.assign(arc, { x0: 760, x1: Math.min(1560, left + w - 50), base: 440, lift: 330 });
    }
    setHour(hour, live);
  }
  new ResizeObserver(fitArc).observe(hero);

  // drag: moving across the arc's width is one full day (6 to 20) or night (20 to 6)
  let drag = null;
  handle.addEventListener('pointerdown', (e) => {
    handle.setPointerCapture(e.pointerId);
    stopLapse();
    drag = { x: e.clientX };
    box.classList.add('dragging');
  });
  handle.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = svg.getBoundingClientRect(), k = Math.max(r.width / 1600, r.height / 900);
    const span = (arc.x1 - arc.x0) * k, dx = e.clientX - drag.x;
    drag.x = e.clientX;
    setHour(hour + (dx / span) * (dayPart(hour) ? 14 : 10), false);
  });
  const endDrag = () => { drag = null; box.classList.remove('dragging'); };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
  handle.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 }[e.key];
    if (e.key === 'Home') { e.preventDefault(); setHour(nowHour(), true); return; }
    if (step === undefined) return;
    e.preventDefault();
    stopLapse();
    setHour(hour + step, false);
  });
  nowBtn.addEventListener('click', () => setHour(nowHour(), true));

  // Every page load: a quick time-lapse from midnight up to now. While it plays, <html data-lapse> is set
  // and the project cards hold off loading their interactive elements (they run on this page's main
  // thread, and each one loading would stall the animation); 'sky:settled' tells them it's over.
  const root = document.documentElement;
  const settled = () => {
    PAINTED.forEach((v) => hero.style.removeProperty(v)); // the page-wide colours (on <html>) take over again
    delete root.dataset.lapse;
    document.dispatchEvent(new Event('sky:settled'));
  };
  function stopLapse() { if (lapse) { cancelAnimationFrame(lapse); lapse = 0; settled(); } }
  function timeLapse(to) {
    const dur = 1800 + (to / 24) * 2600; // up to ~4.4 s
    let elapsed = 0, last = 0;
    const tick = (t) => {
      // advance by the time since the last frame, but at most a frame or two: after a hitch it picks
      // up where it was instead of jumping ahead
      elapsed += last ? Math.min(t - last, 34) : 0;
      last = t;
      const k = Math.min(1, elapsed / dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      if (k < 1) { lapse = requestAnimationFrame(tick); setHour(to * e, false); }
      else { lapse = 0; setHour(nowHour(), true); settled(); }
    };
    lapse = requestAnimationFrame(tick);
  }
  const asked = parseFloat(new URLSearchParams(location.search).get('hour'));
  if (asked >= 0 && asked <= 24) setHour(asked, false);
  else if (!reduce) {
    setHour(0, false);
    root.dataset.lapse = '';
    // start once the page has loaded and drawn, so the first second isn't lost to loading
    const go = () => requestAnimationFrame(() => requestAnimationFrame(() => timeLapse(nowHour())));
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
    // scrolling away skips to now
    const skip = () => { if (scrollY > 80 && lapse) { stopLapse(); setHour(nowHour(), true); } };
    addEventListener('scroll', skip, { passive: true });
  } else setHour(nowHour(), true);
  setInterval(() => live && setHour(nowHour(), true), 60000);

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
      place();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
