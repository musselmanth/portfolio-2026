# tommusselman.com

A one-page portfolio built as a hike up Medicine Bow Peak: projects are waypoints on the trail,
smaller ones are side trails, and the About section is at the summit. The sky follows the time of
day in the Snowy Range, with a real moon phase at night. Each page load plays a quick
time-lapse from midnight, and you can drag the sun or moon to change the time.

[Astro](https://astro.build) server-rendered on a Cloudflare Worker. All text lives in one
`site.json` in R2, and images are stored in the same bucket. You edit both from `/admin`, which
Cloudflare Access protects.

## Develop

```bash
npm install
npm run dev        # http://localhost:4321 (and /admin, no login locally)
npm run build
npm run preview    # the production build in wrangler, with Access enforced (so /admin is 403)
```

Locally, R2 is simulated in `.wrangler/`. Until the first save, the site shows
`src/lib/seed.json`. `.dev.vars` sets `DEV_NO_AUTH=1`, which skips the admin check in `astro dev` only.

Add `?hour=19.4` to the URL to see the scene at a given time (here, alpenglow).

## Files

| Path | What's in it |
| --- | --- |
| `src/pages/index.astro` | The page: hero, trail (with side trails), summit |
| `src/pages/admin.astro` | The editor: profile, call to action, headshot, projects (order, tier, links, screenshots, interactive element with live preview) |
| `src/pages/api/admin/site.js` | GET and PUT the whole `site.json` (each save keeps the old copy under `history/`) |
| `src/pages/api/admin/upload.js` | Image upload to R2 (`media/<uuid>.<ext>`); the admin page resizes images first |
| `src/pages/media/[...key].js` | Serves uploaded images |
| `src/middleware.js` | Checks the Cloudflare Access token on `/admin` and `/api/admin/*` |
| `src/lib/content.js` | Load, clean and save content |
| `src/lib/seed.json`, `seed.js` | Starter content; `seed.js` adds each project's interactive element from `src/embeds/` |
| `src/lib/embed.js` | Wraps an interactive element's code into the framed page it runs in |
| `src/components/Hero.astro`, `src/scripts/scene.js` | The mountain scene, time-of-day sky (draggable sun and moon, time-lapse), parallax and snow |
| `src/components/Trail.astro`, `Waypoint.astro`, `SideTrail.astro` | The trail that draws itself, each project card, and the smaller projects that branch off it |
| `src/embeds/<project id>.html` | The starting code for each project's interactive element |
| `public/embeds/` | Files the interactive elements load: the election map data and the Ballot Beaver drawing |
| `scripts/build-election-map.mjs` | Builds `public/embeds/election-map.json`: district shapes from `~/projects/election-guide-2026` and candidates from the live guide. Rerun with `node scripts/build-election-map.mjs` |
| `src/components/Summit.astro` | About, call to action and contact |

## Interactive elements

Each project can have an interactive element: a block of HTML, with its own `<style>` and
`<script>`, that you write in `/admin` under **Interactive element**, with a live preview at card
and phone width. If it's empty, the card shows the uploaded screenshot instead, or no picture.

- It runs in an iframe (`srcdoc`), so its CSS and JS can't affect the page, and an error in it
  can't break anything else. The frame resizes itself to fit what's inside.
- So the page doesn't jump when a frame loads, it starts at a saved height. The admin preview
  measures it as you work (desktop at 530px, phones at 267px when you tick **Phone width**) and
  stores it with the project as `embedHeight` and `embedHeightPhone`.
- It gets the site's colours and font as CSS variables (`--ink`, `--muted`, `--cream`, `--glow`,
  `--font`, ...), a transparent background, and links that open in the main window. See
  `src/lib/embed.js`.
- It runs on the site's own origin, so it can load files from `public/` (for example
  `fetch('/embeds/election-map.json')`) or uploads from `/media/...`. Keep big data in files like
  that rather than pasting it into the code box.
- **Card style** gives the whole card a different look: the trail's green, neon (Radgammon) or
  midnight (Parcels).

`src/embeds/` holds the code each project started with. After the first save from `/admin`, the
copy in R2 is the live one: changing a file in `src/embeds/` doesn't change the site until you
paste it into `/admin`.

## First deploy

1. `npx wrangler login`
2. `npx wrangler r2 bucket create tommusselman-content`
3. `npm run deploy`. The site is now live at `tommusselman-com.<you>.workers.dev`, and `/admin` stays locked until step 4.
4. **Protect the admin.** In the Cloudflare dashboard, go to **Zero Trust → Access → Applications → Add an application → Self-hosted**.
   - Add the domain twice, with paths `admin` and `api/admin` (for the workers.dev host and for tommusselman.com once it's attached).
   - Policy: **Allow**, with **Emails** set to your address. The login method is a one-time PIN by email.
   - Copy the application's **AUD tag**, and your team domain (`<team>.cloudflareaccess.com`) from Zero Trust → Settings.
   - Put both in `vars` in `wrangler.jsonc` and run `npm run deploy` again.
5. Open `/admin`, check everything, upload a headshot and press **Save**. That writes `site.json` to R2.

## Switch the domain from AWS

1. In `wrangler.jsonc`, uncomment `routes` and deploy. If DNS records for `tommusselman.com` / `www` still point at
   CloudFront, delete them in the Cloudflare DNS tab first; the custom domain creates its own.
2. Add `tommusselman.com` to the Find My Legislator Worker's `ALLOWED_DOMAINS` secret, so its live widget works on
   this site. Until then the "Try it" button loads the widget, but lookups are refused.
3. Once the new site is live, retire the old S3 bucket and CloudFront distribution.
