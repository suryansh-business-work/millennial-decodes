import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: 'https://millennialdecodes.com',
  output: 'server',
  adapter: node({ mode: 'standalone', bodySizeLimit: 0 }), // upload size is enforced in src/lib/media.ts
  trailingSlash: 'ignore',
  // Origin checks live in src/middleware.ts, because this app answers on two hostnames.
  security: { checkOrigin: false },
  devToolbar: { enabled: false },
  vite: {
    // Keep every script external so the Content-Security-Policy can stay strict.
    build: {
      assetsInlineLimit: 0,
      // Material UI marks its files with "use client". That means nothing here, and thousands of warnings would hide a real one.
      rollupOptions: { onwarn: (w, show) => { if (w.code !== 'MODULE_LEVEL_DIRECTIVE') show(w); } },
    },
    ssr: { external: ['sharp', 'mongodb', 'opentype.js'] },
  },
});
