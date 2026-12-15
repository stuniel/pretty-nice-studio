# CLAUDE.md

Sabina's photography portfolio. Not launched yet: https://sabinastu.daniel-ae9.workers.dev
(no custom domain). It started as a copy of the Pretty Nice Studio site, an Astro static site
wrapping a React app ported from a 2019 Gatsby 2 site, so it shares that code. For now it
also still has Pretty Nice Studio's content and branding: see "Launch checklist" below.
Unlike Pretty Nice Studio, this site may change its design freely.

**This branch is Sabina's portfolio** (`sabinastu-astro`).

**Who works on it:** Sabina (GitHub `sabinaStudzinska`), whose site it is, usually on her own Mac,
and Daniel (`stuniel`), often over SSH. Sabina mostly uses the editor at `/admin/`; when she works
here, explain in plain words, show changes with a preview link before committing, and remember
that pushing to `sabinastu-astro` publishes the site. Her setup steps are in README.md
("Getting started").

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
- **Per-site files** (different on each branch): `site.config.mjs` (site URL, photo bucket URL),
  `wrangler.jsonc` (Worker name), `public/admin/config.yml` (editor: branch, bucket), `public/robots.txt`,
  `public/_headers`, `public/_redirects`, the content (`src/content/`), and the docs' site-specific
  parts. Everything else is shared code.
- `master` is still the old Gatsby version of Pretty Nice Studio (live on Netlify until the cutover).
- To work on both at once, give the second branch its own folder:
  `git worktree add ../sabinastu sabinastu-astro` (then `npm install` there).

## Preview links: tunnel when the user is remote

Check `echo "$SSH_CONNECTION"` once per session:
- **Set (the user works on this machine over SSH, as Daniel does):** `localhost` links are useless
  to them. **Whenever the user asks for a link, preview, or URL to see the site or a change, give
  them the tunnel URL, never a localhost/127.0.0.1 address**, following the steps below.
- **Empty (the user is at this computer, e.g. Sabina on her Mac):** start `npm run dev:local` if
  it isn't running and give http://localhost:4321 plus the page's path. Use the tunnel only if
  they want to look on another device (e.g. their phone), and say that link is public.

Tunnel steps:

