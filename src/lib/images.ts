import { getImage } from 'astro:assets'

import { PHOTOS_URL } from '../../site.config.mjs'

// Builds the `{ photos: [{ photo: { relativePath, childImageSharp: { fluid } } }] }`
// shape that the Gatsby GraphQL queries returned, so the React pages are unchanged.
// `relativePath` is the photo reference exactly as written in the content; the React app
// looks photos up by it.
//
// The originals live in the site's R2 bucket (PHOTOS_URL). The build downloads them and makes
// the web versions; Astro caches those in node_modules/.astro, so only new photos are encoded.

const WIDTHS = [432, 864, 1728]
const SIZES = '(max-width: 1728px) 100vw, 1728px'
const QUALITY = { avif: 65, webp: 85, jpg: 85 }

const PHOTOS_HOST = new URL(PHOTOS_URL).host

// A photo reference is a URL in the bucket, or a key in it (`sessions/Jane_Doe/JD_0101.jpg`).
export function photoUrl (ref: string) {
  if (/^https?:\/\//.test(ref)) {
    const url = new URL(ref)
    if (url.host !== PHOTOS_HOST) {
      throw new Error(`Photo "${ ref }" is not in this site's photo bucket (${ PHOTOS_URL }; see site.config.mjs)`)
    }
    return url.href
  }
  return new URL(ref.replace(/^\//, '').split('/').map(encodeURIComponent).join('/'), `${ PHOTOS_URL }/`).href
}

async function fluid (ref: string) {
  const src = photoUrl(ref)
  const variant = (format: 'avif' | 'webp' | 'jpg') =>
    getImage({ src, inferSize: true, widths: WIDTHS, format, quality: QUALITY[format] })

  let avif, webp, jpg
  try {
    [avif, webp, jpg] = await Promise.all([variant('avif'), variant('webp'), variant('jpg')])
  } catch (error) {
    const from = src === ref ? '' : ` from ${ src }`
    throw new Error(`Photo "${ ref }" could not be loaded${ from } (wrong name, or not uploaded?): ${ (error as Error).message }`)
  }
  const { width, height } = jpg.options as { width: number, height: number }

  return {
    aspectRatio: width / height,
    src: jpg.src,
    srcSet: jpg.srcSet.attribute,
    srcSetWebp: webp.srcSet.attribute,
    srcSetAvif: avif.srcSet.attribute,
    sizes: SIZES,
    presentationWidth: width,
  }
}

export async function photos (refs: (string | null | undefined)[]) {
  const unique = [...new Set(refs.filter((ref): ref is string => Boolean(ref)))]

  return {
    photos: await Promise.all(unique.map(async ref => ({
      photo: { relativePath: ref, childImageSharp: { fluid: await fluid(ref) } },
    }))),
  }
}
