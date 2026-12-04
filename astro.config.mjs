import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import svgr from 'vite-plugin-svgr'

import { PHOTOS_URL, SITE_URL } from './site.config.mjs'

// Set by scripts/dev-tunnel.mjs (`npm run dev`), which serves the dev server through a
// Cloudflare Tunnel: accept the tunnel's hostname. (HMR needs nothing: the client connects
// back to whatever host and port the page was loaded from.)
const tunnel = process.env.DEV_TUNNEL === '1'
const tunnelHosts = ['.trycloudflare.com', process.env.DEV_TUNNEL_HOSTNAME].filter(Boolean)

export default defineConfig({
  site: SITE_URL,
  trailingSlash: 'always',
  // Prefetch visible links (pages are tiny) so a click or tap swaps immediately, like Gatsby did;
  // the page transitions only start once the new page has been swapped in.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  integrations: [react(), sitemap()],
  // Photos come from the site's R2 bucket (src/lib/images.ts).
  image: { domains: [new URL(PHOTOS_URL).hostname] },
  server: tunnel ? { allowedHosts: tunnelHosts } : {},
  vite: {
    // `import Logo from './logo.svg?react'` gives a React component.
    plugins: [svgr({ include: '**/*.svg?react', svgrOptions: { exportType: 'default' } })],
  },
})
