import { getCollection, getEntry, render } from 'astro:content'

import { defaultRows, toViews } from './layouts'

export const slugOf = (session: string) => session.toLowerCase()
export const pathOf = (session: string) => `/sessions/${ slugOf(session) }/`

// Sessions in `position` order (the home slider order, also used for next/prev), with
// `views` in the shape the React app expects: generated from `photos` when absent.
async function sortedSessions () {
  const entries = await getCollection('sessions')

  return entries
    .map(({ data }) => ({ ...data, views: toViews(data.views?.length ? data.views : defaultRows(data.photos ?? [])) }))
    .sort((a, b) => a.position - b.position || a.session.localeCompare(b.session))
}

export async function getSessions () {
  const sessions = await sortedSessions()

  return sessions.map((data, i) => ({
    data,
    prev: pathOf(sessions[(i - 1 + sessions.length) % sessions.length].session),
    next: pathOf(sessions[(i + 1) % sessions.length].session),
  }))
}

// `allMarkdownRemark.edges` as the home page query returned it.
export async function getHomeEdges () {
  const sessions = await sortedSessions()

  return sessions.map(data => ({ node: { id: data.session, fields: { slug: pathOf(data.session) }, frontmatter: data } }))
}

export async function getPage (id: string) {
  const entry = await getEntry('pages', id)
  if (!entry) throw new Error(`Missing page content: ${ id }`)
  const { Content } = await render(entry)

  return { entry, Content, html: entry.rendered?.html ?? '' }
}
