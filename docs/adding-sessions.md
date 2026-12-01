# Adding and editing sessions

How to add a new session (a photo shoot) to the website, change photos in an
existing one, and publish the result. There is no admin panel: sessions are
files in this repository, and the site is rebuilt from them.

- [Before you start](#before-you-start)
- [Add a new session](#add-a-new-session)
- [Choose the row layouts](#choose-the-row-layouts)
- [Change an existing session](#change-an-existing-session)
- [Preview and publish](#preview-and-publish)
- [Rules and gotchas](#rules-and-gotchas)
- [When the build fails](#when-the-build-fails)

## Before you start

You need:

- **Git access** to this repository.
- **Node 22** (`.nvmrc` has the version; with nvm run `nvm use`).
- **Dependencies installed**: run `npm install` once in the repository folder.
- **To publish**: access to the Cloudflare account, and `npx wrangler login` run once.

Work on a branch and open a pull request, so someone can look at the preview first.

## Add a new session

A session is two things: a **folder of photos** and a **Markdown file** that
describes it. Both are named after the session, `First_Last` with an underscore.
In the steps below the session is `Jane_Doe`.

### 1. Prepare the photos

- **Format:** JPEG, sRGB color profile.
- **Size:** 1728 × 2160 pixels (4:5 portrait). Every current photo has this size and the
  layouts assume it.
- **Quality:** export at full quality. The build makes the smaller AVIF/WebP/JPEG versions
  for the website itself, so don't compress them beforehand.

### 2. Add the photo folder

```
src/assets/sessions/Jane_Doe/
  JD_0101.jpg
  JD_0102.jpg
  JD_0103.jpg
  ...
```

Photos are referred to by file name without `.jpg`, so give them distinct names. See
[rules and gotchas](#rules-and-gotchas).

### 3. Create the session file

Create `src/content/sessions/Jane_Doe.md`. The easiest way is to copy an existing
session file and edit it:

```yaml
---
templateKey: session
title: Jane Doe              # the session's name (not shown on the site)
session: Jane_Doe            # must match the photo folder name exactly
date: 2026-10-08T12:00:00.000Z
position: 7                  # place on the home page slider (1 = first)
info:                        # credits on the home page, in this order
  - role: 'Photographer'
    name: 'Jane Doe'
  - role: 'Model'
    name: 'Someone Else'
  - role: 'Make Up'
    name: 'Another Person'
  - role: 'Retouch'
    name: 'Pretty Nice Studio'
cover: JD_0101               # photo for the home page slider
views:                       # rows of the session page, top to bottom
  - type: 3
    first: JD_0102
    second: null
    description: null
  - type: 2
    first: JD_0103
    second: JD_0104
    description: null
  - type: 13
    first: null
    second: JD_0105
    description: null
tags:
  - beauty
  - retouch
---
```

Field by field:

| Field | What it does |
|---|---|
| `title` | The session's name. Not shown on the site; the credits come from `info`. |
| `session` | Must be exactly the photo folder name. The page URL is this, lowercased: `/sessions/jane_doe/`. |
| `date` | When it was added. Not shown on the site. |
| `position` | Order on the home page slider. If you insert a session in the middle, renumber the others so the numbers stay unique. |
| `info` | The credits list. `role` can be any text (`Agency`, `Hair`, `Stylist`, ...). |
| `cover` | The photo shown for this session on the home page. |
| `views` | The rows of photos on the session page. See [choose the row layouts](#choose-the-row-layouts). |
| `tags` | Not shown on the site. Keep `beauty` / `retouch`. |

### 4. Add it to the next/previous order

At the end of a session page there are "next project" / "prev project" links. Their
order is the `SESSION_ORDER` list in `src/lib/content.ts`. Add `'Jane_Doe'` where it
should go:

```ts
const SESSION_ORDER = [
  'Megan_Davies',
  'Alessandra_Wysocka',
  'Kaela_Speicher',
  'Dominika_Pawlas',
  'Meaghan_Wozniak',
  'Sumanta_Muth',
  'Jane_Doe',
]
```

If you forget, the session still works and is added at the end of the cycle.

### 5. Preview it

```sh
npm run dev
```

It prints two addresses: **Local** (on the machine itself) and **Tunnel**, a public
`https://...trycloudflare.com` link that works in any browser or on a phone, useful when you
work on a remote machine over SSH. The tunnel link appears within about a minute and changes
every time you start `npm run dev`. Use `npm run dev:local` if you don't want a public link.

Open the home page (`/`) to see the slider, and `/sessions/jane_doe/` for the session page. Check it on a narrow
browser window too. Phones and tablets show the rows stacked vertically. Then
[publish](#preview-and-publish).

## Choose the row layouts

Each entry in `views` is one row with a layout `type` and up to two photos, `first` and
`second`. Use `null` for a slot the layout doesn't use. `description` is always `null`.

These layouts are used by the current sessions and look right. Copying a row from the
example session is the quickest way to get one exactly right.

| `type` | Layout | Photos | Example to copy |
|---|---|---|---|
| `0` | Two photos side by side | `first`, `second` | `Alessandra_Wysocka.md`, row 3 |
| `1` | Two photos, staggered: first higher, second lower | `first`, `second` | `Meaghan_Wozniak.md`, row 1 |
| `2` | Two photos, staggered: first lower, second higher | `first`, `second` | `Megan_Davies.md`, row 2 |
| `3` | One large photo, centered | `first` **or** `second` | `Megan_Davies.md`, row 1 |
| `12` | One big photo on the left | `first` | `Megan_Davies.md`, row 4 |
| `13` | One big photo on the right | `second` | `Kaela_Speicher.md`, row 1 |
| `14` | One big and one smaller photo | `first`, `second` | `Alessandra_Wysocka.md`, row 2 |

Types `4`–`10` and `15` also exist in the code but no session uses them, so they
haven't been checked. If you try one, look at it carefully in the preview at several
window sizes.

Tips:

- Alternating single-photo and two-photo rows reads well. Look at `Megan_Davies.md`.
- On desktop a row fills about one screen height, so a session of 3–6 rows is typical.
- A photo can appear in a row *and* be the `cover`.

## Change an existing session

- **Swap a photo:** put the new file in the session's folder, change its name in the `.md`
  file, and delete the old file if nothing else uses it.
- **Reorder rows:** move the `views` entries up or down.
- **Edit credits:** change `info`.
- **Remove a session:** delete its `.md` file and its photo folder, remove it from
  `SESSION_ORDER`, and renumber `position` in the remaining sessions.

## Preview and publish

1. **Preview** with `npm run dev`, locally or through the tunnel link it prints. Changes
   to files show up in the browser immediately.
2. **Check the production build** with `npm run build`. This is also what catches mistakes
   (see below). The first build after adding photos takes a few minutes while it
   creates the image versions; later builds reuse them.
3. **Commit and open a pull request** with the photos and the `.md` file.
4. **Publish** after the pull request is merged into `pretty-nice-studio-astro` (the
   Pretty Nice Studio branch; this repo also holds another site, see the README):

   ```sh
   git checkout pretty-nice-studio-astro && git pull
   npm run deploy
   ```

   This builds the site and uploads it to Cloudflare. It's live within a minute. Check
   <https://pretty-nice-studio.daniel-ae9.workers.dev> (<https://www.prettynicestudio.com>
   once the domain has moved to Cloudflare).

To undo a bad publish, run `npx wrangler rollback`. It restores the previous version.

## Rules and gotchas

- **Photo names are matched by "contains".** A row photo named `JD_01` would also match
  `JD_010` and `JD_011`. Use names that aren't prefixes of each other, e.g. always four digits:
  `JD_0001`, `JD_0012`.
- **`cover` names must be unique across all sessions**, not just within the session. The
  home page looks covers up among every session's photos.
- **Spaces in file names are fine** (`_MG_4841 v2.jpg`), as long as the name in the `.md`
  file is identical, without `.jpg`.
- **Names are case-sensitive.** `JD_0101` and `jd_0101` are different.
- **Indentation in the `.md` header matters.** It's YAML. Use spaces, never tabs, and keep
  the indentation of the examples.
- **The folder name, `session:` value and file name must all match** (`Jane_Doe`).

## When the build fails

`npm run build` (and `npm run deploy`) refuses to build a site with broken sessions, and
says what's wrong. The common messages:

**A photo name doesn't match a file:**
```
Session photo references don't match files in src/assets/sessions/:
  - Jane_Doe views row 2 first: no photo named "JD_0130"
```
Fix the name in the `.md` file, or add the missing photo.

**A photo name matches several files:**
```
  - Jane_Doe views row 2 first: "JD_01" matches several photos (Jane_Doe/JD_0101.jpg, Jane_Doe/JD_0102.jpg) - use a more specific name
```
Use the full file name (`JD_0101`).

**The photo folder is missing or misnamed:**
```
  - Jane_Doe: no photos in src/assets/sessions/Jane_Doe/
```
Check that the folder name matches `session:` exactly.

**A field is missing or has the wrong type**, e.g. `position: seven`, a missing `cover`, or
bad indentation. The error names the file and the field. Compare against an existing
session file.

If something looks wrong in the browser but the build passes, compare your `.md` file
with an existing session.
