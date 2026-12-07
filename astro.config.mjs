// @ts-check
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://tommusselman.com',
  output: 'server',
  // No Astro sessions or image transforms: content and images come from R2 (see src/lib/content.js).
  session: false,
  adapter: cloudflare({ imageService: 'passthrough' }),
});
