# Adding and editing sessions

How to add a session (a photo shoot) to the website, change one, and publish it.

**The site editor:** <https://pretty-nice-studio.daniel-ae9.workers.dev/admin/>
(<https://www.prettynicestudio.com/admin/> once the domain has moved to Cloudflare).

Saving in the editor publishes the site by itself, within a few minutes. Developers can also
edit the files directly; see [editing the files](#editing-the-files-developers).

- [Before you start](#before-you-start)
- [Add a session](#add-a-session)
- [Arrange the rows yourself](#arrange-the-rows-yourself)
- [Change or remove a session](#change-or-remove-a-session)
- [About and Contact pages](#about-and-contact-pages)
- [Editing the files (developers)](#editing-the-files-developers)
- [When something goes wrong](#when-something-goes-wrong)

## Before you start

You need, once:

- **A GitHub account with access to the site's repository.** Ask Daniel to add you.
- **The photo upload key** (an "R2 secret access key"). The editor asks for it the first time you
  upload a photo in a browser, then remembers it. Ask Daniel for it, and keep it private.

To sign in, open the editor and choose **Sign In with GitHub**.

## Add a session

1. Open **Sessions** and choose **New Session**.
2. Fill in:
   - **Name**: the session's name, e.g. `Jane Doe`.
   - **URL name**: the page address, e.g. `Jane_Doe` gives `/sessions/jane_doe/`. Letters,
     digits, `_` and `-` only. Don't change it after publishing, or old links break.
   - **Position**: its place on the home page slider and in the next/previous order
     (1 = first). If you put it in the middle, renumber the others so the numbers stay unique.
   - **Credits**: one line per person, e.g. *Photographer: Jane Doe*, *Model: ...*.
   - **Cover photo**: the photo shown for this session on the home page.
   - **Photos**: upload the session's photos and drag them into display order.
3. **Save.** The site is rebuilt and the new session is live within a few minutes (longer
   when many new photos were added). Check the home page and `/sessions/jane_doe/`.

The photos are arranged in rows automatically, alternating large single photos and pairs. To
choose the layout of each row, see the next section.

**About the photos:**

- 4:5 portrait looks best, e.g. 1728 × 2160 px. Every current photo has that shape and the
  layouts are designed around it.
- Upload full-quality exports. The editor shrinks very large files (to at most 2560 px) before
  uploading, and the site makes its own smaller versions.
- The same photo can be the cover and appear in a row.

## Arrange the rows yourself

In **Rows**, add one row per line of the session page, top to bottom. When there are rows,
they replace the automatic arrangement (the **Photos** list is then not used).

Each row has a **Layout** and one or two photos:

| Layout | Photos | Looks like |
|---|---|---|
| One photo, large, centered | First | One wide photo in the middle |
| One photo, big, on the left | First | A big photo against the left edge |
| One photo, big, on the right | First | A big photo against the right edge |
| Two photos side by side | First, Second | Two photos next to each other |
| Two photos, first higher | First, Second | Staggered: first higher, second lower |
| Two photos, second higher | First, Second | Staggered: first lower, second higher |
| One big and one smaller photo | First, Second | A big photo on the left, a smaller one beside it |

Tips:

- Alternating single photos and pairs reads well; see Megan Davies.
- On a computer a row fills about one screen height, so 3–6 rows is typical.
- Phones and tablets ignore the layouts and show the photos one below the other.

## Change or remove a session

- **Change anything:** open the session, edit, **Save**.
- **Reorder sessions:** change **Position** in the sessions involved.
- **Remove a session:** open it and choose **Delete**. Renumber the positions of the others if
  you want to close the gap.

Every save is recorded on GitHub, so a mistake can always be undone; ask Daniel.

## About and Contact pages

In **Pages** you can change the About text and photo, and the Contact photo.

## Editing the files (developers)

Each session is a Markdown file, `src/content/sessions/<URL name>.md`; the editor writes the
same files. The fields are checked by the schema in `src/content.config.ts`.

```yaml
---
title: Jane Doe
session: Jane_Doe            # URL name; must match the file name
position: 7
info:
  - role: 'Photographer'
    name: 'Jane Doe'
cover: https://pub-....r2.dev/uploads/jd-0101.webp
photos:                      # rows are generated from these...
  - https://pub-....r2.dev/uploads/jd-0102.webp
  - https://pub-....r2.dev/uploads/jd-0103.webp
views:                       # ...unless you list the rows
  - type: single-center
    first: https://pub-....r2.dev/uploads/jd-0102.webp
  - type: pair-second-high
    first: https://pub-....r2.dev/uploads/jd-0103.webp
    second: https://pub-....r2.dev/uploads/jd-0104.webp
---
```

- **Photos** live in the site's Cloudflare R2 bucket (see `CLAUDE.md`). A photo field holds the
  photo's URL, or its key in the bucket (`uploads/jd-0102.webp`). Upload with the editor, or
  `npx wrangler r2 object put <bucket>/<key> --file <file> --remote`.
- **Layout names** (`type`): `single-center`, `single-left`, `single-right`, `pair`,
  `pair-first-high`, `pair-second-high`, `big-and-small` (in the table above, in that order).
  They're defined in `src/lib/layouts.ts`; the old numbers still work.
- **Preview:** `npm run dev` prints a public tunnel link to the dev server (see the README).
- **Publish:** push to the site's branch (`pretty-nice-studio-astro`). Cloudflare builds and
  deploys it. A pull request from another branch gets a preview link instead.

## When something goes wrong

If a save or push doesn't show up on the site after ~10 minutes, the build probably failed and
the site still shows the previous version. Look at the build log: on GitHub, the commit's check
mark (a red ✗ is a failure) links to it; or Cloudflare dashboard → Workers → the site →
Deployments. Common messages:

**A photo can't be downloaded:**
```
Photo "https://pub-....r2.dev/uploads/jd-0130.webp" could not be loaded (wrong name, or not uploaded?)
```
The photo was deleted from the media library or the address is mistyped. Pick the photo again
in the editor.

**A field is missing or wrong**, e.g. no cover photo, or a URL name with spaces. The message
names the file and the field.

**A session needs `views` (rows) or `photos`:** add photos, or rows.
