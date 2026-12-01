import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import sitemap from '@astrojs/sitemap'
import svgr from 'vite-plugin-svgr'

// Set by scripts/dev-tunnel.mjs (`npm run dev`), which serves the dev server through a
// Cloudflare Tunnel: accept the tunnel's hostname. (HMR needs nothing: the client connects
// back to whatever host and port the page was loaded from.)
const tunnel = process.env.DEV_TUNNEL === '1'
const tunnelHosts = ['.trycloudflare.com', process.env.DEV_TUNNEL_HOSTNAME].filter(Boolean)

export default defineConfig({
  // Change to the custom domain once it's attached to the Worker (see CLAUDE.md).
  site: 'https://sabinastu.daniel-ae9.workers.dev',
  trailingSlash: 'always',
  // Prefetch visible links (pages are tiny) so a click or tap swaps immediately, like Gatsby did;
  // the page transitions only start once the new page has been swapped in.
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  integrations: [react(), sitemap()],
  server: tunnel ? { allowedHosts: tunnelHosts } : {},
  vite: {
    // `import Logo from './logo.svg?react'` gives a React component.
    plugins: [svgr({ include: '**/*.svg?react', svgrOptions: { exportType: 'default' } })],
  },
})
