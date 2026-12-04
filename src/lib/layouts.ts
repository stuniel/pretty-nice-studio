// Row layouts of a session page. Content uses the names; the React app
// (`getLayoutComponent` in src/app/components/ScrollablePosts.jsx) uses the numbers.
// Numbers 4-10 and 15 also exist there but are untested, so they have no name (content
// can still use them as numbers).
export const LAYOUTS = {
  'pair': 0, // two photos side by side
  'pair-first-high': 1, // two photos, first higher, second lower
  'pair-second-high': 2, // two photos, first lower, second higher
  'single-center': 3, // one large photo, centered
  'single-left': 12, // one big photo on the left
  'single-right': 13, // one big photo on the right
  'big-and-small': 14, // one big and one smaller photo
} as const

export type LayoutName = keyof typeof LAYOUTS
export const LAYOUT_NAMES = Object.keys(LAYOUTS) as [LayoutName, ...LayoutName[]]

export type Row = { type: LayoutName | number, first?: string | null, second?: string | null }

// Rows for a session that lists only `photos`: this pattern, repeated.
const PATTERN: { type: LayoutName, count: 1 | 2 }[] = [
  { type: 'single-center', count: 1 },
  { type: 'pair-second-high', count: 2 },
  { type: 'single-right', count: 1 },
  { type: 'single-left', count: 1 },
  { type: 'pair-first-high', count: 2 },
  { type: 'pair', count: 2 },
]

export function defaultRows (photos: string[]): Row[] {
  const rows: Row[] = []
  for (let i = 0, step = 0; i < photos.length; step++) {
    const { type, count } = PATTERN[step % PATTERN.length]
    if (count > photos.length - i) {
      // Not enough photos left for this layout.
      rows.push({ type: 'single-center', first: photos[i++] })
      continue
    }
    rows.push(count === 1 ? { type, first: photos[i++] } : { type, first: photos[i++], second: photos[i++] })
  }
  return rows
}

// The `views` shape the React app expects: layout numbers, both slots present.
// The slot only changes the photo's entrance timing. A one-photo row normally uses `first`;
// `single-right` with only `first` moves it to `second`, where the existing sessions have it.
export function toViews (rows: Row[]) {
  return rows.map(({ type, first, second }) => {
    const layout = typeof type === 'number' ? type : LAYOUTS[type]
    const swap = layout === LAYOUTS['single-right'] && first && !second

    return {
      type: layout,
      first: (swap ? null : first) ?? null,
      second: (swap ? first : second) ?? null,
      description: null,
    }
  })
}