1. **Reuse a running tunnel.** If `.astro/dev-tunnel-url` exists and the launcher is alive
   (`kill -0 "$(cat .astro/dev-tunnel.pid)"`), that file holds the current URL. Skip to step 3.
   (Both files are per checkout; don't use `pgrep`/`pkill`, another worktree may run its own tunnel.)
2. **Otherwise start it** in the background (keep it running after you reply):
   `mkdir -p .astro && npm run dev > .astro/dev-tunnel.log 2>&1`. Wait until `.astro/dev-tunnel-url` appears.
   It is written once the URL resolves, usually within ~30-90 s. If it doesn't appear after
   3 minutes, read `.astro/dev-tunnel.log` (`cloudflared` not installed? port in use? `status 429`
   means Cloudflare rate-limits new quick tunnels after many starts; the launcher retries for
   ~90 s) and report the problem instead of a link.
3. **Check it works** (`curl -s -o /dev/null -w '%{http_code}' <url>/` gives `200`), then give the
   URL, plus the path of the page you changed (e.g. `<url>/sessions/jane_doe/`).

Notes:
- The URL lives as long as the launcher. Restarting gives a new random URL, so don't restart it
  just to pick up changes: the dev server live-reloads file edits.
- The link is public. Stop the tunnel (`kill "$(cat .astro/dev-tunnel.pid)"`) when the user is done
  or asks you to.
- If `DEV_TUNNEL_TOKEN` / `DEV_TUNNEL_HOSTNAME` are set, the launcher uses that named tunnel and
  the URL is stable.
- For your own checks (not for the user) use `npm run dev:local` or build + `npx wrangler dev`.

## Setup

- Node 22, at least 22.23.4 (Astro's minimum; `.nvmrc` says 22, so `nvm install` gets the latest 22). `npm install`.
- `.npmrc` sets `legacy-peer-deps=true` on purpose (react-swipeable@4 declares React <= 16
  but works on 18). Don't remove it.
- No `.env` is required. Optional build-time variable: `PUBLIC_CF_BEACON_TOKEN`
  (Cloudflare Web Analytics token; without it the beacon is just omitted).
- Photos are downloaded from R2 during `dev` and `build`, so both need internet access.

## Commands

```sh
npm run dev       # dev server + Cloudflare quick tunnel (scripts/dev-tunnel.mjs); prints a PUBLIC URL
npm run dev:local # dev server only, http://localhost:4321
npm run build     # -> dist/ (first build ~4 min: downloads photos, AVIF encoding; cached afterwards)
npm run preview   # serve dist/
npx wrangler dev  # serve dist/ like production (_redirects, _headers, 404) - use for checks
npm run deploy    # build + deploy by hand (normally pushing deploys; see Deploy)
```

`npm run dev:local` run by an agent is detached into the background by Astro (`npx astro dev stop`
to stop). `npm run dev` stays in the foreground; see "Preview links" above.

There are no tests or linter in CI. Verify changes by building and checking pages in a browser.

## Git

- Remote: `origin` = `git@github.com:stuniel/pretty-nice-studio.git`.
- Portfolio work goes on **`sabinastu-astro`** (or branches off it). It is this site's main
  branch for good: never merge it into `master` or `pretty-nice-studio-astro`, or the other way
  round. See the two-sites section above.
- Commit messages: short imperative subject, explanatory body.

## Deploy

- Hosting: **Cloudflare Workers static assets** (not Pages), config in `wrangler.jsonc`.
  Account: "Daniel@launchable.studio's Account" (`eae9109b7b4a4c1ec716bfd107501e77`).
- Worker: `sabinastu`. **Pushing to `sabinastu-astro` deploys it**, including saves from the
  editor (Cloudflare Workers Builds: dashboard -> Workers -> the Worker -> Settings -> Builds).
  Other branches get a preview version, linked from the pull request. The build and deploy
  commands are `scripts/cf-build.mjs` (see its header); it skips the other site's branches.
- Build logs: dashboard -> Workers -> `sabinastu` -> Deployments, or the Cloudflare check on the
  GitHub commit. A build takes a few minutes, longer when many new photos were added.
- By hand (fallback): `npm run deploy` (needs `npx wrangler login` with access to that account).
- Current URL: https://sabinastu.daniel-ae9.workers.dev (served with `noindex` until launch)
- Rollback: `npx wrangler rollback`, or revert the commit and push.

## Photos and the editor

- **Photos** (originals) live in the R2 bucket `sabinastu-photos`; its public r2.dev URL is
  `PHOTOS_URL` in `site.config.mjs`. Content refers to a photo by its URL (what the editor
  writes) or its key in the bucket. The build downloads and encodes them (`src/lib/images.ts`);
  visitors only get the built files. The copied Pretty Nice Studio photos are under
  `sessions/<Session>/`, editor uploads under `uploads/`.
  Upload by hand: `npx wrangler r2 object put sabinastu-photos/<key> --file <path> --remote`.
- **Editor**: `/admin/` on the site, [Sveltia CMS](https://sveltiacms.app/docs) (version pinned in
  `public/admin/index.html`, config in `public/admin/config.yml`; keep its fields in sync with
  `src/content.config.ts`). Saving commits to this site's branch, which deploys it.
  - Sign-in: Worker `sveltia-cms-auth` (https://sveltia-cms-auth.daniel-ae9.workers.dev, deployed
    from a clone of github.com/sveltia/sveltia-cms-auth, shared by both sites) and the GitHub App
    `stuniel-sites-editor` (public, so non-owners can sign in; installed on this repo only); its client ID and secret are secrets of that Worker. The Worker's
    `ALLOWED_DOMAINS` var lists the sites' hostnames. Editors need a GitHub account with write
    access to the repo.
  - Uploads go from the browser straight to R2 with an R2 API token: its access key ID is in
    `config.yml`, the secret is typed into the editor once per browser (the owner has it).
    The bucket's CORS rules allow the site's origins and `http://localhost:4321`
    (`npx wrangler r2 bucket cors list sabinastu-photos`).
  - **A new domain for the site** must be added to the Worker's `ALLOWED_DOMAINS`, the bucket's
    CORS rules, and `site_url` in `config.yml`.

## Launch checklist (not done yet)

Still Pretty Nice Studio's, to replace before launch:
- **Content:** the sessions and the About/Contact pages (easiest in the editor; the copied photos
  in the bucket's `sessions/` folder can then be deleted), the making-of and cookie policy pages
  (`src/app/pages/`), and the old session redirects in `public/_redirects`.
- **Branding:** `TITLE`, `DESCRIPTION`, `og:site_name` in `src/layouts/Base.astro`; the
  "Fashion & beauty retouch" side text in `src/app/components/Layout.jsx`; the logo
  (`src/app/img/svg/`); email in `Footer.jsx` and `ContactPage.jsx`; social links in
  `Icons.jsx`; photo alt text in `ScrollablePosts.jsx`; favicons and og images in `public/img/`.

At launch (outward-facing steps need the owner's confirmation):
1. Add the domain to Cloudflare (copy any existing DNS records, especially email, first) and
   attach it as a custom domain of the `sabinastu` Worker. Set `SITE_URL` in `site.config.mjs` to it,
   and add it for the editor (see "A new domain for the site" above).
2. Allow indexing: remove `X-Robots-Tag: noindex` from `public/_headers`, and in
   `public/robots.txt` replace `Disallow: /` with `Allow: /` plus `Sitemap: <site>/sitemap-index.xml`.
3. Enable Web Analytics for the domain (or set `PUBLIC_CF_BEACON_TOKEN`).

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
- Content: `src/content/sessions/*.md` and `src/content/pages/*.md` (schema in
  `src/content.config.ts`), photos in R2 (see above). Row layouts: `src/lib/layouts.ts`.
  How to add sessions: `docs/adding-sessions.md`.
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
- Session URLs are lowercase (`/sessions/megan_davies/`). `position` orders both the home
  slider and the next/prev links.
- Photo references are exact: the React app finds a photo by the reference string as written in
  the content (`relativePath` in the data). A photo that can't be downloaded fails the build.
- Row layouts have names in the content (`src/lib/layouts.ts`); the React app gets the old
  numbers. Without `views`, rows are generated from `photos`. In a one-photo row the slot
  (`first`/`second`) only changes the entrance timing; `toViews` keeps existing sessions as written.
- Image quality settings (`QUALITY` in `src/lib/images.ts`) were tuned so output is sharper
  than the old site (PSNR vs source) at 2-5x smaller files. Re-check fidelity if changing them.

## Verifying visual changes

Check in a browser at desktop (1440x900), tablet (1024x768) and phone (390x844) sizes,
including navigating between pages (transitions), not only direct loads. Design changes
are fine here; for behavior you didn't mean to change, the Pretty Nice Studio branch
(`pretty-nice-studio-astro`) is the reference.
