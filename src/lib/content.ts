import { getCollection, getEntry, render } from 'astro:content'

// Prev/next order between sessions, kept identical to the old Gatsby site
// (it came from Gatsby's internal node order, not from `position`).
const SESSION_ORDER = [
  'Megan_Davies',
  'Alessandra_Wysocka',
  'Kaela_Speicher',
  'Dominika_Pawlas',
  'Meaghan_Wozniak',
  'Sumanta_Muth',
]

export const slugOf = (session: string) => session.toLowerCase()
export const pathOf = (session: string) => `/sessions/${ slugOf(session) }/`

// "<Session>/<file>.jpg" for every photo in src/assets/sessions/.
const PHOTO_PATHS = Object.keys(import.meta.glob('../assets/sessions/*/*.jpg')).map(path => path.split('/assets/sessions/')[1])

type SessionData = Awaited<ReturnType<typeof getCollection<'sessions'>>>[number]['data']

// The React app finds photos by "path contains name" (as the Gatsby site did): row photos
// within the session's folder, covers across all sessions. A name that matches no file,
// or more than one, breaks the page in the browser - so fail the build instead.
function checkPhotoReferences (sessions: SessionData[]) {
  const problems: string[] = []

  for (const { session, cover, views } of sessions) {
    const inFolder = PHOTO_PATHS.filter(path => path.startsWith(`${ session }/`))
    if (!inFolder.length) problems.push(`${ session }: no photos in src/assets/sessions/${ session }/`)

    const check = (where: string, name: string, candidates: string[]) => {
      const matches = candidates.filter(path => path.includes(name))
      if (matches.length === 0) problems.push(`${ session } ${ where }: no photo named "${ name }"`)
      if (matches.length > 1) problems.push(`${ session } ${ where }: "${ name }" matches several photos (${ matches.join(', ') }) - use a more specific name`)
    }

    check('cover', cover, PHOTO_PATHS)
    views.forEach(({ first, second }, i) => {
      if (first) check(`views row ${ i + 1 } first`, first, inFolder)
      if (second) check(`views row ${ i + 1 } second`, second, inFolder)
    })
  }

  if (problems.length) {
    throw new Error(`Session photo references don't match files in src/assets/sessions/:\n  - ${ problems.join('\n  - ') }`)
  }
}

export async function getSessions () {
  const entries = await getCollection('sessions')
  checkPhotoReferences(entries.map(entry => entry.data))
  const bySession = new Map(entries.map(entry => [entry.data.session, entry.data]))
  const ordered = [
    ...SESSION_ORDER.filter(session => bySession.has(session)),
    ...entries.map(entry => entry.data.session).filter(session => !SESSION_ORDER.includes(session)).sort(),
  ]

  return ordered.map((session, i) => ({
    data: bySession.get(session)!,
    prev: pathOf(ordered[(i - 1 + ordered.length) % ordered.length]),
    next: pathOf(ordered[(i + 1) % ordered.length]),
  }))
}

// `allMarkdownRemark.edges` as the home page query returned it (sorted by position).
export async function getHomeEdges () {
  const entries = await getCollection('sessions')
  checkPhotoReferences(entries.map(entry => entry.data))

  return entries
    .map(entry => entry.data)
    .sort((a, b) => a.position - b.position)
    .map(data => ({ node: { id: data.session, fields: { slug: pathOf(data.session) }, frontmatter: data } }))
}

export async function getPage (id: string) {
  const entry = await getEntry('pages', id)
  if (!entry) throw new Error(`Missing page content: ${ id }`)
  const { Content } = await render(entry)

  return { entry, Content, html: entry.rendered?.html ?? '' }
}
