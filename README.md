# Pretty Nice Studio

Website for [prettynicestudio.com](https://www.prettynicestudio.com): an [Astro](https://astro.build)
static site, hosted on Cloudflare (Workers static assets).

## Develop

Requires Node 22 (see `.nvmrc`).

```sh
npm install
npm run dev       # dev server + Cloudflare Tunnel (prints a public preview URL)
npm run dev:local # dev server only, http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/
npx wrangler dev  # serve dist/ the way Cloudflare does (_redirects, _headers, 404)
```

### Previewing from another device (tunnel)

`npm run dev` also opens a [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
to the dev server and prints its URL, so changes made on a remote machine (e.g. over SSH)
can be previewed in any browser or on a phone, with live reload. It needs `cloudflared`
(`brew install cloudflared`); without it the dev server still runs, locally only.

- **Quick tunnel (default):** no account or setup. The URL is random
  (`https://<words>.trycloudflare.com`), changes on every start, and is printed once it
  resolves (up to about a minute). Anyone with the URL can see the preview.
- **Named tunnel (stable URL):** create a tunnel in Cloudflare Zero Trust -> Networks -> Tunnels
  with a public hostname routed to `http://127.0.0.1:4321` (not `localhost`; needs a domain on Cloudflare),
  then start with `DEV_TUNNEL_TOKEN=<token> DEV_TUNNEL_HOSTNAME=<hostname> npm run dev`.
  Put the two variables in your shell profile to make it the default; protect the hostname
  with Cloudflare Access if it shouldn't be public.

The tunnel uses its own empty `cloudflared` config, so tunnels from other projects in
`~/.cloudflared/config.yml` don't interfere. Set `DEV_TUNNEL_DEBUG=1` to see `cloudflared`'s log.

## How it fits together

- **The site is one React app** (`src/app/`), ported from the original Gatsby site with its
  components, Redux state and page transitions intact. `src/app/App.jsx` is its root.
- **Astro builds the pages** (`src/pages/`). Every page renders `<App>` through
  `src/layouts/Base.astro` with `transition:persist`, so the app stays mounted across
  navigations and the transitions in `src/app/components/Transition.jsx` run as before.
- **Content** lives in `src/content/` (Markdown, schema in `src/content.config.ts`).
  `src/lib/content.ts` and `src/lib/images.ts` turn it into the data shapes the app expects.
- **Photos** live in `src/assets/sessions/<Session>/`. Session frontmatter refers to them by
  file name without extension. They are resized to AVIF/WebP/JPEG at build time.
- **Static files** (favicons, og images, `robots.txt`, `_redirects`, `_headers`) are in `public/`.

## Adding a session

See **[docs/adding-sessions.md](docs/adding-sessions.md)**: adding photos and a session file,
choosing row layouts, previewing, publishing, and what build errors mean.

## Deploy

`npm run deploy` builds and deploys with Wrangler (`wrangler.jsonc`). Set
`PUBLIC_CF_BEACON_TOKEN` at build time to enable Cloudflare Web Analytics.
