// Settings that differ between the sites built from this code (one branch per site; see
// CLAUDE.md). The other per-site files are wrangler.jsonc, public/admin/config.yml and the content.

// The site's public address (canonical and og URLs, sitemap). Change to the custom domain once
// it's attached to the Worker (see CLAUDE.md).
export const SITE_URL = 'https://sabinastu.daniel-ae9.workers.dev'

// Public URL of the site's R2 bucket, where the original photos live. The build downloads
// them and makes the web versions; visitors never load photos from here.
export const PHOTOS_URL = 'https://pub-67ffca6aaf134dc4941d2063773aca70.r2.dev'
