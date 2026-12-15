# Sabina's photography portfolio

Sabina's photography portfolio: an [Astro](https://astro.build) static site, hosted on
Cloudflare (Workers static assets). Not launched yet; preview at
https://sabinastu.daniel-ae9.workers.dev.

This branch, `sabinastu-astro`, is the portfolio. It started as a copy of the Pretty Nice Studio
site (branch `pretty-nice-studio-astro`) and still has its content and branding; the launch
checklist in [CLAUDE.md](CLAUDE.md) lists what to replace.

## This repo hosts two sites (one branch each)

| Branch | Site | Cloudflare Worker | Production URL |
|---|---|---|---|
| `pretty-nice-studio-astro` | Pretty Nice Studio (retouching studio) | `pretty-nice-studio` | https://pretty-nice-studio.daniel-ae9.workers.dev (www.prettynicestudio.com after the domain cutover) |
| `sabinastu-astro` | Sabina's photography portfolio | `sabinastu` | https://sabinastu.daniel-ae9.workers.dev (no custom domain yet) |

- **The checked-out branch decides which site you are working on and deploying.** Check
  `git branch --show-current` before changing anything, and commit to the branch of the site
  being changed. `npm run deploy` deploys to the Worker named in that branch's `wrangler.jsonc`,
  so it can't publish one site over the other.
- **Never merge one branch into the other.** They share the code but have different content,
  branding and config. To share a fix to the code (`src/app/`, `src/lib/`, `src/layouts/`,
  `scripts/`, config), commit it on its own, without content changes, and `git cherry-pick` it
  onto the other branch.
- `master` is still the old Gatsby version of Pretty Nice Studio (live on Netlify until the cutover).
- To work on both at once, give the second branch its own folder:
  `git worktree add ../sabinastu sabinastu-astro` (then `npm install` there).


## Develop

Requires Node 22.23.4 or newer 22.x (see `.nvmrc`; `nvm install` picks it).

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
- **Photos** live in a Cloudflare R2 bucket (`PHOTOS_URL` in `site.config.mjs`); the content
  refers to them by URL. The build downloads them and makes AVIF/WebP/JPEG versions.
- **The editor** at `/admin/` ([Sveltia CMS](https://sveltiacms.app), config in
  `public/admin/config.yml`) edits the content and uploads photos to R2; saving commits to GitHub.
- **Static files** (favicons, og images, `robots.txt`, `_redirects`, `_headers`) are in `public/`.

## Adding a session

Open the editor at **https://sabinastu.daniel-ae9.workers.dev/admin/**. See
**[docs/adding-sessions.md](docs/adding-sessions.md)** for the editor, editing the files directly,
row layouts, and what build errors mean.

## Deploy

**Pushing to `sabinastu-astro` deploys the site** (Cloudflare Workers Builds, using
`scripts/cf-build.mjs`), and so does saving in the editor. Pull requests get a preview link. The
site is the `sabinastu` Worker (`wrangler.jsonc`): https://sabinastu.daniel-ae9.workers.dev.
`npm run deploy` deploys by hand. Until launch it is served with `noindex`
(`public/_headers`, `public/robots.txt`). Set
`PUBLIC_CF_BEACON_TOKEN` at build time to enable Cloudflare Web Analytics.
