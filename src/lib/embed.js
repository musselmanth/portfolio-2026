// Turns a project's "interactive element" code (HTML, with any <style> and <script> it needs)
// into a full page for an <iframe srcdoc>. The frame keeps its CSS and JS away from the rest of
// the site, and a mistake in one can't break the page. Used by the site and the admin preview.
//
// What the code gets for free:
//   - the site's colours and font as CSS variables (--ink, --muted, --cream, --glow, --font, ...)
//   - a transparent background, no margin, and border-box sizing
//   - links open in the main window (<base target="_top">)
//   - the frame grows and shrinks to fit the content
//   - it's served from the site's own origin, so fetch('/embeds/...') works
const BASE_CSS = `
:root {
  color-scheme: dark; /* must match the site's, or the browser paints the frame white */
  --spruce: #0f2019; --spruce-2: #163027; --spruce-3: #1d3a2f;
  --ink: #e9f0ea; --muted: #a9bdb0; --line: rgba(233, 240, 234, 0.12);
  --glow: #f39a6b; --sign: #6b4423; --sign-edge: #8a5b33; --cream: #f3e6c4;
  --font: Overpass, system-ui, -apple-system, 'Segoe UI', sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
html { -webkit-tap-highlight-color: transparent; } /* no grey box on tap, same as the site */
html, body { margin: 0; background: transparent; color: var(--ink); font-family: var(--font); }
[hidden] { display: none !important; }
`;

// Reports the content's height to the frame, so it never needs its own scrollbar. The frame starts at the
// height saved for it (see Waypoint.astro); until the content has loaded and had a moment to fetch its
// data, it may grow but not shrink, so a half-built element doesn't make the page jump twice.
const AUTOSIZE = `(() => {
  const f = window.frameElement;
  if (!f) return;
  const start = f.getBoundingClientRect().height;
  let settled = false;
  const fit = () => {
    const h = Math.ceil(document.body.getBoundingClientRect().height);
    if (settled || h > start) f.style.height = h + 'px';
  };
  new ResizeObserver(fit).observe(document.body);
  addEventListener('load', () => setTimeout(() => { settled = true; fit(); }, 1200));
})();`;

export function embedDoc(code) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<base target="_top">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@400;600;700;800;900&display=swap">
<style>${BASE_CSS}</style></head>
<body>${code}
<script>${AUTOSIZE}</script></body></html>`;
}
