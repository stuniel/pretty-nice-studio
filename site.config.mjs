// Settings that differ between the sites built from this code (one branch per site; see
// CLAUDE.md). The other per-site files are wrangler.jsonc, public/admin/config.yml and the content.

// The site's public address (canonical and og URLs, sitemap).
export const SITE_URL = 'https://www.prettynicestudio.com'

// Public URL of the site's R2 bucket, where the original photos live. The build downloads
// them and makes the web versions; visitors never load photos from here.
export const PHOTOS_URL = 'https://pub-20f91efd8dfa42779f43b607cb44a0a3.r2.dev'
