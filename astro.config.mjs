// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://craftai.solutions',
  server: {
    allowedHosts: ['.trycloudflare.com', '.ts.net'],
  },
});
