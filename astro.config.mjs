// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  // Production origin. Used to build absolute URLs (canonical, og:url,
  // og:image) — link previews require absolute URLs.
  site: 'https://dieguito.dev',
});
