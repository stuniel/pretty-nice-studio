# CLAUDE.md

Website for Pretty Nice Studio (fashion & beauty retouching): https://www.prettynicestudio.com.
Astro static site wrapping a React app that was ported from a 2019 Gatsby 2 site. The goal
of the port was to look and animate **identically** to the old site; keep it that way.

## Setup

- Node 22 (`.nvmrc`; Astro needs >= 22.12, some deps prefer >= 22.19). `npm install`.
- `.npmrc` sets `legacy-peer-deps=true` on purpose (react-swipeable@4 declares React <= 16
  but works on 18). Don't remove it.
- No `.env` is required. Optional build-time variable: `PUBLIC_CF_BEACON_TOKEN`
  (Cloudflare Web Analytics token; without it the beacon is just omitted).

## Commands

```sh
npm run dev       # dev server + Cloudflare quick tunnel (scripts/dev-tunnel.mjs); prints a PUBLIC URL
npm run dev:local # dev server only, http://localhost:4321
npm run build     # -> dist/ (first build ~3 min: AVIF encoding; cached afterwards)
npm run preview   # serve dist/
npx wrangler dev  # serve dist/ like production (_redirects, _headers, 404) - use for checks
npm run deploy    # build + wrangler deploy to Cloudflare
```

`npm run dev` is for humans previewing over SSH: it exposes the dev server publicly via a
random `*.trycloudflare.com` URL (or a named tunnel if `DEV_TUNNEL_TOKEN`/`DEV_TUNNEL_HOSTNAME`
are set). For your own checks use `npm run dev:local`, which Astro runs in the background when an
agent starts it (`npx astro dev stop` to stop), or build + `npx wrangler dev`. When the user asks
for a preview link, run `npm run dev` in the background and give them the printed Tunnel URL.

There are no tests or linter in CI. Verify changes by building and checking pages in a browser.

## Git

- Remote: `origin` = `git@github.com:stuniel/pretty-nice-studio.git`.
- `master` is still the old Gatsby site. The Astro port is on **`astro-port`**. Work there (or on
  branches off it) until it is merged into `master` after the domain cutover.
- Commit messages: short imperative subject, explanatory body.

## Deploy

- Hosting: **Cloudflare Workers static assets** (not Pages), config in `wrangler.jsonc`.
  Account: "Daniel@launchable.studio's Account" (`eae9109b7b4a4c1ec716bfd107501e77`).
- Deploys are manual: `npm run deploy` (needs `npx wrangler login` with access to that account).
  Not connected to GitHub, so pushing does not deploy.
- Current URL: https://pretty-nice-studio.daniel-ae9.workers.dev
- Rollback: `npx wrangler rollback`.

## Domain cutover status (not done yet)

`prettynicestudio.com` still runs the old Gatsby site on **Netlify** (DNS on Netlify / NS1,
registrar OVH). Remaining steps, each needing the owner's confirmation:
1. Add the domain to Cloudflare and copy all DNS records first. **Email is Zoho**: MX
   `mx.zoho.com` (10), `mx2.zoho.com` (20), `mx3.zoho.com` (50); TXT
   `v=spf1 include:zoho.com ~all`; TXT `zoho-verification=zb15414291.zmverify.zoho.com`;
   TXT `zmail._domainkey` (DKIM). Losing these breaks the studio's email.
2. Switch nameservers at OVH (disable DNSSEC first if on).
3. Attach `www.prettynicestudio.com` as a custom domain of the Worker. Add a root -> www
   redirect rule (dashboard: Rules -> Redirect Rules template).
4. Enable Web Analytics (or set `PUBLIC_CF_BEACON_TOKEN`).
5. Keep Netlify as rollback for a while, then merge `astro-port` -> `master` and delete the Netlify site.

## Architecture

- `src/app/` is the React app (legacy code from Gatsby: components, Redux state, page transitions).
  `src/app/App.jsx` is its root.
- `src/layouts/Base.astro` renders `<App client:only="react" transition:persist="app" ...>` on
  every page. The island persists across client-side navigations and Astro re-renders it with
  the new page's props. This replicates gatsby-plugin-layout and is what makes the page
  transitions in `src/app/components/Transition.jsx` work. Every route must go through `Base.astro`.
- `src/pages/*.astro` build the **same data shapes the old Gatsby GraphQL queries returned**
  (`allMarkdownRemark.edges`, `images.photos[].photo.childImageSharp.fluid`, ...), via
  `src/lib/content.ts` and `src/lib/images.ts`. The React pages consume those unchanged.
- `src/app/compat/` replaces Gatsby APIs: `Link`, `navigate`, `Img` (gatsby-image lookalike).
- Content: `src/content/sessions/*.md` (schema in `src/content.config.ts`),
  photos in `src/assets/sessions/<Session>/`. How to add sessions: `docs/adding-sessions.md`.
- `public/`: favicons/og images, `robots.txt`, `_redirects` (old mixed-case session URLs ->
  lowercase, trailing slashes as 301s), `_headers` (HSTS, X-Frame-Options).

## Constraints (learned the hard way)

- **Stay on React 18.3.** React 19 breaks react-transition-group@2 (legacy context): the page
  renders blank. Upgrading means moving to react-transition-group v4 with `nodeRef`.
- **No side effects in `componentWillReceiveProps`/render-phase lifecycles.** React 18's
  concurrent rendering (Astro uses `createRoot`) can call them several times per update.
  `TOGGLE_TRANSITION` flips a boolean, so repeats break transitions (mobile session photos
  stayed invisible). Side effects go in `componentDidUpdate`; see `Transition.jsx`, `slider.jsx`.
- **styled-components 6: nested pseudo-selectors need `&`** (`&:first-child`, `&:hover`).
  Without it v6 emits a descendant selector and layouts silently break.
- styled-components CSS must survive client-side navigation: `Base.astro` moves
  `style[data-styled]` into the new `<head>` on `astro:before-swap`, and `App.jsx` uses
  `disableCSSOMInjection`. Don't remove either.
- Global CSS targets `div#___gatsby`; `Base.astro` keeps that wrapper. Don't rename it.
- Session URLs are lowercase (`/sessions/megan_davies/`). Prev/next order is `SESSION_ORDER`
  in `src/lib/content.ts` (matches the old site, not `position`).
- Photos are matched by "path contains name" (inherited behavior). `checkPhotoReferences`
  in `src/lib/content.ts` fails the build on unknown or ambiguous names. Covers must be
  unique across all sessions.
- Image quality settings (`QUALITY` in `src/lib/images.ts`) were tuned so output is sharper
  than the old site (PSNR vs source) at 2-5x smaller files. Re-check fidelity if changing them.

## Verifying visual changes

The old site at https://www.prettynicestudio.com (until cutover) is the reference.
Compare in a browser at desktop (1440x900), tablet (1024x768) and phone (390x844) sizes,
including navigating between pages (transitions), not only direct loads. Photo positions
and sizes on every page matched the old site exactly at the time of the port; keep it so.
